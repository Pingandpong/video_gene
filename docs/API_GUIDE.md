# 🔌 Gemini API Guide

Complete guide to working with Google Gemini 1.5 Pro for multimodal video timeline generation.

## Table of Contents
- [Setup](#setup)
- [File API](#file-api)
- [Multimodal Prompting](#multimodal-prompting)
- [JSON Response Handling](#json-response-handling)
- [Error Handling](#error-handling)
- [Best Practices](#best-practices)

## Setup

### Getting Your API Key

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Navigate to "Get API Key"
4. Create a new API key or use existing one
5. Copy the key (starts with `AIzaSy...`)

### Environment Configuration

Create a `.env` file:
```env
GOOGLE_API_KEY=AIzaSy...your_key_here
```

### SDK Installation

```bash
npm install @google/generative-ai
```

### Basic Initialization

```javascript
import { GoogleGenerativeAI, GoogleAIFileManager } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const fileManager = new GoogleAIFileManager(process.env.GOOGLE_API_KEY);

const model = genAI.getGenerativeModel({ 
  model: 'gemini-1.5-pro',
  generationConfig: {
    responseMimeType: 'application/json'
  }
});
```

## File API

### Why Use File API?

Gemini requires media files (audio, images, video) to be uploaded to Google's cloud before processing. You cannot send raw file data directly in the request.

### Uploading Files

#### Upload Audio
```javascript
async function uploadAudio(audioPath) {
  const uploadResult = await fileManager.uploadFile(audioPath, {
    mimeType: 'audio/mp3',
    displayName: 'Audio narration'
  });
  
  console.log(`Uploaded: ${uploadResult.file.uri}`);
  return uploadResult.file;
}
```

#### Upload Images
```javascript
async function uploadImages(imagePaths) {
  const uploadPromises = imagePaths.map(path => 
    fileManager.uploadFile(path, {
      mimeType: 'image/jpeg', // or 'image/png'
      displayName: path.split('/').pop()
    })
  );
  
  const results = await Promise.all(uploadPromises);
  return results.map(r => r.file);
}
```

### Waiting for File Processing

Files must be in `ACTIVE` state before use:

```javascript
async function waitForFileActive(fileUri) {
  let file = await fileManager.getFile(fileUri);
  
  while (file.state === 'PROCESSING') {
    console.log('Waiting for file to be processed...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    file = await fileManager.getFile(fileUri);
  }
  
  if (file.state === 'FAILED') {
    throw new Error('File processing failed');
  }
  
  return file;
}
```

### File Cleanup

Delete files after processing to save quota:

```javascript
async function cleanupFiles(fileUris) {
  for (const uri of fileUris) {
    try {
      await fileManager.deleteFile(uri);
      console.log(`Deleted: ${uri}`);
    } catch (error) {
      console.error(`Failed to delete ${uri}:`, error);
    }
  }
}
```

### Supported File Types

| Type | Formats | Max Size | Max Duration |
|------|---------|----------|--------------|
| Audio | MP3, WAV, FLAC, AAC | 20MB | 2 hours |
| Image | JPG, PNG, WebP, GIF | 20MB | N/A |
| Video | MP4, MOV, AVI | 20MB | 1 hour |

## Multimodal Prompting

### The "One-Shot" Prompt Strategy

The key to this project is asking Gemini to analyze **audio and images simultaneously** in a single request.

### Prompt Template

```javascript
function buildPrompt(audioFile, imageFiles) {
  const imageList = imageFiles
    .map(f => `- ${f.displayName}`)
    .join('\n');
  
  return `You are a professional video editor. You have been given:

1. An audio file with narration/content
2. A collection of images: 
${imageList}

Your task:
- Listen to the ENTIRE audio track carefully
- Understand the content, pacing, and key moments
- Match each segment of the audio with the most relevant image
- Create a timeline that syncs images to audio segments

Output a JSON object with this exact structure:
{
  "timeline": [
    {
      "filename": "exact_filename.jpg",
      "startTime": 0,
      "duration": 5.2
    }
  ]
}

Rules:
- Use EXACT filenames from the provided list
- startTime is in seconds from the beginning
- duration is in seconds
- Timeline must cover the entire audio duration
- No gaps or overlaps between segments
- Choose images that best match the audio content at that moment`;
}
```

### Making the Request

```javascript
async function analyzeMedia(audioFile, imageFiles) {
  const prompt = buildPrompt(audioFile, imageFiles);
  
  // Construct the multimodal request
  const request = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { 
            fileData: {
              fileUri: audioFile.uri,
              mimeType: audioFile.mimeType
            }
          },
          ...imageFiles.map(img => ({
            fileData: {
              fileUri: img.uri,
              mimeType: img.mimeType
            }
          }))
        ]
      }
    ]
  };
  
  const result = await model.generateContent(request);
  return result.response.text();
}
```

### Advanced Prompt Techniques

#### Add Context About Images
```javascript
const imageDescriptions = imageFiles.map(f => 
  `- ${f.displayName}: [brief description if available]`
).join('\n');
```

#### Specify Transition Preferences
```javascript
Additional instructions:
- Prefer longer durations (5-10 seconds) for complex images
- Use shorter durations (2-3 seconds) for simple graphics
- Ensure smooth narrative flow
```

#### Request Confidence Scores
```javascript
{
  "filename": "intro.jpg",
  "startTime": 0,
  "duration": 5.2,
  "confidence": 0.95,
  "reason": "Image shows product intro matching opening narration"
}
```

## JSON Response Handling

### Expected Response Format

```json
{
  "timeline": [
    {
      "filename": "intro.jpg",
      "startTime": 0,
      "duration": 5.2
    },
    {
      "filename": "feature1.png",
      "startTime": 5.2,
      "duration": 8.5
    },
    {
      "filename": "outro.jpg",
      "startTime": 13.7,
      "duration": 4.3
    }
  ]
}
```

### Parsing the Response

```javascript
function parseTimeline(responseText) {
  try {
    const data = JSON.parse(responseText);
    
    if (!data.timeline || !Array.isArray(data.timeline)) {
      throw new Error('Invalid timeline structure');
    }
    
    return data.timeline;
  } catch (error) {
    console.error('Failed to parse timeline:', error);
    console.error('Raw response:', responseText);
    throw error;
  }
}
```

### Validation

```javascript
function validateTimeline(timeline, imageFiles, audioDuration) {
  const imageNames = new Set(imageFiles.map(f => f.displayName));
  
  for (let i = 0; i < timeline.length; i++) {
    const segment = timeline[i];
    
    // Check required fields
    if (!segment.filename || segment.startTime === undefined || !segment.duration) {
      throw new Error(`Segment ${i} missing required fields`);
    }
    
    // Check file exists
    if (!imageNames.has(segment.filename)) {
      throw new Error(`Image not found: ${segment.filename}`);
    }
    
    // Check timing
    if (segment.startTime < 0 || segment.duration <= 0) {
      throw new Error(`Invalid timing in segment ${i}`);
    }
    
    // Check sequence
    if (i > 0 && segment.startTime !== timeline[i-1].startTime + timeline[i-1].duration) {
      console.warn(`Gap or overlap detected at segment ${i}`);
    }
  }
  
  // Check total duration
  const totalDuration = timeline.reduce((sum, s) => sum + s.duration, 0);
  const tolerance = 0.5; // seconds
  
  if (Math.abs(totalDuration - audioDuration) > tolerance) {
    console.warn(`Timeline duration (${totalDuration}s) doesn't match audio (${audioDuration}s)`);
  }
  
  return true;
}
```

## Error Handling

### Common Errors

#### 1. API Key Issues
```javascript
try {
  const result = await model.generateContent(request);
} catch (error) {
  if (error.message.includes('API key')) {
    console.error('Invalid API key. Check your .env file');
  }
}
```

#### 2. Rate Limiting
```javascript
async function generateWithRetry(request, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await model.generateContent(request);
    } catch (error) {
      if (error.status === 429) {
        const waitTime = Math.pow(2, i) * 1000; // Exponential backoff
        console.log(`Rate limited. Waiting ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}
```

#### 3. File Processing Failures
```javascript
try {
  const file = await waitForFileActive(fileUri);
} catch (error) {
  console.error('File processing failed. Possible reasons:');
  console.error('- Unsupported format');
  console.error('- File corrupted');
  console.error('- File too large');
  throw error;
}
```

#### 4. Invalid JSON Response
```javascript
let timeline;
try {
  timeline = JSON.parse(responseText);
} catch (error) {
  // Gemini sometimes wraps JSON in markdown
  const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```/);
  if (jsonMatch) {
    timeline = JSON.parse(jsonMatch[1]);
  } else {
    throw new Error('Could not extract valid JSON from response');
  }
}
```

## Best Practices

### 1. Optimize File Uploads

```javascript
// Upload in parallel for speed
const [audioFile, ...imageFiles] = await Promise.all([
  uploadAudio('assets/audio.mp3'),
  ...imagePaths.map(path => uploadImage(path))
]);
```

### 2. Use Descriptive Filenames

```
❌ img1.jpg, img2.jpg
✅ intro_slide.jpg, product_demo.jpg, conclusion.jpg
```

This helps Gemini make better matching decisions.

### 3. Set Appropriate Temperature

```javascript
generationConfig: {
  temperature: 0.4, // Lower = more consistent JSON
  responseMimeType: 'application/json'
}
```

### 4. Implement Logging

```javascript
console.log('📤 Uploading files...');
console.log('🧠 Analyzing with Gemini...');
console.log('✅ Timeline generated');
console.log('🎬 Rendering video...');
```

### 5. Cache Responses (Optional)

```javascript
const cacheKey = `${audioHash}_${imagesHash}`;
if (cache.has(cacheKey)) {
  return cache.get(cacheKey);
}
```

### 6. Monitor Costs

Track API usage:
```javascript
console.log(`Tokens used: ${result.usageMetadata.totalTokenCount}`);
```

## Example: Complete Workflow

```javascript
import { GoogleGenerativeAI, GoogleAIFileManager } from '@google/generative-ai';

async function generateVideoTimeline(audioPath, imagePaths) {
  // 1. Initialize
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  const fileManager = new GoogleAIFileManager(process.env.GOOGLE_API_KEY);
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-1.5-pro',
    generationConfig: { responseMimeType: 'application/json' }
  });
  
  // 2. Upload files
  console.log('📤 Uploading files...');
  const [audioFile, ...imageFiles] = await Promise.all([
    fileManager.uploadFile(audioPath, { mimeType: 'audio/mp3' }),
    ...imagePaths.map(p => fileManager.uploadFile(p, { mimeType: 'image/jpeg' }))
  ]);
  
  // 3. Wait for processing
  await Promise.all([audioFile, ...imageFiles].map(f => 
    waitForFileActive(f.file.uri)
  ));
  
  // 4. Generate timeline
  console.log('🧠 Analyzing with Gemini...');
  const prompt = buildPrompt(audioFile.file, imageFiles.map(f => f.file));
  const result = await model.generateContent({
    contents: [{
      role: 'user',
      parts: [
        { text: prompt },
        { fileData: { fileUri: audioFile.file.uri, mimeType: 'audio/mp3' } },
        ...imageFiles.map(f => ({ 
          fileData: { fileUri: f.file.uri, mimeType: 'image/jpeg' } 
        }))
      ]
    }]
  });
  
  // 5. Parse and validate
  const timeline = JSON.parse(result.response.text());
  validateTimeline(timeline.timeline, imageFiles.map(f => f.file), 60);
  
  // 6. Cleanup
  await cleanupFiles([audioFile.file.uri, ...imageFiles.map(f => f.file.uri)]);
  
  return timeline;
}
```

## Resources

- [Gemini API Documentation](https://ai.google.dev/docs)
- [File API Reference](https://ai.google.dev/api/files)
- [Multimodal Prompting Guide](https://ai.google.dev/docs/multimodal)
- [Pricing Calculator](https://ai.google.dev/pricing)

---

**Next**: See [DEVELOPMENT.md](./DEVELOPMENT.md) for implementation details.
