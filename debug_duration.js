import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { VideoRenderer } from './src/modules/videoRenderer.js';

async function main() {
    const timelinePath = './output/timeline.json';
    const timeline = JSON.parse(readFileSync(timelinePath, 'utf8'));

    let total = 0;
    timeline.timeline.forEach(s => total += s.duration);
    console.log('Total segments duration:', total);
    console.log('Number of segments:', timeline.timeline.length);

    const renderer = new VideoRenderer();
    const config = renderer.buildEditlyConfig(timeline, '', 'dummy.mp4', '.');

    let clipsTotal = 0;
    config.clips.forEach(c => clipsTotal += c.duration);
    console.log('Total clips duration in Editly config:', clipsTotal);
}

main();
