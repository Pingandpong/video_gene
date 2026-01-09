/**
 * Prompt templates for Gemini timeline generation
 */

/**
 * Build the main timeline generation prompt
 */
export function buildTimelinePrompt(audioFile, imageFiles, scriptText = null, audioDuration = null, imageDescriptions = null) {
  const imageList = imageFiles
    .map((f, i) => {
      const desc = imageDescriptions?.[f.displayName] ? `[Content: ${imageDescriptions[f.displayName]}] ` : '';
      return `- Filename: ${f.displayName} ${desc}`;
    })
    .join('\n');

  const scriptContext = scriptText ? `
## THE SCRIPT (NARRATIVE FLOW)
${scriptText}
` : '';

  return `### ROLE: MASTER DOCUMENTARY DIRECTOR
You are editing a 15-minute high-end documentary. Your ONLY goal is to serve the **SCRIPT**.

### MISSION: SCRIPT SUPREMACY (ABSOLUTE RULE)
The SCRIPT is the absolute authority. The images are merely servants to the text.
- **NEVER** prioritize a "good looking image" over the Script's meaning.
- **NEVER** let an image drag on if the Script has moved to a new topic.
- **SYNC RULE**: If the Script introduces a new noun at 04:30, the new image MUST appear at 04:30. Not 04:20, not 04:40.

### ASSETS:
1. **Audio Duration**: ${audioDuration ? audioDuration.toFixed(1) : '928'} seconds.
2. **Visual Inventory (Authorized Images)**:
${imageList}

${scriptContext}

### EDITING RULES (THE "SEMANTIC FLOW" SYSTEM):

1. **TOPIC PERSISTENCE (ABSOLUTE PRIORITY)**: 
   - You must mentally group the script into "Topic Blocks".
   - **RULE**: While the script is discussing a specific topic (e.g., "National Security"), you MUST STAY on the same relevant image.
   - **PROHIBITED**: Do not switch images just for the sake of "visual variety". If the topic hasn't changed, DO NOT change the image.
   - *Viewer Understanding is key. Let the information sink in.*

2. **NOUN ANCHORING & VERIFICATION**: 
   - When the script mentions a concrete noun (e.g., "Robot", "Map"), the current image MUST show it.
   - If the script narrative continues on the same subject without a new noun, KEEP the current visual theme active.

3. **TRANSITION TRIGGER (USE SCRIPT MARKERS)**: 
   - The script contains explicit headers like "[Chapter 1...]" or "[Opening...]".
   - **RULE**: These "[...]" headers are the HARD BOUNDARIES.
   - You MUST NOT switch to the next chapter's visuals until you reach the next "[...]" header in the text.
   - *Example:* If you are in "[Chapter 1]", stay with Chapter 1 images until you hit "[Chapter 2]".

4. **PACING & DURATION (SLOW DIRECTING)**: 
   - **Standard shot: 20-45 seconds.**
   - **MINIMUM DURATION: 15 seconds.**
   - **MAXIMUM DURATION**: No hard cap if the topic continues, but consider a subtle change (different relevant image) after 60-90 seconds.
   - *Target roughly 2-3 images per minute, NOT 12-15.*

5. **FULL COVERAGE**: Start at 0s, end exactly at ${audioDuration ? audioDuration.toFixed(1) : '838.6'}s.

### 출력 형식 (반드시 준수):
RAW PIPE-DELIMITED 리스트 형식으로만 답변하세요. (JSON 사용 금지)
**파일이름 | 지속시간(초) | 한국어 설명 | 한국어 선정 이유**

**작성 규칙**:
1. **한국어 설명 (Description)**: 영상에 표시될 수 있는 수준의 이미지 내용을 한국어로 요약 (예: "엔화 가치 폭락을 나타내는 붉은 기하학적 그래프")
2. **한국어 선정 이유 (Reasoning)**: 현재 대본의 주제와의 연관성을 한국어로 설명 (예: "대본에서 엔캐리 트레이드 청산에 따른 환율 변동을 설명하는 구간이므로, 환율 폭등 이미지를 유지함")

**중요**: 서술은 최소화하고 한 사진당 25~45초 이상 머물도록 느린 호흡으로 감독하세요. 지금 시작하세요.`;
}

/**
 * Build a simplified prompt for shorter content
 */
export function buildSimplePrompt(audioFile, imageFiles) {
  const imageList = imageFiles.map(f => f.displayName).join(', ');

  return `Create a video timeline by matching these images: [${imageList}] to the audio file.

Output JSON format:
{
  "timeline": [
    {"filename": "image.jpg", "startTime": 0, "duration": 5.0}
  ]
}

Rules:
- Use exact filenames
- Cover entire audio duration
- No gaps or overlaps
- Match images to audio content`;
}

/**
 * Build prompt with additional context
 */
export function buildContextualPrompt(audioFile, imageFiles, context) {
  const basePrompt = buildTimelinePrompt(audioFile, imageFiles);

  const contextSection = `
## Additional Context

${context}

`;

  return basePrompt.replace('Now, analyze', contextSection + 'Now, analyze');
}

export default {
  buildTimelinePrompt,
  buildSimplePrompt,
  buildContextualPrompt,
};
