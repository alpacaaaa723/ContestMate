import re
from typing import List, Dict, Any
from bs4 import BeautifulSoup
from app.collectors.base import BaseCollector, make_item, date_from_dday, normalize_category


class WevityCollector(BaseCollector):
    """
    위비티(Wevity) 공모전 수집기
    - 목록(gp=1..N)의 D-day로 마감일 계산, '분야' 줄로 분류
    - 마감된 공모전과 D-day가 없는 항목은 건너뜀
    """

    def __init__(self):
        super().__init__(source_name="위비티", base_url="https://www.wevity.com")

    def _parse_page(self, html: str, seen: set) -> List[Dict[str, Any]]:
        soup = BeautifulSoup(html, "html.parser")
        out = []
        for li in soup.select(".list li:not(.top)"):
            a = li.select_one(".tit a")
            if not a:
                continue
            m = re.search(r"ix=(\d+)", a.get("href", ""))
            if not m:
                continue
            url = f"{self.base_url}/?c=find&s=1&gbn=view&ix={m.group(1)}"
            if url in seen:
                continue
            seen.add(url)
            for span in a.select("span"):
                span.decompose()
            title = a.get_text(" ", strip=True)
            day_text = li.select_one(".day").get_text(" ", strip=True) if li.select_one(".day") else ""
            if "마감" in day_text and "임박" not in day_text:
                continue
            end_date = date_from_dday(day_text)
            if not end_date:
                continue
            field = li.select_one(".sub-tit")
            field_text = field.get_text(" ", strip=True).replace("분야 :", "").strip() if field else ""
            organ = li.select_one(".organ")
            read = li.select_one(".read")
            views = int(re.sub(r"\D", "", read.get_text())) if read and re.sub(r"\D", "", read.get_text()) else None
            kind = "대외활동" if field_text.strip() == "대외활동/서포터즈" else None
            out.append(make_item(
                title=title,
                organizer=organ.get_text(strip=True) if organ else None,
                category=normalize_category(title, field_text),
                kind=kind,
                description=f"분야: {field_text}" if field_text else None,
                end_date=end_date,
                source=self.source_name,
                source_url=url,
                views=views,
            ))
        return out

    async def collect(self, limit: int = 300) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen: set = set()
        for page in range(1, 31):
            if len(results) >= limit:
                break
            try:
                resp = await self.client.get(f"{self.base_url}/?c=find&s=1&gp={page}")
                if resp.status_code != 200:
                    break
                items = self._parse_page(resp.text, seen)
                if not items and page > 1:
                    break
                results.extend(items)
            except Exception as e:
                print(f"[Wevity] page {page} error: {e}")
                break
            await self.pause()
        print(f"[Wevity] {len(results)}개 수집")
        return results[:limit]
