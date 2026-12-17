import json
import re
from datetime import datetime
from typing import List, Dict, Any
from app.collectors.base import BaseCollector, make_item, today, ymd


class LinkareerCollector(BaseCollector):
    """
    링커리어 공모전 수집기
    - 목록 페이지(/list/contest?page=N)의 __NEXT_DATA__ 안 Apollo 캐시에서
      제목·주최·마감 시각(recruitCloseAt)·썸네일을 읽음
    """

    # 공모전 목록은 끝(빈 쪽)까지, 대외활동은 수가 아주 많아(40쪽+) 최근 10쪽만
    LISTS = [("contest", "공모전", 40), ("activity", "대외활동", 10)]

    def __init__(self):
        super().__init__(source_name="링커리어", base_url="https://linkareer.com")

    def _parse(self, html: str, kind: str, seen: set) -> tuple[List[Dict[str, Any]], int]:
        m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
        if not m:
            return [], 0
        data = json.loads(m.group(1))
        state = data.get("props", {}).get("pageProps", {}).get("__APOLLO_STATE__", {}) or {}
        out, rows = [], 0
        for key, act in state.items():
            if not key.startswith("Activity:") or "title" not in act:
                continue
            rows += 1
            aid = act.get("id")
            if not aid or aid in seen:
                continue
            seen.add(aid)
            close = act.get("recruitCloseAt")
            # 마감 시각은 한국 시간 기준 (GitHub Actions도 TZ=Asia/Seoul로 실행)
            close_dt = datetime.fromtimestamp(close / 1000) if close else None
            end = ymd(close_dt.date()) if close_dt else None
            end_time = close_dt.strftime("%H:%M") if close_dt and close_dt.strftime("%H:%M") != "00:00" else None
            if not end or end < ymd(today()):
                continue
            thumb = None
            ref = (act.get("thumbnailImage") or {}).get("__ref")
            if ref and ref in state:
                thumb = state[ref].get("url")
            out.append(make_item(
                title=act["title"],
                organizer=act.get("organizationName"),
                kind=kind if kind == "대외활동" else None,
                end_date=end,
                end_time=end_time,
                source=self.source_name,
                source_url=f"{self.base_url}/activity/{aid}",
                thumbnail_url=thumb,
                views=act.get("viewCount"),
            ))
        return out, rows

    async def collect(self, limit: int = 800) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen: set = set()
        for path, kind, max_pages in self.LISTS:
            for page in range(1, max_pages + 1):
                if len(results) >= limit:
                    break
                resp = await self.get_page(f"{self.base_url}/list/{path}?page={page}")
                if resp is None:
                    print(f"[Linkareer] {path} page {page} 건너뜀")
                    continue
                try:
                    items, rows = self._parse(resp.text, kind, seen)
                except Exception as e:
                    print(f"[Linkareer] {path} page {page} 해석 실패: {e}")
                    continue
                results.extend(items)
                if rows == 0:
                    break
                await self.pause()
        print(f"[Linkareer] {len(results)}개 수집")
        return results[:limit]
