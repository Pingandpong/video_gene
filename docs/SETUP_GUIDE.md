# 🚀 실행 전 체크리스트

프로젝트를 실행하기 전에 아래 항목들을 순서대로 완료하세요.

---

## ✅ 1단계: 시스템 요구사항 확인

### Node.js 설치 확인
```bash
node --version
# 출력: v18.0.0 이상이어야 함
```

**설치 안 되어 있다면:**
- Windows/WSL: https://nodejs.org/ 에서 LTS 버전 다운로드
- Ubuntu: `sudo apt install nodejs npm`

### FFmpeg 설치 확인
```bash
ffmpeg -version
# FFmpeg가 설치되어 있어야 함
```

**설치 안 되어 있다면:**
```bash
# Ubuntu/WSL
sudo apt update
sudo apt install ffmpeg

# macOS
brew install ffmpeg

# Windows (Chocolatey)
choco install ffmpeg
```

---

## ✅ 2단계: 의존성 설치

프로젝트 디렉토리에서:

```bash
cd ~/video_gene
npm install
```

**예상 설치 패키지:**
- @google/generative-ai (Gemini API)
- editly (비디오 렌더링)
- dotenv (환경변수)

**설치 시간:** 약 1-2분

---

## ✅ 3단계: Google Gemini API 키 발급

### 3-1. Google AI Studio 접속
1. 브라우저에서 https://aistudio.google.com/ 접속
2. Google 계정으로 로그인

### 3-2. API 키 생성
1. 좌측 메뉴에서 "Get API key" 클릭
2. "Create API key" 버튼 클릭
3. 프로젝트 선택 또는 새로 생성
4. API 키 복사 (AIzaSy로 시작하는 긴 문자열)

### 3-3. API 키 저장
```bash
# .env 파일 생성
cp .env.example .env

# .env 파일 편집
nano .env
# 또는
code .env
```

**.env 파일 내용:**
```env
GOOGLE_API_KEY=AIzaSy여기에_실제_키_붙여넣기

# 선택사항 (기본값 사용 가능)
GEMINI_MODEL=gemini-1.5-pro
LOG_LEVEL=info
CLEANUP_FILES=true
```

**⚠️ 중요:** 
- API 키는 절대 Git에 커밋하지 마세요!
- `.env` 파일은 이미 `.gitignore`에 포함되어 있습니다.

### 3-4. API 키 테스트
```bash
# 환경변수 확인
node -e "require('dotenv').config(); console.log(process.env.GOOGLE_API_KEY ? '✅ API 키 설정됨' : '❌ API 키 없음')"
```

---

## ✅ 4단계: 미디어 파일 준비

### 4-1. 오디오 파일 준비

**요구사항:**
- 형식: MP3, WAV, FLAC, AAC 중 하나
- 길이: 10초 ~ 2시간 (권장: 30초 ~ 5분)
- 크기: 20MB 이하
- 내용: 명확한 나레이션/설명

**저장 위치:**
```bash
assets/audio.mp3
```

**예시 오디오 내용:**
```
"안녕하세요. 오늘은 우리 제품의 주요 기능을 소개하겠습니다.
첫 번째로, 직관적인 사용자 인터페이스입니다.
두 번째로, 강력한 성능과 안정성입니다.
마지막으로, 합리적인 가격입니다.
감사합니다."
```

### 4-2. 이미지 파일 준비

**요구사항:**
- 형식: JPG, PNG, WebP 중 하나
- 해상도: 1920x1080 이상 권장
- 개수: 3~20개 (권장: 5~10개)
- 크기: 각 파일 5MB 이하

**저장 위치:**
```bash
assets/visuals/intro.jpg
assets/visuals/feature1.png
assets/visuals/feature2.png
assets/visuals/outro.jpg
```

**파일명 팁:**
✅ 좋은 예:
- `intro_slide.jpg`
- `product_demo.png`
- `feature_comparison.jpg`
- `conclusion_cta.png`

❌ 나쁜 예:
- `img1.jpg`
- `screenshot.png`
- `photo.jpg`

**이유:** Gemini가 파일명을 보고 콘텐츠를 더 잘 매칭합니다!

### 4-3. 디렉토리 구조 확인
```bash
tree assets/
# 또는
ls -R assets/
```

**예상 출력:**
```
assets/
├── audio.mp3
└── visuals/
    ├── intro.jpg
    ├── feature1.png
    ├── feature2.png
    └── outro.jpg
```

---

## ✅ 5단계: 테스트 실행 (선택사항)

실제 실행 전에 설정이 올바른지 확인:

