# 📁 폴더 기반 비디오 생성 가이드

## 🎯 사용 방법

### **방법 1: 오늘 날짜 자동 사용 (기본)**
```bash
npm start
```
→ `assets/2026-01-07/` 폴더에서 자동으로 파일 찾기

### **방법 2: 특정 폴더 지정**
```bash
npm start -- --folder 2026-01-07
npm start -- --folder my-project
npm start -- --folder "weekly-summary"
```

---

## 📂 폴더 구조

### **옵션 A: 루트에 모든 파일**
```
assets/
└── 2026-01-07/
    ├── narration.mp3      # 아무 이름의 오디오 파일
    ├── slide1.png         # 이미지들
    ├── slide2.jpg
    └── slide3.png
```

### **옵션 B: visuals 서브폴더 사용**
```
assets/
└── 2026-01-07/
    ├── audio.mp3
    └── visuals/
        ├── intro.png
        ├── main.jpg
        └── outro.png
```

**자동 탐지 규칙:**
1. `visuals/` 폴더가 있으면 거기서 이미지 찾기
2. 없으면 루트 폴더에서 이미지 찾기
3. 오디오는 항상 루트 폴더에서 찾기

---

## 🎬 지원 파일 형식

### **오디오**
- `.mp3`
- `.wav`
- `.flac`
- `.aac`
- `.m4a`

### **이미지**
- `.jpg`, `.jpeg`
- `.png`
- `.webp`
- `.gif`

---

## 📝 예제

### **예제 1: 오늘 날짜로 실행**
```bash
# 1. 폴더 생성
mkdir assets/2026-01-07

# 2. 파일 복사
copy my-audio.mp3 assets/2026-01-07/
copy *.png assets/2026-01-07/

# 3. 실행
npm start
```

### **예제 2: 프로젝트 이름으로 실행**
```bash
# 1. 폴더 생성
mkdir assets/weekly-report

# 2. 파일 준비
copy narration.mp3 assets/weekly-report/
mkdir assets/weekly-report/visuals
copy slides/*.png assets/weekly-report/visuals/

# 3. 실행
npm start -- --folder weekly-report
```

---

## 🎯 출력 파일

생성된 비디오는 `output/` 폴더에 저장됩니다:

```
output/
├── video_2026-01-07.mp4
├── video_my-project.mp4
└── timeline.json
```

---

## ⚠️ 에러 해결

### "Folder not found"
→ 폴더가 존재하지 않음
```bash
# 폴더 생성
mkdir assets/2026-01-07
```

### "No audio file found"
→ 오디오 파일이 없음
```bash
# 오디오 파일 확인
dir assets/2026-01-07/*.mp3
```

### "No image files found"
→ 이미지 파일이 없음
```bash
# 이미지 파일 확인
dir assets/2026-01-07/*.png
```

---

## 🚀 빠른 시작 템플릿

```bash
# 오늘 날짜 폴더 생성
$today = Get-Date -Format "yyyy-MM-dd"
New-Item -ItemType Directory -Path "assets\$today" -Force

# 파일 복사 (여기에 실제 파일 경로 입력)
Copy-Item "C:\path\to\audio.mp3" "assets\$today\"
Copy-Item "C:\path\to\images\*.png" "assets\$today\"

# 실행
npm start
```

---

## 💡 팁

1. **파일명은 자유롭게**: `audio.mp3`, `narration.mp3`, `voice.wav` 모두 OK
2. **이미지 개수 제한 없음**: 3개든 100개든 자동으로 처리
3. **visuals 폴더 선택적**: 있으면 사용, 없어도 OK
4. **날짜 형식 자유**: `2026-01-07`, `project-name`, `week-1` 모두 가능

---

**이제 매일 폴더만 만들고 파일 넣으면 자동으로 비디오가 생성됩니다!** 🎉
