# ContestMate 배포·운영 가이드

ContestMate는 서버와 데이터베이스 없이 **Vercel(화면)** 과 **GitHub Actions(매일 데이터 업데이트)** 두 가지로만 운영합니다.
환경변수나 API 키는 필요 없습니다.

- 배포 주소: https://contest-mate.vercel.app
- 저장소: GitHub `ContestMate` (`main` 브랜치)

---

## 1. 화면 배포 (Vercel)

처음 한 번만 설정하면, 이후에는 `main`에 푸시될 때마다 자동으로 다시 배포됩니다.

1. [Vercel](https://vercel.com/)에서 **Add New > Project** → 저장소 선택
2. **Root Directory**: `frontend`
3. Framework Preset: **Vite** (`frontend/vercel.json`에 빌드 명령 `npm run build`, 출력 폴더 `dist`, 모든 경로를 `index.html`로 보내는 설정이 들어 있음)
4. 환경변수: 없음
5. **Deploy**

---

## 2. 매일 데이터 업데이트 (GitHub Actions)

`.github/workflows/update-contests.yml`이 매일 **06:00 KST**(UTC 21:00)에 실행됩니다.

1. Python 3.12에 `httpx`, `beautifulsoup4` 설치
2. `python backend/scripts/build_contests.py` 실행 → `frontend/public/data/contests.json` 갱신
3. 파일이 바뀌었으면 `contestmate-bot` 이름으로 커밋·푸시 → Vercel이 자동 배포

### 필요한 저장소 설정

- **Settings > Actions > General > Workflow permissions**: *Read and write permissions* (워크플로가 커밋을 푸시해야 함. 워크플로 파일에도 `permissions: contents: write`가 있음)

### 손으로 실행하기

GitHub 저장소 → **Actions** 탭 → "공모전 데이터 매일 업데이트" → **Run workflow**

### 주의할 점

- GitHub의 예약 실행은 몇 분~몇 시간 늦거나, 붐비는 시간에는 건너뛸 때가 있습니다. 하루 이상 데이터가 안 바뀌면 Actions 탭에서 실행 기록을 확인하고 손으로 한 번 돌려 주세요.
- 저장소에 60일 동안 활동이 없으면 GitHub가 예약 실행을 자동으로 끕니다. 데이터 커밋이 매일 생기므로 보통은 문제없지만, 꺼졌다면 Actions 탭에서 다시 켜면 됩니다.
- 실행 결과의 `sources` 항목에 사이트별 수집 건수와 오류가 남습니다. 특정 사이트가 계속 0건이면 그 사이트 구조가 바뀐 것이므로 `backend/app/collectors/`의 해당 수집기를 고쳐야 합니다.

---

## 3. 로컬에서 실행

### 데이터 새로 만들기

```bash
cd backend
pip install httpx beautifulsoup4
python scripts/build_contests.py
```

결과는 `frontend/public/data/contests.json`에 저장되고, 사이트별 수집 건수와 오류가 화면에 출력됩니다.

### 화면 띄우기

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

배포 전 확인은 `npm run build`로 빌드가 되는지 보면 됩니다.

---

## 4. 옛 ID 대응표 (필요할 때만)

예전 버전 앱(`contest_0001` 형식 ID)을 쓰던 사용자의 북마크를 새 ID로 옮기기 위한 `frontend/public/data/legacy-map.json`은 이미 만들어져 있습니다.
다시 만들어야 할 때만 아래를 실행합니다.

```bash
cd backend
python scripts/make_legacy_map.py
```

---

## 5. 쓰지 않는 서버 설정

`backend/Dockerfile`, `Procfile`, `render.yaml`, `supabase/migrations/`, `.env.example`은 처음 설계했던 FastAPI + Supabase + 텔레그램 알림 구조용입니다.
지금 배포된 앱은 이것들을 쓰지 않으므로 Render·Railway·Supabase 설정은 필요 없습니다.
