import re
from typing import List, Dict, Any
from bs4 import BeautifulSoup
from app.collectors.base import (
    BaseCollector, make_item, date_from_dday, parse_period, normalize_category, today, ymd
)


class ContestkoreaCollector(BaseCollector):
    """
    콘테스트코리아 공모전(int_gbn=1)·대외활동(int_gbn=2) 수집기
    - 목록 한 페이지 60개씩, D-day와 '접수 기간'으로 마감일 계산
    - 주최, 참가 대상, 분야(카테고리 라벨) 파싱
    """

    LISTS = [(1, "공모전", 25), (2, "대외활동", 6)]  # (int_gbn, 종류, 최대 페이지) — 빈 쪽이 나오면 먼저 멈춤

    def __init__(self):
        super().__init__(source_name="콘테스트코리아", base_url="https://www.contestkorea.com")

    def _host_field(self, li, label: str) -> str:
        for h in li.select(".host li"):
            strong = h.select_one("strong")
            if strong and label in strong.get_text():
                strong.decompose()
                return re.sub(r"\s+", " ", h.get_text(" ", strip=True)).lstrip(". ").strip()
        return ""

    def _parse(self, html: str, kind: str, seen: set) -> tuple[List[Dict[str, Any]], int]:
        soup = BeautifulSoup(html, "html.parser")
        out, rows = [], 0
        for li in soup.select("li"):
            a = li.select_one(".title a[href*='view.php']")
            if not a:
                continue
            rows += 1
            href = a.get("href", "")
            url = f"{self.base_url}/sub/{href.lstrip('/')}" if not href.startswith("http") else href
            m = re.search(r"str_no=(\w+)", url)
            if not m or m.group(1) in seen:
                continue
            seen.add(m.group(1))
            title_el = a.select_one(".txt")
            title = title_el.get_text(" ", strip=True) if title_el else a.get_text(" ", strip=True)
            cat_el = a.select_one(".category")
            raw_cat = cat_el.get_text(strip=True) if cat_el else ""

            dday_el = li.select_one(".d-day .day")
            cond_el = li.select_one(".d-day .condition")
            cond = cond_el.get_text(strip=True) if cond_el else ""
            step1 = li.select_one(".step-1")
            period = step1.get_text(" ", strip=True).replace("접수", "") if step1 else ""
            start, end = parse_period(period)
            # 연도가 없는 '접수 기간'은 올해 기준 → 올해보다 반년 이상 앞이면 작년으로 봄
            if start and start > ymd(today().replace(month=12, day=31)):
                start = None
            dd = date_from_dday(dday_el.get_text(" ", strip=True)) if dday_el else None
            end = dd or end
            if "마감" in cond and "임박" not in cond:
                continue
            if not end or end < ymd(today()):
                continue

            out.append(make_item(
                title=title,
                organizer=self._host_field(li, "주최"),
                target_type=self._host_field(li, "대상"),
                category=normalize_category(title, raw_cat),
                kind=kind,
                description=f"분야: {raw_cat}" if raw_cat else None,
                start_date=start,
                end_date=end,
                source=self.source_name,
                source_url=url,
            ))
        return out, rows

    async def collect(self, limit: int = 800) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen: set = set()
        for gbn, kind, max_pages in self.LISTS:
            for page in range(1, max_pages + 1):
                if len(results) >= limit:
                    break
                url = f"{self.base_url}/sub/list.php?displayrow=60&int_gbn={gbn}&Txt_sGn=1&page={page}"
                resp = await self.get_page(url)
                if resp is None:
                    print(f"[ContestKorea] {url} 건너뜀")
                    continue
                try:
                    items, rows = self._parse(resp.text, kind, seen)
                except Exception as e:
                    print(f"[ContestKorea] {url} 해석 실패: {e}")
                    continue
                results.extend(items)
                if rows == 0 or (page > 3 and not items):
                    break
                await self.pause()
        print(f"[ContestKorea] {len(results)}개 수집")
        return results[:limit]
