# ContestMate 구조 설명서

## 1. 한눈에 보기

ContestMate는 **서버 없이 동작하는 웹앱(PWA)** 입니다.
공모전 사이트 8곳의 목록을 하루에 한 번 모아 JSON 파일 하나로 만들고, 화면은 그 파일을 읽어서 보여 줍니다.
북마크·접수 기록·맞춤 설정 같은 개인 기록은 사용자의 브라우저(localStorage)에만 저장됩니다.

```
┌──────────────────────── GitHub Actions (매일 06:00 KST) ────────────────────────┐
│                                                                                 │
│  backend/scripts/build_contests.py                                              │
│    ├ 수집기 8개 동시 실행 (backend/app/collectors/)                             │
│    │   씽굿 · 콘테스트코리아 · 씽유 · 올콘 · 링커리어 · 위비티 · 캠퍼스픽 · 데브이벤트 │
│    ├ 마감 지난 공모전 제외                                                      │
│    ├ 같은 공모전 묶기                                                           │
│    ├ ID 유지 (이전 contests.json 참고)                                          │
│    └ frontend/public/data/contests.json 저장 → 바뀌었으면 커밋·푸시             │
└───────────────────────────────────────┬─────────────────────────────────────────┘
                                        │ push
                                        ▼
                       Vercel 자동 배포 (frontend/ → 정적 사이트)
                                        │
                                        ▼
┌──────────────────────────── 사용자 브라우저 ────────────────────────────┐
│  React 앱 ── fetch('/data/contests.json')                               │
│     ├ 목록·검색·필터·맞춤 점수·캘린더: 모두 브라우저에서 계산            │
│     ├ 내 기록: localStorage (북마크, 접수 완료, 스냅샷, 숨김, 설정)       │
│     └ 서비스 워커(sw.js): 오프라인이면 마지막으로 받은 데이터 사용        │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. 계층별 기술과 역할

| 계층 | 기술 | 역할 |
|---|---|---|
| **수집** | Python 3.12, httpx, BeautifulSoup4 | 사이트별 수집기(`BaseCollector` 상속)가 목록 페이지·JSON을 읽고 제목·주최·분야·마감일 등을 같은 형식으로 맞춤. 마감일을 모르는 항목은 날짜를 지어내지 않고 뺌 |
| **빌드** | `backend/scripts/build_contests.py` | 마감 지난 항목 제외, 중복 묶기, ID 유지, JSON 저장 |
| **자동화** | GitHub Actions (`.github/workflows/update-contests.yml`) | 매일 06:00 KST 빌드 실행, 데이터가 바뀌었을 때만 커밋 (Actions 탭에서 손으로도 실행 가능) |
| **배포** | Vercel | `main`에 푸시되면 `frontend/`를 빌드해 정적 사이트로 배포 |
| **화면** | React 18, Vite, Tailwind CSS, FullCalendar, React Router | 대시보드, 공모전 목록, 캘린더, 북마크, 접수 완료, 맞춤 설정 |
| **저장** | 브라우저 localStorage | 개인 기록. 서버·로그인 없음. 파일로 백업/불러오기 가능 |
| **오프라인** | 서비스 워커 (`public/sw.js`), `manifest.json` | 페이지·데이터는 최신 우선, 실패하면 캐시. JS/CSS/아이콘은 캐시 우선. 홈 화면에 설치 가능 |

---

## 3. 폴더 구조 (지금 쓰는 부분)

```
contest/
├── .github/workflows/
│   └── update-contests.yml          # 매일 데이터 업데이트
├── README.md                        # 소개·실행 방법
├── ARCHITECTURE.md                  # 이 문서
├── DEPLOYMENT.md                    # 배포·운영 방법
│
├── backend/
│   ├── app/collectors/              # 사이트별 수집기
│   │   ├── base.py                  # BaseCollector: 요청 간격, 날짜·분야 정리 공통 함수
│   │   ├── thinkgood.py             # 씽굿 (목록 JSON)
│   │   ├── contestkorea.py          # 콘테스트코리아 (목록 HTML)
│   │   ├── thinkyou.py              # 씽유 (목록 HTML)
│   │   ├── allcon.py                # 올콘 (목록 JSON)
│   │   ├── linkareer.py             # 링커리어 (페이지 내장 데이터)
│   │   ├── wevity.py                # 위비티 (목록 HTML)
│   │   ├── campuspick.py            # 캠퍼스픽 (목록 JSON)
│   │   ├── devevent.py              # 데브이벤트 (GitHub README, 해커톤·대회만)
│   │   └── runner.py                # 수집기를 한꺼번에 돌리는 도우미
│   └── scripts/
│       ├── build_contests.py        # 수집 → 정리 → contests.json
│       └── make_legacy_map.py       # 옛 ID(contest_0001) → 새 ID 대응표 만들기
│
└── frontend/
    ├── vercel.json                  # Vite 빌드, 모든 경로를 index.html로
    ├── public/
    │   ├── data/contests.json       # 공모전 데이터 (자동 생성, 손으로 고치지 않음)
    │   ├── data/legacy-map.json     # 옛 ID → 새 ID
    │   ├── sw.js                    # 서비스 워커
    │   └── manifest.json, icons/    # PWA 설치 정보
    └── src/
        ├── main.jsx, App.jsx        # 진입점, 라우팅
        ├── services/api.js          # 데이터 읽기, 내 기록 저장, 맞춤 점수, 캘린더 이벤트
        ├── components/common/       # ContestCard, ContestDetailModal, DDayBadge,
        │                            # Navbar, Sidebar, BottomNav, SourceLinks, InstallPrompt
        └── pages/
            ├── DashboardPage.jsx    # /             마감 임박·맞춤 추천·새 공모전
            ├── ContestListPage.jsx  # /contests     검색, 사이트·종류·분야 필터, 내 것 빼기
            ├── CalendarPage.jsx     # /calendar     마감 캘린더
            ├── BookmarksPage.jsx    # /bookmarks    북마크
            ├── ApplicationsPage.jsx # /applications 접수 완료 기록·메모
            └── PreferencesPage.jsx  # /preferences  맞춤 설정, 기록 백업/불러오기
