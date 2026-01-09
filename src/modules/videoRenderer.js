import editly from 'editly';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import config from '../utils/config.js';
import logger from '../utils/logger.js';

/**
 * Renders video from timeline using Editly
 */
export class VideoRenderer {
    constructor(outputDir) {
        this.outputDir = outputDir || config.paths.output;

        // Ensure output directory exists
        if (!existsSync(this.outputDir)) {
            mkdirSync(this.outputDir, { recursive: true });
        }
    }

    /**
     * Render video from timeline
     */
    async renderVideo(timeline, audioPath, outputFilename = 'final_video.mp4', imagesDir) {
        try {
            const outputPath = join(this.outputDir, outputFilename);

            logger.info('🎬 Starting video rendering...');
            logger.debug('Render config', {
                segments: timeline.timeline.length,
                audioPath,
                outputPath,
                imagesDir
            });

            // Validate assets
            this.validateAssets(timeline, audioPath, imagesDir);

            // Build Editly configuration
            const editlyConfig = this.buildEditlyConfig(timeline, audioPath, outputPath, imagesDir);

            // Render video
            logger.info('⏳ Rendering... (this may take a while)');
            await editly(editlyConfig);

            logger.info(`✅ Video rendered successfully: ${outputPath}`);

            return outputPath;
        } catch (error) {
            logger.error('Video rendering failed', error);
            throw error;
        }
    }

    /**
     * Build Editly configuration
     */
    buildEditlyConfig(timeline, audioPath, outputPath, imagesDir) {
        const trendyTransitions = [
            'fade',
            'cube',
            'doorway',
            'GlitchMemories',
            'directionalwipe',
            'heart',
            'wind',
            'pinwheel',
            'pixelize',
            'wipeLeft',
            'wipeRight'
        ];

        const clips = timeline.timeline.map((segment, index) => {
            const imagePath = join(imagesDir, segment.filename);

            // Snappy transitions for a trendy feel
            const transitionName = trendyTransitions[index % trendyTransitions.length];
            const transitionDuration = 0.4; // snappier than default

            return {
                duration: segment.duration,
                layers: [
                    {
                        type: 'image',
                        path: imagePath,
                        resizeMode: 'cover',
                        // Zoom removed as requested because it hides text
                    },
                ],
                transition: {
                    name: transitionName,
                    duration: transitionDuration,
                },
            };
        });

        return {
            // Output
            outPath: outputPath,

            // Audio
            audioFilePath: audioPath,

            // Clips
            clips,

            // Video settings
            width: 1920,
            height: 1080,
            fps: 30,

            // Performance
            fast: false, // Set to true for faster but lower quality

            // Logging
            verbose: config.logging.level === 'debug',

            // Keep audio
            keepSourceAudio: true,
        };
    }

    /**
     * Validate all assets exist
     */
    validateAssets(timeline, audioPath, imagesDir) {
        // Check audio file
        if (!existsSync(audioPath)) {
            throw new Error(`Audio file not found: ${audioPath}`);
        }

        // Check all image files
        const missingFiles = [];

        timeline.timeline.forEach((segment, index) => {
            const imagePath = join(imagesDir, segment.filename);

            if (!existsSync(imagePath)) {
                missingFiles.push({
                    segment: index,
                    filename: segment.filename,
                    path: imagePath,
                });
            }
        });

        if (missingFiles.length > 0) {
            logger.error('Missing image files', missingFiles);
            throw new Error(
                `Missing ${missingFiles.length} image file(s): ${missingFiles.map(f => f.filename).join(', ')}`
            );
        }

        logger.debug('✅ All assets validated');
    }

    /**
     * Render with custom settings
     */
    async renderWithSettings(timeline, audioPath, settings = {}) {
        const outputFilename = settings.outputFilename || 'final_video.mp4';
        const outputPath = join(this.outputDir, outputFilename);

        const editlyConfig = {
            ...this.buildEditlyConfig(timeline, audioPath, outputPath),
            ...settings,
        };

        logger.info('🎬 Rendering with custom settings...');
        await editly(editlyConfig);

        return outputPath;
    }

    /**
     * Create a preview (faster, lower quality)
     */
    async renderPreview(timeline, audioPath) {
        logger.info('🎬 Rendering preview (fast mode)...');

        return await this.renderWithSettings(timeline, audioPath, {
            outputFilename: 'preview.mp4',
            width: 1280,
            height: 720,
            fps: 24,
            fast: true,
        });
    }

    /**
     * Get estimated render time
     */
    estimateRenderTime(timeline) {
        const totalDuration = timeline.timeline.reduce((sum, s) => sum + s.duration, 0);

        // Rough estimate: 1-2x the video duration
        const estimatedSeconds = totalDuration * 1.5;

        return {
            totalDuration,
            estimatedSeconds,
            estimatedMinutes: Math.ceil(estimatedSeconds / 60),
        };
    }
}

export default VideoRenderer;
