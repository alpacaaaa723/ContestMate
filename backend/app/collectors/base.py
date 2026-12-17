from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, date
import asyncio
import re
import urllib.robotparser
import httpx


# ──────────────────────────────────────────────────────────────
# 공통 정규화 도우미
#  - 마감일을 알 수 없으면 None (가짜 날짜를 만들지 않음)
#  - 분야는 9개 공통 분류로 통일
# ──────────────────────────────────────────────────────────────

CATEGORY_RULES = [
    ("AI / 인공지능", ["AI", "인공지능", "데이터", "빅데이터", "딥러닝", "머신러닝", "LLM", "GPT", "프롬프트"]),
    ("IT / 개발", ["웹", "모바일", "IT", "SW", "소프트웨어", "프로그래밍", "개발", "코딩", "해커톤", "보안", "앱", "게임"]),
    ("기획 / 아이디어", ["기획", "아이디어", "전략", "신사업", "정책", "네이밍", "슬로건", "논문", "제안", "명칭", "이름"]),
    ("디자인", ["디자인", "캐릭터", "웹툰", "일러스트", "포스터", "패키지", "그림", "미술", "로고", "굿즈"]),
    ("마케팅", ["마케팅", "광고", "홍보", "브랜딩", "PR", "서포터즈", "기자단", "앰배서더"]),
    ("영상 / 콘텐츠", ["영상", "사진", "UCC", "콘텐츠", "컨텐츠", "유튜브", "숏폼", "촬영", "영화", "음악", "수기", "에세이", "문학", "시나리오"]),
    ("창업", ["창업", "스타트업", "벤처", "비즈니스"]),
    ("과학 / 기술", ["과학", "공학", "기술", "R&D", "환경", "건축", "에너지", "로봇", "드론"]),
]

CATEGORIES = [c for c, _ in CATEGORY_RULES] + ["기타"]


def normalize_category(*texts: str) -> str:
    text = " ".join(t for t in texts if t)
    for cat, kws in CATEGORY_RULES:
        if any(k in text for k in kws):
            return cat
    return "기타"


ACTIVITY_WORDS = ["서포터즈", "기자단", "앰배서더", "봉사", "멘토링", "인턴", "교육생", "참여자 모집", "모집", "체험단", "강연", "설명회", "컨퍼런스", "세미나", "밋업", "Meetup", "웨비나"]
CONTEST_WORDS = ["공모", "대회", "경진", "챌린지", "해커톤", "콘테스트", "어워드", "올림피아드", "페스티벌", "공모전", "아이디어톤"]


def guess_kind(title: str, default: str = "공모전") -> str:
    """공모전 / 대외활동 구분 (제목 기준)"""
    if any(w in title for w in CONTEST_WORDS):
        return "공모전"
    if any(w in title for w in ACTIVITY_WORDS):
        return "대외활동"
    return default


def today() -> date:
    return datetime.now().date()


def ymd(d: Optional[date]) -> Optional[str]:
    return d.strftime("%Y-%m-%d") if d else None


def date_from_dday(text: str) -> Optional[str]:
    """'D-13', 'D-Day', '오늘마감' → 실제 날짜. 모르면 None."""
    if not text:
        return None
    m = re.search(r"D\s*-\s*(\d+)", text, re.I)
    if m:
        return ymd(today() + timedelta(days=int(m.group(1))))
    if re.search(r"D\s*-?\s*Day|오늘\s*마감", text, re.I):
        return ymd(today())
    return None


def parse_date(text: str, ref_year: Optional[int] = None) -> Optional[str]:
    """'2026.12.17', '26-12-17', '12.17' 같은 날짜 하나 → YYYY-MM-DD"""
    if not text:
        return None
    m = re.search(r"(\d{4}|\d{2})[.\-/년]\s*(\d{1,2})[.\-/월]\s*(\d{1,2})", text)
    if m:
        y, mo, d = m.groups()
        y = int(y) + (2000 if len(y) == 2 else 0)
    else:
        m = re.search(r"(\d{1,2})[.\-/월]\s*(\d{1,2})", text)
        if not m:
            return None
        mo, d = m.groups()
        y = ref_year or today().year
    try:
        return ymd(date(int(y), int(mo), int(d)))
    except ValueError:
        return None


def parse_period(text: str) -> tuple[Optional[str], Optional[str]]:
    """'2026.11.18 ~ 2026.12.17' / '11.19~12.31' → (시작, 마감). 연도가 없으면 올해·내년 중 자연스러운 쪽."""
    if not text:
        return None, None
    parts = re.split(r"~|∼|〜", text, maxsplit=1)
    start = parse_date(parts[0])
    end = parse_date(parts[1]) if len(parts) > 1 else None
    if start and end and end < start and not re.search(r"\d{4}|\d{2}[.\-/]\d{1,2}[.\-/]\d{1,2}", parts[1]):
        # 연도 없는 마감일이 시작보다 앞서면 다음 해
        y, rest = end.split("-", 1)
        end = f"{int(y) + 1}-{rest}"
    if start and not end and len(parts) == 1:
        return None, start
    return start, end


