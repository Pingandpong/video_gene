import { readFileSync } from 'fs';
import { VideoRenderer } from './src/modules/videoRenderer.js';

async function main() {
    const timeline = JSON.parse(readFileSync('./output/timeline.json', 'utf8'));
    const renderer = new VideoRenderer();

    // Take only first 10
    const shortTimeline = { timeline: timeline.timeline.slice(0, 10) };
    const audioPath = './assets/2026-01-08/2026년_엔_캐리_청산_대폭풍_경고.m4a';
    const imagesDir = './assets/2026-01-08';

    let expected = 0;
    shortTimeline.timeline.forEach(s => expected += s.duration);
    console.log('Expected duration:', expected);

    await renderer.renderVideo(shortTimeline, audioPath, 'test_short.mp4', imagesDir);
}
main();
