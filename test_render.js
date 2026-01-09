import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { VideoRenderer } from './src/modules/videoRenderer.js';
import config from './src/utils/config.js';

async function main() {
    const timelinePath = './output/timeline.json';
    const audioPath = './assets/2026-01-08/2026년_엔_캐리_청산_대폭풍_경고.m4a';
    const imagesDir = './assets/2026-01-08';
    const outputFilename = 'video_debug_fixed.mp4';

    if (!existsSync(timelinePath)) {
        console.error('Timeline not found');
        return;
    }

    const timeline = JSON.parse(readFileSync(timelinePath, 'utf8'));
    const renderer = new VideoRenderer();

    console.log(`Starting render for ${timeline.timeline.length} segments...`);

    try {
        await renderer.renderVideo(timeline, audioPath, outputFilename, imagesDir);
        console.log('Render complete!');
    } catch (e) {
        console.error('Render failed:', e);
    }
}

main();
