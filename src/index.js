import { readdirSync, writeFileSync, existsSync, readFileSync, statSync } from 'fs';
import { join, dirname, basename } from 'path';
import readline from 'readline/promises';
import { validateConfig, config } from './utils/config.js';
import logger from './utils/logger.js';
import { TimelineValidator } from './utils/validator.js';
import { FileManager } from './modules/fileManager.js';
import { GeminiAnalyzer } from './modules/geminiAnalyzer.js';
import { VideoRenderer } from './modules/videoRenderer.js';

/**
 * Main application class
 */
class AntigravityGeminiDirector {
    constructor() {
        // Validate configuration
        validateConfig();

        // Initialize modules
        this.fileManager = new FileManager();
        this.geminiAnalyzer = new GeminiAnalyzer();
        this.videoRenderer = new VideoRenderer();
    }

    /**
     * Main workflow: Generate video from audio and images
     */
    async generate(audioPath, imagesDir, outputFilename = 'final_video.mp4', scriptText = null) {
        try {
            logger.custom('🚀', 'Starting Antigravity Gemini Director');
            logger.custom('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '');

            // Step 0: Authoritative Visual Analysis (Renaming & Metadata)
            const { imageFiles: initialImages } = await this.prepareFiles(audioPath, imagesDir);

            logger.custom('🏷️', 'Step 0: Authoritative Visual Analysis');
            const tempImages = await this.fileManager.uploadBatch(initialImages);
            await this.fileManager.waitForFilesActive(tempImages.map(f => f.name));

            const visualData = await this.geminiAnalyzer.suggestFilenames(tempImages);
            let authoritativeDescriptions = null;

            if (visualData && visualData.nameMapping) {
                await this.fileManager.renameLocalFiles(visualData.nameMapping, imagesDir);
                authoritativeDescriptions = visualData.descriptions;
            }

            // Cleanup temp files used for naming
            await this.fileManager.deleteFiles(tempImages.map(f => f.name));

            // Now proceed with normal flow using renamed files
            logger.custom('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '');

            // Step 1: Prepare files (again, with new names)
            const { audioFile, imageFiles } = await this.prepareFiles(audioPath, imagesDir);

            // Get audio duration
            let audioDuration = null;
            try {
                const { getAudioDurationInSeconds } = await import('get-audio-duration');
                audioDuration = await getAudioDurationInSeconds(audioPath);
                logger.info(`🎵 Audio duration: ${audioDuration.toFixed(2)}s`);
            } catch (e) {
                logger.warn('Could not determine audio duration.', e);
            }

            // Step 2 & 3: Upload & Process
            const { uploadedAudio, uploadedImages } = await this.uploadFiles(audioFile, imageFiles);
            await this.waitForProcessing(uploadedAudio, uploadedImages);

            // Step 4: Analyze with Gemini (Use already gathered descriptions!)
            const timeline = await this.geminiAnalyzer.analyzeWithRetry(
                uploadedAudio,
                uploadedImages,
                scriptText,
                3,
                audioDuration,
                authoritativeDescriptions
            );

            // Step 5: Validate timeline
            await this.validateTimeline(timeline, uploadedImages, audioDuration, imagesDir);

            // Step 6: Add clickable links and Save for User Review
            timeline.timeline = timeline.timeline.map(s => {
                const absolutePath = join(imagesDir, s.filename);
                return {
                    ...s,
                    preview: `file:///${absolutePath.replace(/\\/g, '/')}`
                };
            });
            this.saveTimeline(timeline, 'timeline.json');

            logger.custom('📋', '--- 타임라인 기획안 (검토용) ---');
            timeline.timeline.forEach((s, i) => {
                const absolutePath = join(imagesDir, s.filename);
                const fileLink = `file:///${absolutePath.replace(/\\/g, '/')}`;

                console.log(`[${i + 1}] 구간: ${s.startTime.toFixed(1)}초 ~ ${(s.startTime + s.duration).toFixed(1)}초 (${s.duration.toFixed(1)}초)`);
                console.log(`🖼️ 사진: ${s.filename}`);
                console.log(`🔗 보기: ${fileLink}`);
                console.log(`📝 설명: ${s.description}`);
                console.log(`💡 이유: ${s.reasoning || s.description}`);
                console.log('---');
            });

            logger.custom('🛑', '타임라인 생성이 완료되었습니다.');
            logger.info('위의 기획안이나 output/timeline.json 파일을 확인/수정해 주세요.');

            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            const answer = await rl.question('\n▶ 렌더링을 진행하시겠습니까? (진행/y/n): ');
            rl.close();

            if (answer.toLowerCase() === '진행' || answer.toLowerCase() === 'y') {
                logger.info('🚀 렌더링을 시작합니다. (파일의 수정사항이 있다면 자동 반영됩니다)');

                // Reload timeline from file to catch ANY manual edits made by the user
                const savedTimelinePath = join(config.paths.output, 'timeline.json');
                const finalTimeline = JSON.parse(readFileSync(savedTimelinePath, 'utf8'));

                // Step 7: Render video
                const outputPath = await this.renderVideo(finalTimeline, audioPath, outputFilename, imagesDir);

                // Step 8: Cleanup
                await this.cleanup(uploadedAudio, uploadedImages);

                logger.custom('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '');
                logger.custom('🎉', `Success! Video saved to: ${outputPath}`);

                return outputPath;
            } else {
                logger.warn('렌더링이 취소되었습니다. 프로세스를 종료합니다.');
                return null;
            }
        } catch (error) {
            logger.error('Generation failed', error);
            throw error;
        }
    }

    /**
     * Step 1: Prepare files
     */
    async prepareFiles(audioPath, imagesDir) {
        logger.custom('📁', 'Step 1: Preparing files');

        // Validate audio file
        TimelineValidator.validateAudioFile(audioPath);

        // Get all image files and filter out 0-byte or invalid ones
        const imageFiles = readdirSync(imagesDir)
            .filter(file => {
                const ext = file.toLowerCase();
                const isValidExt = ext.endsWith('.jpg') ||
                    ext.endsWith('.jpeg') ||
                    ext.endsWith('.png') ||
                    ext.endsWith('.webp');

                if (!isValidExt) return false;

                const fullPath = join(imagesDir, file);
                const size = statSync(fullPath).size;
                if (size === 0) {
                    logger.warn(`⚠️ Skipping 0-byte image file: ${file}`);
                    return false;
                }
                return true;
            })
            .map(file => join(imagesDir, file));

        if (imageFiles.length === 0) {
            throw new Error(`No valid image files found in: ${imagesDir}`);
        }

        // Validate image files
        imageFiles.forEach(file => TimelineValidator.validateImageFile(file));

        logger.info(`Found ${imageFiles.length} image(s)`);

        return {
            audioFile: { path: audioPath, mimeType: this.getAudioMimeType(audioPath) },
            imageFiles: imageFiles.map(path => ({
                path,
                mimeType: this.getImageMimeType(path),
            })),
        };
    }

    /**
     * Step 2: Upload files
     */
    async uploadFiles(audioFile, imageFiles) {
        logger.custom('📤', 'Step 2: Uploading files to Google File API');

        const uploadedAudio = await this.fileManager.uploadFile(
            audioFile.path,
            audioFile.mimeType
        );

        const uploadedImages = await this.fileManager.uploadBatch(imageFiles);

        return { uploadedAudio, uploadedImages };
    }

    /**
     * Step 3: Wait for processing
     */
    async waitForProcessing(uploadedAudio, uploadedImages) {
        logger.custom('⏳', 'Step 3: Waiting for files to be processed');

        const allFiles = [uploadedAudio, ...uploadedImages];
        await this.fileManager.waitForFilesActive(allFiles.map(f => f.name));
    }


    /**
     * Step 5: Validate timeline
     */
    async validateTimeline(timeline, uploadedImages, audioDuration, imagesDir) {
        logger.custom('✓', 'Step 5: Validating timeline');

        TimelineValidator.validate(
            timeline,
            uploadedImages,
            audioDuration,
            imagesDir
        );
    }

    /**
     * Step 6: Save timeline
     */
    saveTimeline(timeline, filename) {
        const outputPath = join(config.paths.output, filename);
        writeFileSync(outputPath, JSON.stringify(timeline, null, 2));
        logger.info(`💾 Timeline saved: ${outputPath}`);
    }

    /**
     * Step 7: Render video
     */
    async renderVideo(timeline, audioPath, outputFilename, imagesDir) {
        logger.custom('🎬', 'Step 6: Rendering video');

        const estimate = this.videoRenderer.estimateRenderTime(timeline);
        logger.info(
            `Estimated render time: ~${estimate.estimatedMinutes} minute(s) for ${estimate.totalDuration.toFixed(1)}s video`
        );

        const outputPath = await this.videoRenderer.renderVideo(
            timeline,
            audioPath,
            outputFilename,
            imagesDir
        );

        return outputPath;
    }

    /**
     * Step 8: Cleanup
     */
    async cleanup(uploadedAudio, uploadedImages) {
        logger.custom('🗑️', 'Step 7: Cleaning up');

        const allFiles = [uploadedAudio, ...uploadedImages];
        await this.fileManager.deleteFiles(allFiles.map(f => f.name));
    }

    /**
     * Helper: Get audio MIME type
     */
    getAudioMimeType(filePath) {
        const ext = filePath.toLowerCase().slice(filePath.lastIndexOf('.'));
        const mimeTypes = {
            '.mp3': 'audio/mp3',
            '.wav': 'audio/wav',
            '.flac': 'audio/flac',
            '.aac': 'audio/aac',
            '.m4a': 'audio/m4a',
        };
        return mimeTypes[ext] || 'audio/mp3';
    }

    /**
     * Helper: Get image MIME type
     */
    getImageMimeType(filePath) {
        const ext = filePath.toLowerCase().slice(filePath.lastIndexOf('.'));
        const mimeTypes = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.gif': 'image/gif',
        };
        return mimeTypes[ext] || 'image/jpeg';
    }
}

/**
 * Get today's date in YYYY-MM-DD format
 */
function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Find audio file in a directory
 */
function findAudioFile(directory) {
    const audioExtensions = ['.mp3', '.wav', '.flac', '.aac', '.m4a'];
    const files = readdirSync(directory);

    for (const file of files) {
        const ext = file.toLowerCase().slice(file.lastIndexOf('.'));
        if (audioExtensions.includes(ext)) {
            return join(directory, file);
        }
    }

    throw new Error(`No audio file found in: ${directory}`);
}

/**
 * Find image files in a directory (checks visuals subfolder first, then root)
 */
function findImageFiles(directory) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

    // Helper to scan a specific directory
    const scanDirectory = (dir) => {
        if (!existsSync(dir)) return [];
        return readdirSync(dir)
            .filter(file => {
                const ext = file.toLowerCase().slice(file.lastIndexOf('.'));
                return imageExtensions.includes(ext);
            })
            .map(file => join(dir, file));
    };

    // 1. Try "visuals" subfolder first
    const visualsDir = join(directory, 'visuals');
    let imageFiles = scanDirectory(visualsDir);

    // 2. If no images in visuals, try the main directory
    if (imageFiles.length === 0) {
        imageFiles = scanDirectory(directory);
    }

    if (imageFiles.length === 0) {
        throw new Error(`No image files found in: ${directory} (checked ./ and ./visuals)`);
    }

    return imageFiles;
}

/**
 * Find script file in a directory (optional)
 */
function findScriptFile(directory) {
    const scriptNames = ['script.txt', 'subtitle.txt', 'subtitles.txt', 'text.txt'];
    const files = readdirSync(directory);

    for (const scriptName of scriptNames) {
        if (files.includes(scriptName)) {
            const scriptPath = join(directory, scriptName);
            try {
                const scriptText = readFileSync(scriptPath, 'utf8');
                logger.info(`📝 Found script file: ${scriptName}`);
                return scriptText.trim();
            } catch (error) {
                logger.warn(`Failed to read script file: ${scriptName}`, error);
            }
        }
    }

    return null; // No script file found
}

/**
 * Parse command line arguments
 */
function parseArguments() {
    const args = process.argv.slice(2);
    let folderName = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--folder' && args[i + 1]) {
            folderName = args[i + 1];
            break;
        }
    }

    // Fallback: search for first non-flag argument
    if (!folderName) {
        const potentialFolder = args.find(a => !a.startsWith('-'));
        if (potentialFolder) folderName = potentialFolder;
    }

    return { folderName };
}

