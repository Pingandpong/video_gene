# 💎 Antigravity Gemini Director

> **AI-Powered Video Editor** that automatically creates video timelines by analyzing audio and images simultaneously using Google Gemini 1.5 Pro.

## 🌟 What Makes This Special?

Unlike traditional video editing tools that require manual timeline creation, Antigravity Gemini Director:

- 🎧 **Listens** to your audio content
- 👁️ **Sees** all your visual assets
- 🧠 **Understands** the context of both
- ✨ **Generates** a perfectly synced video timeline automatically

All in **one single AI request** — no complex pipelines, no separate transcription services.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Google Gemini API key ([Get one here](https://aistudio.google.com/))
- Gemini 1.5 Pro access (required for multimodal processing)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd video_gene

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your GOOGLE_API_KEY
```

### Basic Usage

1. **Prepare your assets:**
   ```
   assets/
   ├── audio.mp3          # Your narration/audio
   └── visuals/           # Your images
       ├── intro.jpg
       ├── scene1.png
       └── outro.jpg
   ```

2. **Run the generator:**
   ```bash
   npm start
   ```

3. **Get your video:**
   ```
   output/final_video.mp4
   ```

## 🎯 Use Cases

- **Educational Videos**: Automatically sync lecture audio with slide images
- **Podcast Visualizations**: Match podcast segments with relevant graphics
- **Product Demos**: Align narration with product screenshots
- **Story Videos**: Create visual narratives from audio stories and illustrations

## 🧠 How It Works (Simple Version)

```
Audio + Images → Gemini 1.5 Pro → Timeline JSON → Video Renderer → Final Video
```

1. Upload your audio and images to Google's File API
2. Gemini analyzes both simultaneously and creates a timeline
3. The timeline is rendered into a video using `editly`

For detailed architecture, see [ARCHITECTURE.md](./ARCHITECTURE.md).

## 📖 Documentation

- **[Architecture Guide](./ARCHITECTURE.md)** - System design and workflow
- **[API Guide](./API_GUIDE.md)** - Working with Gemini API
- **[Development Guide](./DEVELOPMENT.md)** - For contributors and developers

## 🤔 FAQ

### Why Gemini instead of OpenAI?

**Native Multimodal Processing**: Gemini 1.5 Pro can process audio and images in a single request, eliminating the need for:
- Separate Whisper API calls for transcription
- Multiple GPT-4 Vision calls for image analysis
- Complex matching logic to sync them

**Massive Context Window**: 1M+ tokens means you can process hour-long audio with dozens of images in one go.

### What audio formats are supported?

MP3, WAV, FLAC, and other common formats supported by Google's File API.

### What image formats work?

JPG, PNG, WebP, and most standard image formats.

### Can I customize the timeline?

Yes! The AI generates a JSON timeline that you can manually edit before rendering.

### Is this free?

You need a Google Gemini API key. Pricing depends on your usage. Check [Google AI Pricing](https://ai.google.dev/pricing).

## 📝 License

MIT License - See LICENSE file for details

## 🙏 Credits

Built with:
- [Google Generative AI](https://ai.google.dev/) - The brain
- [Editly](https://github.com/mifi/editly) - The video renderer
- [Node.js](https://nodejs.org/) - The runtime

---

**Made with ❤️ by developers who hate manual video editing**
