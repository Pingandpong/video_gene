import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { AntigravityGeminiDirector } from '../src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Basic example: Generate a video from audio and images
 */
async function basicExample() {
    console.log('🎬 Basic Example: Generating video from audio and images\n');

    const director = new AntigravityGeminiDirector();

    // Paths to your assets
    const audioPath = join(__dirname, '../assets/audio.mp3');
    const imagesDir = join(__dirname, '../assets/visuals');

    try {
        const outputPath = await director.generate(
            audioPath,
            imagesDir,
            'example_output.mp4'
        );

        console.log('\n✅ Example completed!');
        console.log(`📹 Video saved to: ${outputPath}`);
    } catch (error) {
        console.error('❌ Example failed:', error.message);
        process.exit(1);
    }
}

// Run the example
basicExample();
