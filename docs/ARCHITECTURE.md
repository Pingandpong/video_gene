# 🏗️ System Architecture

## Overview

Antigravity Gemini Director is built on a **single-pass multimodal analysis** architecture, leveraging Gemini 1.5 Pro's ability to process audio and visual content simultaneously.

## High-Level Workflow

```
┌─────────────────┐
│  User Assets    │
│  - audio.mp3    │
│  - images/      │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     File Manager Module             │
│  - Upload to Google File API        │
│  - Wait for ACTIVE state            │
│  - Return file URIs                 │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│   Gemini Analyzer Module            │
│  - Construct multimodal prompt      │
│  - Send audio + images to Gemini    │
│  - Receive timeline JSON            │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│   Timeline Validator                │
│  - Validate JSON structure          │
│  - Check timing constraints         │
│  - Ensure all files exist           │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│   Video Renderer Module             │
│  - Convert JSON to editly config    │
│  - Render video                     │
│  - Save to output/                  │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────┐
│  final_video.mp4│
└─────────────────┘
```

## Module Breakdown

### 1. File Manager (`fileManager.js`)

**Responsibilities:**
- Upload local files to Google File API
- Poll for file processing completion
- Manage file lifecycle (upload → active → cleanup)

**Key Functions:**
```javascript
async uploadFile(filePath, mimeType)
async waitForFileActive(fileUri)
async deleteFile(fileUri) // Optional cleanup
```

**Why Google File API?**
- Gemini requires files to be uploaded to their cloud for processing
- Handles large files efficiently
- Provides temporary storage with automatic expiration

### 2. Gemini Analyzer (`geminiAnalyzer.js`)

**Responsibilities:**
- Construct the multimodal prompt
- Send request to Gemini 1.5 Pro
- Parse and return timeline JSON

**Key Functions:**
```javascript
async analyzeMedia(audioUri, imageUris)
buildPrompt(audioUri, imageUris)
parseResponse(geminiResponse)
```

**Prompt Strategy:**
The prompt instructs Gemini to:
1. Listen to the entire audio track
2. Understand the content and pacing
3. Match each audio segment with the most relevant image
4. Generate a timeline with precise timestamps

**Response Format:**
```json
{
  "timeline": [
    {
      "filename": "intro.jpg",
      "startTime": 0,
      "duration": 5.2
    },
    {
      "filename": "scene1.png",
      "startTime": 5.2,
      "duration": 8.5
    }
  ]
}
```

### 3. Timeline Validator (`utils/validator.js`)

**Responsibilities:**
- Ensure JSON structure is valid
- Check that all referenced files exist
- Validate timing (no gaps, no overlaps)
- Verify total duration matches audio length

**Validation Rules:**
- `startTime` must be sequential
- `duration` must be positive
- Sum of all durations should match audio length (±tolerance)
- All `filename` values must exist in `assets/visuals/`

### 4. Video Renderer (`videoRenderer.js`)

**Responsibilities:**
- Convert timeline JSON to `editly` configuration
- Execute video rendering
- Handle rendering errors

**Key Functions:**
```javascript
async renderVideo(timeline, audioPath, outputPath)
buildEditlyConfig(timeline, audioPath)
```

**Editly Integration:**
```javascript
const editlyConfig = {
  outPath: 'output/final_video.mp4',
  audioFilePath: 'assets/audio.mp3',
  clips: timeline.map(segment => ({
    duration: segment.duration,
    layers: [
      {
        type: 'image',
        path: `assets/visuals/${segment.filename}`
      }
    ]
  }))
};
```

## Data Flow

### Input
```
assets/
├── audio.mp3 (e.g., 60 seconds)
└── visuals/
    ├── intro.jpg
    ├── middle.png
    └── outro.jpg
```

### Processing
1. **Upload Phase**: All files → Google File API → URIs
2. **Analysis Phase**: URIs → Gemini → Timeline JSON
3. **Validation Phase**: Timeline JSON → Validator → Validated Timeline
4. **Rendering Phase**: Validated Timeline → Editly → Video

### Output
```
output/
├── final_video.mp4
└── timeline.json (optional, for debugging)
```

## Technology Stack

### Core Dependencies

| Package | Purpose | Why? |
|---------|---------|------|
| `@google/generative-ai` | Gemini API client | Official SDK for multimodal AI |
| `editly` | Video rendering | Declarative video editing |
| `dotenv` | Environment config | Secure API key management |
| `fs/promises` | File operations | Modern async file handling |

### Model Selection

**Model**: `gemini-1.5-pro`

**Why not `gemini-1.5-flash`?**
- Flash has limited multimodal capabilities
- Pro handles longer audio (up to hours)
- Pro provides more accurate content understanding

**Configuration:**
```javascript
{
  model: 'gemini-1.5-pro',
  generationConfig: {
    responseMimeType: 'application/json',
    temperature: 0.4, // Lower for consistent JSON
  }
}
```

## Performance Considerations

### File Size Limits
- **Audio**: Up to 2 hours (Gemini limit)
- **Images**: Up to 100 images per request (practical limit)
- **Total Request Size**: ~20MB (File API limit)

### Processing Time
- File upload: ~5-10 seconds
- Gemini analysis: ~10-30 seconds (depends on content length)
- Video rendering: ~1-2x audio duration

### Cost Optimization
- Use `gemini-1.5-flash` for shorter videos (<5 min)
- Batch process multiple videos
- Clean up uploaded files after processing

## Error Handling Strategy

### File Upload Errors
- Retry with exponential backoff
- Validate file format before upload
- Check file size limits

### Gemini API Errors
- Handle rate limits (429)
- Retry on transient errors (500, 503)
- Validate response format

### Rendering Errors
- Validate all image paths exist
- Check disk space before rendering
- Provide detailed error messages

## Security Considerations

1. **API Key Protection**
   - Never commit `.env` to git
   - Use environment variables in production
   - Rotate keys periodically

2. **File Validation**
   - Validate file types before upload
   - Sanitize filenames
   - Limit file sizes

3. **Cleanup**
   - Delete uploaded files from Google after processing
   - Clear temporary files
   - Implement file expiration

## Future Enhancements

### Planned Features
- [ ] Support for video clips (not just images)
- [ ] Custom transition effects
- [ ] Real-time preview
- [ ] Batch processing multiple projects
- [ ] Web UI for non-technical users

### Scalability
- Queue system for multiple requests
- Caching of Gemini responses
- Parallel rendering for batch jobs

---

**Next Steps**: See [DEVELOPMENT.md](./DEVELOPMENT.md) for implementation details.