```

### 지금은 쓰지 않는 코드

처음 설계 때 만든 서버 구조가 저장소에 남아 있지만, 배포된 앱은 사용하지 않습니다.

- `backend/main.py`, `backend/app/api`, `core`, `models`, `schemas`, `services` — FastAPI 서버, Supabase 연결, 텔레그램 알림
- `backend/Dockerfile`, `Procfile`, `render.yaml`, `requirements.txt` — 서버 배포 설정
- `supabase/migrations/` — DB 테이블·RLS 정의
- `.env.example` — 위 서버용 환경변수 (지금 앱에는 환경변수가 필요 없음)

---

## 4. 데이터 흐름

### 4-1. 수집과 정리 (`build_contests.py`)

1. **수집**: 8개 수집기를 동시에 실행합니다. 한 사이트가 실패해도 나머지는 계속합니다. 각 사이트 robots.txt가 허용하는 목록 페이지만, 요청 사이에 간격을 두고 읽습니다.
2. **마감 지난 것 제외**: 마감일이 오늘보다 이전이면 뺍니다.
3. **같은 공모전 묶기**: 여러 사이트에 같은 공모전이 올라오면 하나로 합칩니다.
   - 제목을 정규화([말머리]·(부가설명)·기호를 빼고 "2026년"·"제5회" 같은 표기를 통일)해서 같고, 마감일 차이가 7일 이하이면 같은 공모전
   - 다른 사이트끼리 제목이 아주 비슷하고(글자 2개씩 묶어 비교한 유사도) 마감일 차이가 3일 이하이면 같은 공모전
   - 합칠 때는 정보가 자세한 사이트 순서(씽굿 → 콘테스트코리아 → 씽유 → 올콘 → 링커리어 → 위비티 → 캠퍼스픽 → 데브이벤트)로 대표를 정하고, 모든 원문 링크는 `sources`에 남깁니다.
4. **ID 유지**: 이전 `contests.json`에서 같은 원문 주소를 가진 공모전이 있으면 그 ID를 그대로 씁니다. 처음 보는 공모전은 원문 주소의 해시로 새 ID(`c` + 10자리)를 만듭니다. 그래서 북마크·접수 기록이 날마다 깨지지 않습니다.
5. **잠깐 실패 대비**: 이번에 못 본 공모전이라도 최근 7일 안에 봤고 아직 마감 전이면 남겨 둡니다. 전체 수집 결과가 0건이면 기존 파일을 덮어쓰지 않습니다.
6. **저장**: `generated_at`, `total`(묶은 뒤 개수), `raw_total`(묶기 전 개수), `sources`(사이트별 수집 결과·오류), `items`를 저장합니다.

공모전 한 건의 필드:

```
id, title, organizer, category, kind(공모전/대외활동), target_type, description,
prize, start_date, end_date, source, source_url, homepage_url, thumbnail_url,
views, sources[], first_seen, last_seen
```

### 4-2. 화면에서 데이터 쓰기 (`services/api.js`)

1. 앱이 열리면 `/data/contests.json`을 한 번 받아 메모리에 둡니다.
2. 처음 열릴 때 옛 ID(`contest_0001` 형식) 기록이 있으면 `legacy-map.json`을 보고 새 ID로 옮깁니다. 옮기기 전 원본은 `contestmate_backup_v1`에 백업합니다.
3. 북마크하거나 접수한 공모전은 정보 사본(스냅샷)을 저장해 둡니다. 나중에 목록에서 빠져도(마감 등) 내 기록 화면에는 계속 보입니다.
4. **맞춤 점수**: 맞춤 설정의 분야가 맞으면 +3, 키워드 하나당 +2(AND 조건이면 모두 맞아야 함), 참가 대상이 맞으면 +1. 제외 키워드가 들어 있으면 추천에서 뺍니다.
5. **캘린더**: 마감일 기준으로 FullCalendar 이벤트를 만들고 D-day에 따라 색을 다르게 칠합니다.

### 4-3. 내 기록 (localStorage)

| 키 | 내용 |
|---|---|
| `contestmate_bookmarks` | 북마크한 공모전 ID |
| `contestmate_applications` | 접수 완료 기록 (접수일, 메모) |
| `contestmate_snapshots` | 북마크·접수한 공모전 정보 사본 |
| `contestmate_hidden` | '관심 없음'으로 숨긴 공모전 |
| `contestmate_preferences` | 맞춤 설정 |

브라우저 데이터를 지우면 기록도 사라지므로, [맞춤 설정] 화면의 **기록 백업**으로 파일을 저장해 두는 것을 권합니다.
