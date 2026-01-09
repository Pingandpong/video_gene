# Antigravity Gemini Director

AI-Powered Video Editor using Google Gemini 1.5 Pro

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment:**
   ```bash
   cp .env.example .env
   # Edit .env and add your GOOGLE_API_KEY
   ```

3. **Prepare your assets:**
   ```
   assets/
   ├── audio.mp3
   └── visuals/
       ├── image1.jpg
       ├── image2.jpg
       └── image3.jpg
   ```

4. **Run:**
   ```bash
   npm start
   ```

5. **Get your video:**
   ```
   output/final_video.mp4
   ```

## Documentation

See the `docs/` directory for detailed documentation:
- [README.md](docs/README.md) - User guide
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - System design
- [API_GUIDE.md](docs/API_GUIDE.md) - Gemini API usage
- [DEVELOPMENT.md](docs/DEVELOPMENT.md) - Developer guide

## Requirements

- Node.js 18+
- FFmpeg (for video rendering)
- Google Gemini API key

## License

MIT
