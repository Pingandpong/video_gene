import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const timelinePath = './output/timeline.json';
const imagesDir = 'c:/Users/jeyoung/projects/video_gene/assets/2026-01-08';

try {
    const data = JSON.parse(readFileSync(timelinePath, 'utf8'));

    data.timeline = data.timeline.map(s => {
        const absolutePath = join(imagesDir, s.filename);
        return {
            ...s,
            preview: `file:///${absolutePath.replace(/\\/g, '/')}`
        };
    });

    writeFileSync(timelinePath, JSON.stringify(data, null, 2));
    console.log('✅ timeline.json updated with preview links!');
} catch (e) {
    console.error('Failed to update timeline:', e);
}
