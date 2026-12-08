import re
from typing import List, Dict, Any
from bs4 import BeautifulSoup
from app.collectors.base import BaseCollector, make_item, date_from_dday, parse_period, today, ymd


class ThinkyouCollector(BaseCollector):
    """
    씽유(thinkyou.co.kr) 공모전 수집기 (신규)
    - 목록(/contest/?page=N&pagesize=45)의 진행기간·D-day·주최 파싱
    """

    def __init__(self):
        super().__init__(source_name="씽유", base_url="https://thinkyou.co.kr")

    def _parse(self, html: str, seen: set) -> tuple[List[Dict[str, Any]], int]:
        soup = BeautifulSoup(html, "html.parser")
        out, rows = [], 0
        for tr in soup.select("#contestArea .tr"):
            a = tr.select_one(".title a[href*='/contest/']")
            if not a:
                continue
            rows += 1
            m = re.search(r"/contest/(\d+)/", a.get("href", ""))
            if not m or m.group(1) in seen:
                continue
            seen.add(m.group(1))
            h3 = a.select_one("h3")
            title = h3.get_text(" ", strip=True) if h3 else a.get_text(" ", strip=True)
            dd = a.select_one("dd")
            organizer = dd.get_text(" ", strip=True).replace("주최 :", "").strip() if dd else None
            etcs = tr.select(".etc")
            period = etcs[0].get_text(" ", strip=True) if etcs else ""
            start, end = parse_period(period)
            stat = tr.select_one(".statNew")
            stat_text = stat.get_text(" ", strip=True) if stat else ""
            end = end or date_from_dday(stat_text)
            if "마감" in stat_text and "임박" not in stat_text:
                continue
            if not end or end < ymd(today()):
                continue
            views = None
            if len(etcs) > 1 and etcs[-1].get_text(strip=True).isdigit():
                views = int(etcs[-1].get_text(strip=True))
            out.append(make_item(
                title=title,
                organizer=organizer,
                start_date=start,
                end_date=end,
                source=self.source_name,
                source_url=f"{self.base_url}/contest/{m.group(1)}/",
                views=views,
            ))
        return out, rows

    async def collect(self, limit: int = 400) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen: set = set()
        for page in range(1, 11):
            if len(results) >= limit:
                break
            try:
                resp = await self.client.get(f"{self.base_url}/contest/?page={page}&pagesize=45&serstatus=1")
                if resp.status_code != 200:
                    break
                items, rows = self._parse(resp.text, seen)
                results.extend(items)
                if rows == 0 or (page > 2 and not items):
                    break
            except Exception as e:
                print(f"[Thinkyou] page {page} error: {e}")
                break
            await self.pause()
        print(f"[Thinkyou] {len(results)}개 수집")
        return results[:limit]
