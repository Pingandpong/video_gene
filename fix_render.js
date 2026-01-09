import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { VideoRenderer } from './src/modules/videoRenderer.js';

async function main() {
    const folder = '2026-01-08';
    const timelinePath = './output/timeline.json';
    const audioPath = `./assets/${folder}/2026년_엔_캐리_청산_대폭풍_경고.m4a`;
    const imagesDir = `./assets/${folder}`;
    const outputFilename = `video_${folder}.mp4`;

    if (!existsSync(timelinePath)) {
        console.error('Timeline not found');
        return;
    }

    const timeline = JSON.parse(readFileSync(timelinePath, 'utf8'));
    const renderer = new VideoRenderer();

    console.log(`🚀 Starting RE-RENDER for ${folder} (Fixing Duration Loss)`);
    console.log(`Number of segments: ${timeline.timeline.length}`);

    try {
        await renderer.renderVideo(timeline, audioPath, outputFilename, imagesDir);
        console.log('✅ Re-render complete!');
    } catch (e) {
        console.error('❌ Re-render failed:', e);
    }
}

main();