/**
 * Main entry point
 */
async function main() {
    try {
        const director = new AntigravityGeminiDirector();

        // Parse command line arguments
        const { folderName } = parseArguments();

        // Determine which folder to use
        const targetFolder = folderName || getTodayDateString();
        const assetsFolder = join(config.paths.assets, targetFolder);

        logger.custom('�', `Using folder: ${targetFolder}`);

        // Check if folder exists
        if (!existsSync(assetsFolder)) {
            throw new Error(
                `Folder not found: ${assetsFolder}\n\n` +
                `Usage:\n` +
                `  npm start                    # Uses today's date (${getTodayDateString()})\n` +
                `  npm start -- --folder 2026-01-07\n` +
                `  npm start -- --folder my-project`
            );
        }

        // Auto-detect audio and image files
        logger.info('🔍 Auto-detecting files...');
        const audioPath = findAudioFile(assetsFolder);
        const imageFiles = findImageFiles(assetsFolder);
        const scriptText = findScriptFile(assetsFolder);

        logger.info(`✅ Found audio: ${basename(audioPath)}`);
        logger.info(`✅ Found ${imageFiles.length} image(s)`);

        // Create images directory path for the validator
        const imagesDir = dirname(imageFiles[0]);

        // Output filename with folder name
        const outputFilename = `video_${targetFolder.replace(/[\/\\]/g, '_')}.mp4`;

        await director.generate(audioPath, imagesDir, outputFilename, scriptText);
    } catch (error) {
        logger.error('Application error', error);
        process.exit(1);
    }
}

// Run if executed directly
main();

export { AntigravityGeminiDirector };
export default AntigravityGeminiDirector;
