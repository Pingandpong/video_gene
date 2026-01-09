import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { VideoRenderer } from './src/modules/videoRenderer.js';
import config from './src/utils/config.js';
import logger from './src/utils/logger.js';

/**
 * CLI tool to re-render video from an existing timeline.json
 * Usage: node render_only.js --folder FOLDER_NAME [--output FILENAME]
 */
async function main() {
    const args = process.argv.slice(2);
    let folderName = null;
    let outputFilename = 'final_video_rerender.mp4';

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--folder' && args[i + 1]) {
            folderName = args[i + 1];
        }
        if (args[i] === '--output' && args[i + 1]) {
            outputFilename = args[i + 1];
        }
    }

    if (!folderName) {
        logger.error('Missing required argument: --folder');
        console.log('Usage: node render_only.js --folder 2026-01-08');
        process.exit(1);
    }

    const timelinePath = join(config.paths.output, 'timeline.json');
    const assetsFolder = join(config.paths.assets, folderName);
    const visualsFolder = join(assetsFolder, 'visuals');

    // Determine images directory (check visuals/ first)
    const imagesDir = existsSync(visualsFolder) ? visualsFolder : assetsFolder;

    if (!existsSync(timelinePath)) {
        logger.error(`Timeline file not found at: ${timelinePath}`);
        process.exit(1);
    }

    try {
        const timeline = JSON.parse(readFileSync(timelinePath, 'utf8'));

        // Find audio file in assets folder
        const audioExtensions = ['.mp3', '.wav', '.flac', '.aac', '.m4a'];
        const files = (await import('fs')).readdirSync(assetsFolder);
        const audioFile = files.find(f => audioExtensions.includes(f.toLowerCase().slice(f.lastIndexOf('.'))));

        if (!audioFile) {
            throw new Error(`No audio file found in: ${assetsFolder}`);
        }

        const audioPath = join(assetsFolder, audioFile);
        const renderer = new VideoRenderer();

        logger.info(`🚀 Starting re-render for folder: ${folderName}`);
        logger.info(`📅 Timeline: ${timelinePath}`);
        logger.info(`🖼️ Images Dir: ${imagesDir}`);
        logger.info(`🎵 Audio: ${audioPath}`);

        await renderer.renderVideo(timeline, audioPath, outputFilename, imagesDir);

        logger.custom('🎉', `Re-render complete! Video saved as: ${outputFilename}`);
    } catch (error) {
        logger.error('Re-rendering failed', error);
        process.exit(1);
    }
}

main();
