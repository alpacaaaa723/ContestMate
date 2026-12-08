# 🏆 ContestMate - 공모전 모아보기 · 마감 관리

국내 공모전 사이트 8곳의 공모전을 매일 모아서, **여러 사이트에 함께 올라온 같은 공모전은 하나로 묶어** 보여 주는 웹앱(PWA)입니다.
북마크·접수 완료·메모를 기록하고 마감 캘린더로 관리할 수 있습니다.

배포 주소: https://contest-mate.vercel.app

## 수집하는 사이트

| 사이트 | 방식 | 마감일 출처 |
|---|---|---|
| 씽굿 (thinkcontest.com) | 목록 JSON | 접수 마감 시각 |
| 콘테스트코리아 | 목록 HTML | D-day · 접수 기간 |
| 씽유 (thinkyou.co.kr) | 목록 HTML | 진행 기간 |
| 올콘 (all-con.co.kr) | 목록 JSON | 접수 기간 |
| 링커리어 | 목록 페이지 내장 데이터 | 모집 마감 시각 |
| 위비티 | 목록 HTML | D-day |
| 캠퍼스픽(에브리커리어) | 목록 JSON | 마감일 |
| 데브이벤트 (GitHub) | README | 접수 기간 (해커톤·대회만) |

- 마감일을 알 수 없는 항목은 날짜를 지어내지 않고 뺍니다.
- 각 사이트 robots.txt가 허용하는 목록 페이지만, 요청 사이에 간격을 두고 읽습니다.

## 데이터 흐름

```
GitHub Actions (매일 06:00 KST)
  └ backend/scripts/build_contests.py
      ├ 8개 수집기 실행 (backend/app/collectors/)
      ├ 마감 지난 공모전 제외
      ├ 같은 공모전 묶기 (제목 정규화 + 비슷한 제목·같은 마감일)
      ├ ID 유지 (한 번 붙은 ID는 계속 사용 → 북마크가 안 깨짐)
      └ frontend/public/data/contests.json 저장 → 커밋 → Vercel 자동 배포
```

- 한 사이트 수집이 실패해도 최근 7일 안에 봤고 아직 마감 전인 공모전은 남겨 둡니다.
- 수집 결과가 0건이면 기존 파일을 덮어쓰지 않습니다.

## 내 기록 (브라우저 localStorage)

| 키 | 내용 |
|---|---|
| `contestmate_bookmarks` | 북마크한 공모전 ID |
| `contestmate_applications` | 접수 완료 기록 (접수일, 메모) |
| `contestmate_snapshots` | 북마크·접수한 공모전 정보 사본 (목록에서 빠져도 기록 유지) |
| `contestmate_hidden` | '관심 없음'으로 숨긴 공모전 |
| `contestmate_preferences` | 맞춤 설정 |

- 옛 버전 ID(`contest_0001` 형식)는 앱이 처음 열릴 때 `public/data/legacy-map.json`을 보고 새 ID로 자동으로 옮깁니다 (옮기기 전 원본은 `contestmate_backup_v1`에 백업).
- [맞춤 설정] 화면에서 내 기록을 파일로 저장하거나 불러올 수 있습니다.

## 로컬에서 실행

```bash
# 공모전 데이터 새로 만들기
cd backend
pip install httpx beautifulsoup4
python scripts/build_contests.py

# 화면
cd ../frontend
npm install
npm run dev        # http://localhost:5173
```

## 기술 스택

- Frontend: React 18 + Vite + Tailwind CSS + FullCalendar + PWA
- 수집: Python, httpx, BeautifulSoup4
- 자동 업데이트: GitHub Actions → Vercel
- `backend/`의 FastAPI 서버·Supabase·텔레그램 알림 코드는 남아 있지만, 현재 배포된 앱은 서버 없이 정적 데이터로 동작합니다.