### 5-1. 환경변수 확인
```bash
node -e "
require('dotenv').config();
console.log('API Key:', process.env.GOOGLE_API_KEY ? '✅ 설정됨' : '❌ 없음');
console.log('Model:', process.env.GEMINI_MODEL || 'gemini-1.5-pro (기본값)');
"
```

### 5-2. 파일 존재 확인
```bash
# 오디오 파일
ls -lh assets/audio.mp3

# 이미지 파일
ls -lh assets/visuals/
```

### 5-3. Node.js 모듈 확인
```bash
node -e "
console.log('dotenv:', require('dotenv') ? '✅' : '❌');
console.log('@google/generative-ai:', require('@google/generative-ai') ? '✅' : '❌');
console.log('editly:', require('editly') ? '✅' : '❌');
"
```

---

## ✅ 6단계: 첫 실행!

모든 준비가 완료되었다면:

```bash
npm start
```

**예상 출력:**
```
🚀 Starting Antigravity Gemini Director
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📁 Step 1: Preparing files
ℹ️ Found 4 image(s)

📤 Step 2: Uploading files to Google File API
📤 Uploading: audio.mp3 (2.45 MB)
📤 Uploading: intro.jpg (1.23 MB)
...

⏳ Step 3: Waiting for files to be processed
✅ File is ready: audio.mp3
...

🧠 Step 4: Analyzing with Gemini AI
📡 Sending request to Gemini...
✅ Timeline generated successfully

✓ Step 5: Validating timeline
✅ Timeline validation passed

🎬 Step 6: Rendering video
⏳ Rendering... (this may take a while)
✅ Video rendered successfully

🗑️ Step 7: Cleaning up
✅ Cleanup complete

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎉 Success! Video saved to: /path/to/output/final_video.mp4
```

**처리 시간:**
- 파일 업로드: 10-30초
- Gemini 분석: 20-60초
- 비디오 렌더링: 1-5분 (비디오 길이에 따라)

---

## 🔧 문제 해결

### ❌ "GOOGLE_API_KEY is required"
**원인:** .env 파일이 없거나 API 키가 설정되지 않음
**해결:**
```bash
cp .env.example .env
nano .env  # API 키 추가
```

### ❌ "FFmpeg not found"
**원인:** FFmpeg가 설치되지 않음
**해결:**
```bash
# Ubuntu/WSL
sudo apt install ffmpeg

# 설치 확인
ffmpeg -version
```

### ❌ "File not found: assets/audio.mp3"
**원인:** 오디오 파일이 없음
**해결:**
```bash
# 파일 확인
ls -la assets/audio.mp3

# 디렉토리 확인
pwd  # ~/video_gene 이어야 함
```

### ❌ "No image files found"
**원인:** assets/visuals/ 디렉토리에 이미지가 없음
**해결:**
```bash
# 이미지 파일 확인
ls -la assets/visuals/

# 최소 1개 이상의 .jpg, .png 파일 필요
```

### ❌ "Rate limit exceeded (429)"
**원인:** Gemini API 요청 한도 초과
**해결:**
- 잠시 대기 (1-2분)
- 자동 재시도 로직이 작동함

### ❌ "Invalid timeline structure"
**원인:** Gemini 응답이 예상 형식과 다름
**해결:**
- 로그 확인: 어떤 응답을 받았는지 확인
- 이미지 파일명이 명확한지 확인
- 오디오가 너무 짧거나 길지 않은지 확인

---

## 📊 체크리스트 요약

실행 전 모든 항목을 확인하세요:

- [ ] Node.js 18+ 설치됨
- [ ] FFmpeg 설치됨
- [ ] `npm install` 완료
- [ ] `.env` 파일 생성됨
- [ ] `GOOGLE_API_KEY` 설정됨
- [ ] `assets/audio.mp3` 파일 존재
- [ ] `assets/visuals/` 에 이미지 파일들 존재 (최소 1개)
- [ ] 파일 크기 확인 (오디오 + 이미지 총합 < 20MB)

모두 체크되었다면:
```bash
npm start
```

---

## 🎯 다음 단계

첫 비디오 생성 후:

1. **결과 확인**
   ```bash
   ls -lh output/
   # final_video.mp4 확인
   ```

2. **타임라인 검토** (선택사항)
   ```bash
   cat output/timeline.json
   # Gemini가 생성한 타임라인 확인
   ```

3. **비디오 재생**
   ```bash
   # 비디오 플레이어로 열기
   xdg-open output/final_video.mp4  # Linux
   open output/final_video.mp4      # macOS
   start output/final_video.mp4     # Windows
   ```

4. **다른 콘텐츠로 시도**
   - 다른 오디오/이미지로 교체
   - `npm start` 재실행

---

**준비 완료! 🚀**