# ── 요강 위험 표시 ──
# 요강 원문에서 참가 전에 꼭 알아야 할 조건을 찾음. 문장 단위로 보고, 찾은 것만 표시(없다고 단정하지 않음)
RISK_RULES = [
    ("ai_banned", [
        r"(생성형\s*AI|생성형\s*인공지능|AI\s*(툴|도구|프로그램)?|인공지능)[^.\n]{0,40}(금지|불가|제한|제외|허용하지|허용되지|사용할\s*수\s*없|활용할\s*수\s*없|실격|취소)",
        r"(금지|불가)[^.\n]{0,15}(생성형\s*AI|생성형\s*인공지능)",
    ]),
    ("rights_to_host", [
        r"(저작권|저작재산권|지식재산권|소유권|판권|모든\s*권리)[^.\n]{0,40}(주최|주관|귀속|양도|이전)",
    ]),
    ("unpublished_only", [
        r"미발표|미공개\s*(작|창작)|발표되지\s*않은|타\s*(공모전|대회)[^.\n]{0,20}(수상|입상)",
    ]),
    ("no_return", [r"반환(하지|되지|\s*불가|\s*안)"]),
    ("one_entry", [
        r"중복\s*(응모|지원|접수|제출|참가)[^.\n]{0,10}(불가|금지|제한|안\s*됨)",
        r"1\s*인(당)?\s*1\s*(작품|건|편|점|개)",
    ]),
]


# 찾은 문장 바로 뒤나 안에 이런 말이 있으면 반대 뜻("제한 없음", "AI가 아닌 경우 제외")이라 뺌
NEGATE = re.compile(r"제한\s*(없|않)|없이|아닌|않는|않은\s*경우|사용\s*가능|활용\s*가능|필수")


def detect_flags(text: str) -> List[str]:
    if not text:
        return []
    out = []
    for code, pats in RISK_RULES:
        for p in pats:
            if any(not NEGATE.search(text[m.start():m.end() + 6]) for m in re.finditer(p, text, re.I)):
                out.append(code)
                break
    return out


def make_item(**kw) -> Dict[str, Any]:
    """수집기 공통 출력 형식"""
    title = re.sub(r"\s+", " ", (kw.get("title") or "").replace("﻿", "")).strip()
    title = re.sub(r"\s*(N?새글|NEW|HOT|SPECIAL)$", "", title).strip()   # 사이트가 붙인 꼬리표 제거
    title = re.sub(r"\s*\((내용변경|내용 변경|수정|마감연장|기간연장|연장)\)", "", title).strip()
    item = {
        "title": title,
        "organizer": (kw.get("organizer") or "").strip() or None,
        "category": kw.get("category") or normalize_category(title, kw.get("raw_category", "")),
        "kind": kw.get("kind") or guess_kind(title),
        "target_type": (kw.get("target_type") or "").strip() or None,
        "description": (kw.get("description") or "").strip() or None,
        "prize": (kw.get("prize") or "").strip() or None,
        "start_date": kw.get("start_date"),
        "end_date": kw.get("end_date"),
        # 마감 시각(HH:MM). 사이트가 알려 줄 때만 넣음
        "end_time": kw.get("end_time"),
        "source": kw["source"],
        "source_url": kw["source_url"],
        "homepage_url": kw.get("homepage_url"),
        "thumbnail_url": kw.get("thumbnail_url"),
        "views": kw.get("views"),
        # 요강 전문이 있으면 그걸로, 없으면 제목·설명으로 찾음
        "flags": detect_flags(kw.get("full_text") or f"{title}\n{kw.get('description') or ''}"),
    }
    return item


class BaseCollector(ABC):
    """
    모든 사이트별 수집기가 구현해야 하는 추상 기본 클래스
    """
    # 요청 사이 간격(초) – 사이트에 부담을 주지 않도록
    request_delay = 0.4

    def __init__(self, source_name: str, base_url: str):
        self.source_name = source_name
        self.base_url = base_url
        self.client = httpx.AsyncClient(
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                "Accept-Language": "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
            },
            timeout=20.0,
            transport=httpx.AsyncHTTPTransport(retries=2, verify=False),  # 연결 실패 시 2번 더 시도
            follow_redirects=True,
            verify=False
        )

    async def pause(self):
        await asyncio.sleep(self.request_delay)

    async def get_page(self, url: str, tries: int = 3) -> Optional[httpx.Response]:
        """GET을 몇 번 다시 시도. 잠깐 막히거나(429·5xx) 시간 초과여도 쪽 하나 때문에 수집 전체가 멈추지 않게 함.
        끝내 실패하면 None."""
        for attempt in range(tries):
            try:
                resp = await self.client.get(url)
                if resp.status_code == 200:
                    return resp
                if resp.status_code not in (429, 500, 502, 503, 504):
                    return None
            except httpx.HTTPError as e:
                print(f"[{self.source_name}] {url} 시도 {attempt + 1} 실패: {e}")
            await asyncio.sleep(2 * (attempt + 1))
        return None

    async def check_robots_allowed(self, target_url: str) -> bool:
        """robots.txt 규칙을 확인하여 크롤링 가능 여부 판단"""
        try:
            robots_url = f"{self.base_url.rstrip('/')}/robots.txt"
            resp = await self.client.get(robots_url)
            if resp.status_code == 200:
                rp = urllib.robotparser.RobotFileParser()
                rp.parse(resp.text.splitlines())
                return rp.can_fetch("*", target_url)
            return True
        except Exception as e:
            print(f"[{self.source_name}] robots.txt check warning ({e}), defaulting to allow.")
            return True

    @abstractmethod
    async def collect(self, limit: int = 50) -> List[Dict[str, Any]]:
        pass

    async def close(self):
        await self.client.aclose()
