# 👨‍💻 Development Guide

Complete guide for developers working on Antigravity Gemini Director.

## Table of Contents
- [Developer Identity](#developer-identity)
- [Project Goals](#project-goals)
- [Development Setup](#development-setup)
- [Code Structure](#code-structure)
- [Implementation Roadmap](#implementation-roadmap)
- [Testing](#testing)
- [Contributing](#contributing)

## Developer Identity

**You are a Senior Node.js Developer & Google Gemini Solutions Architect.**

Your expertise includes:
- Building production-grade Node.js applications
- Working with the Gemini 1.5 Pro API (`@google/generative-ai`)
- Processing multimodal inputs (Audio + Images)
- Video editing automation
- Clean, maintainable code architecture

## Project Goals

### Primary Objective
Build **"Antigravity Gemini Director"** — a tool that:
1. Uploads local audio and image files to Google's File API
2. Understands them simultaneously using Gemini 1.5 Pro
3. Generates a video edit timeline automatically
4. Renders the final video

### Key Differentiator
**"One-Shot" Multimodal Analysis** — Unlike traditional pipelines that require:
- Separate audio transcription (Whisper)
- Separate image analysis (GPT-4 Vision)
- Complex matching logic

We simply ask Gemini: *"Listen to this audio, look at these images, create a timeline."* Done.

## Development Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **FFmpeg**: Required by `editly` for video rendering
  ```bash
  # macOS
  brew install ffmpeg
  
  # Ubuntu/Debian
  sudo apt-get install ffmpeg
  
  # Windows
  choco install ffmpeg
  ```

### Initial Setup

```bash
# Clone the repository
git clone <repo-url>
cd video_gene

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Add your API key to .env
echo "GOOGLE_API_KEY=your_key_here" >> .env

# Create required directories
mkdir -p assets/visuals output
```

### Environment Variables

```env
# Required
GOOGLE_API_KEY=AIzaSy...

# Optional
GEMINI_MODEL=gemini-1.5-pro
LOG_LEVEL=info
OUTPUT_DIR=./output
CLEANUP_FILES=true
```

### Dependencies

```json
{
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "editly": "^0.18.0",
    "dotenv": "^16.4.5"
  },
  "devDependencies": {
    "eslint": "^8.57.0",
    "jest": "^29.7.0",
    "nodemon": "^3.1.0"
  }
}
```

## Code Structure

### Recommended File Organization

```
src/
├── index.js                 # Main entry point
├── modules/
│   ├── fileManager.js       # Google File API operations
│   ├── geminiAnalyzer.js    # Multimodal analysis
│   └── videoRenderer.js     # Video rendering with editly
├── utils/
│   ├── logger.js            # Logging utility
│   ├── validator.js         # Timeline validation
│   └── config.js            # Configuration loader
└── prompts/
    └── timeline.js          # Prompt templates
```

### Module Responsibilities

#### `fileManager.js`
```javascript
export class FileManager {
  constructor(apiKey) {}
  
  async uploadFile(filePath, mimeType) {}
  async waitForFileActive(fileUri) {}
  async deleteFile(fileUri) {}
  async uploadBatch(files) {}
}
```

#### `geminiAnalyzer.js`
```javascript
export class GeminiAnalyzer {
  constructor(apiKey, model = 'gemini-1.5-pro') {}
  
  async analyzeMedia(audioFile, imageFiles) {}
  buildPrompt(audioFile, imageFiles) {}
  parseResponse(response) {}
}
```

#### `videoRenderer.js`
```javascript
export class VideoRenderer {
  constructor(outputDir = './output') {}
  
  async renderVideo(timeline, audioPath, outputPath) {}
  buildEditlyConfig(timeline, audioPath) {}
  validateAssets(timeline) {}
}
```

## Implementation Roadmap

### Phase 1: Core Infrastructure ✅
- [x] Project setup
- [x] Documentation structure
- [ ] Environment configuration
- [ ] Logging system
- [ ] Error handling framework

### Phase 2: File Management 🔄
- [ ] Implement `FileManager` class
- [ ] Upload single file
- [ ] Batch upload
- [ ] File state polling
- [ ] Cleanup mechanism
- [ ] Unit tests

### Phase 3: Gemini Integration 📋
- [ ] Implement `GeminiAnalyzer` class
- [ ] Prompt engineering
- [ ] Multimodal request construction
- [ ] JSON response parsing
- [ ] Error handling
- [ ] Integration tests

### Phase 4: Timeline Validation 📋
- [ ] Implement `Validator` class
- [ ] Structure validation
- [ ] Timing validation
- [ ] File existence checks
- [ ] Unit tests

### Phase 5: Video Rendering 📋
- [ ] Implement `VideoRenderer` class
- [ ] Editly configuration builder
- [ ] Asset validation
- [ ] Rendering pipeline
- [ ] Integration tests

### Phase 6: CLI & UX 📋
- [ ] Command-line interface
- [ ] Progress indicators
- [ ] Interactive mode
- [ ] Configuration wizard

### Phase 7: Polish 📋
- [ ] Performance optimization
- [ ] Comprehensive error messages
- [ ] Example projects
- [ ] Video tutorials

## Testing

### Test Structure

```
tests/
├── unit/
│   ├── fileManager.test.js
│   ├── geminiAnalyzer.test.js
│   ├── videoRenderer.test.js
│   └── validator.test.js
├── integration/
│   ├── fullPipeline.test.js
│   └── apiIntegration.test.js
└── fixtures/
    ├── sample_audio.mp3
    └── sample_images/
```

### Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Test Examples

#### Unit Test: File Manager
```javascript
import { FileManager } from '../src/modules/fileManager.js';

describe('FileManager', () => {
  let fileManager;
  
  beforeEach(() => {
    fileManager = new FileManager(process.env.GOOGLE_API_KEY);
  });
  
  test('should upload file successfully', async () => {
    const file = await fileManager.uploadFile(
      'tests/fixtures/sample_audio.mp3',
      'audio/mp3'
    );
    
    expect(file.uri).toBeDefined();
    expect(file.state).toBe('PROCESSING');
  });
  
  test('should wait for file to become active', async () => {
    const file = await fileManager.uploadFile(
      'tests/fixtures/sample_audio.mp3',
      'audio/mp3'
    );
    
    const activeFile = await fileManager.waitForFileActive(file.uri);
    expect(activeFile.state).toBe('ACTIVE');
  });
});
```

#### Integration Test: Full Pipeline
```javascript
describe('Full Pipeline', () => {
  test('should generate video from audio and images', async () => {
    const result = await generateVideo({
      audio: 'tests/fixtures/sample_audio.mp3',
      images: [
        'tests/fixtures/sample_images/1.jpg',
        'tests/fixtures/sample_images/2.jpg'
      ],
      output: 'tests/output/test_video.mp4'
    });
    
    expect(result.success).toBe(true);
    expect(fs.existsSync('tests/output/test_video.mp4')).toBe(true);
  }, 60000); // 60s timeout for video rendering
});
```

## Development Workflow

### 1. Feature Development

```bash
# Create feature branch
git checkout -b feature/timeline-validation

# Make changes
# ... code ...

# Run tests
npm test

# Lint code
npm run lint

# Commit
git commit -m "feat: add timeline validation"

# Push
git push origin feature/timeline-validation
```

### 2. Debugging

Enable debug logging:
```bash
LOG_LEVEL=debug npm start
```

Use the debugger:
```javascript
// Add breakpoint
debugger;

// Run with inspector
node --inspect src/index.js
```

### 3. Performance Profiling

```bash
# CPU profiling
node --prof src/index.js

# Memory profiling
node --inspect --expose-gc src/index.js
```

## Code Style

### ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  env: {
    node: true,
    es2022: true
  },
  extends: ['eslint:recommended'],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  rules: {
    'no-console': 'off',
    'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'prefer-const': 'error',
    'no-var': 'error'
  }
};
```

### Naming Conventions

- **Files**: camelCase (`fileManager.js`)
- **Classes**: PascalCase (`FileManager`)
- **Functions**: camelCase (`uploadFile`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRIES`)

### Code Comments

```javascript
/**
 * Uploads a file to Google File API and waits for it to be processed.
 * 
 * @param {string} filePath - Absolute path to the file
 * @param {string} mimeType - MIME type (e.g., 'audio/mp3')
 * @returns {Promise<Object>} The uploaded file object
 * @throws {Error} If upload fails or file processing fails
 */
async function uploadFile(filePath, mimeType) {
  // Implementation
}
```

## Contributing

### Pull Request Process

1. **Fork** the repository
2. **Create** a feature branch
3. **Write** tests for new features
4. **Ensure** all tests pass
5. **Update** documentation
6. **Submit** PR with clear description

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new warnings
```

## Troubleshooting

### Common Issues

#### 1. FFmpeg Not Found
```bash
Error: FFmpeg not found
Solution: Install FFmpeg (see Prerequisites)
```

#### 2. API Key Invalid
```bash
Error: Invalid API key
Solution: Check .env file, ensure key is correct
```

#### 3. File Upload Timeout
```bash
Error: File processing timeout
Solution: Check file size, increase timeout, verify internet connection
```

#### 4. Editly Rendering Fails
```bash
Error: Rendering failed
Solution: Verify all image paths exist, check FFmpeg installation
```

## Resources

### Documentation
- [Gemini API Docs](https://ai.google.dev/docs)
- [Editly Documentation](https://github.com/mifi/editly)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

### Tools
- [Google AI Studio](https://aistudio.google.com/) - Test prompts
- [Postman](https://www.postman.com/) - API testing
- [VS Code](https://code.visualstudio.com/) - Recommended IDE

### Community
- [GitHub Discussions](link-to-discussions)
- [Discord Server](link-to-discord)
- [Stack Overflow Tag](link-to-tag)

---

## Quick Start for New Developers

```bash
# 1. Setup
git clone <repo>
cd video_gene
npm install
cp .env.example .env
# Add your GOOGLE_API_KEY to .env

# 2. Run example
npm run example

# 3. Run tests
npm test

# 4. Start developing!
npm run dev
```

**Welcome to the team! 🚀**
