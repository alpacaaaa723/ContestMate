from typing import List, Dict, Any
from app.collectors.base import BaseCollector, make_item, today, ymd


class CampuspickCollector(BaseCollector):
    """
    캠퍼스픽(에브리커리어) 공모전·대외활동 수집기
    - 사이트가 쓰는 목록 API(api2.campuspick.com)에서 마감일(endDate)을 그대로 사용
    """

    API = "https://api2.campuspick.com/find/activity/list"
    TARGETS = [(1, "공모전", 400), (2, "대외활동", 100)]  # (target, 종류, 최대 개수)

    def __init__(self):
        super().__init__(source_name="캠퍼스픽", base_url="https://www.campuspick.com")

    async def collect(self, limit: int = 500) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen = set()
        for target, kind, cap in self.TARGETS:
            got = 0
            offset = 0
            while got < cap and len(results) < limit:
                try:
                    resp = await self.client.post(self.API, data={"target": target, "limit": 100, "offset": offset})
                    acts = (resp.json().get("result") or {}).get("activities") or []
                except Exception as e:
                    print(f"[Campuspick] target {target} offset {offset} error: {e}")
                    break
                # 최신 등록순이라 진행 중인 공고가 하나도 없는 페이지가 나오면 그 뒤는 지난 공고
                if not acts or not any((a.get("endDate") or "") >= ymd(today()) for a in acts):
                    break
                for a in acts:
                    aid = a.get("id")
                    end = a.get("endDate")
                    if not aid or aid in seen or not end or end < ymd(today()):
                        continue
                    seen.add(aid)
                    page = "contest" if target == 1 else "activity"
                    results.append(make_item(
                        title=a.get("title", ""),
                        organizer=a.get("company"),
                        kind=kind if kind == "대외활동" else None,
                        end_date=end,
                        source=self.source_name,
                        source_url=f"{self.base_url}/{page}/view?id={aid}",
                        thumbnail_url=a.get("image"),
                        views=a.get("viewCount"),
                    ))
                    got += 1
                offset += 100
                await self.pause()
        print(f"[Campuspick] {len(results)}개 수집")
        return results[:limit]
