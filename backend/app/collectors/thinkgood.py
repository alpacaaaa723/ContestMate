import json
import re
from typing import List, Dict, Any
from bs4 import BeautifulSoup
from app.collectors.base import BaseCollector, make_item, normalize_category, today, ymd


class ThinkgoodCollector(BaseCollector):
    """
    씽굿(thinkcontest.com) 공모전 수집기
    - 목록 화면이 쓰는 subList.do(JSON)를 마감일 늦은 순으로 읽다가
      이미 마감된 항목이 나오면 멈춤
    - 접수기간, 주최, 참가자격, 시상금, 분야를 그대로 사용
    """

    API = "https://www.thinkcontest.com/thinkgood/user/contest/subList.do"
    VIEW = "https://www.thinkcontest.com/thinkgood/user/{reg}/view.do?contest_pk={pk}"

    def __init__(self):
        super().__init__(source_name="씽굿", base_url="https://www.thinkcontest.com")

    def _text(self, html: str) -> str:
        if not html:
            return ""
        text = BeautifulSoup(html, "html.parser").get_text("\n", strip=True)
        return re.sub(r"\n{2,}", "\n", text)

    def _summary(self, html: str) -> str:
        return self._text(html)[:600]

    @staticmethod
    def _time(dt: str):
        """'2027-05-31 23:59:00.0' → '23:59'. 00:00은 시각을 안 적은 것으로 봄."""
        m = re.search(r"\s(\d{2}):(\d{2})", dt or "")
        return f"{m.group(1)}:{m.group(2)}" if m and m.group(0).strip() != "00:00" else None

    async def collect(self, limit: int = 400) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        seen = set()
        headers = {
            "Content-Type": "application/json; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest",
            "Referer": f"{self.base_url}/thinkgood/user/contest/index.do",
        }
        today_s = ymd(today())
        for page in range(1, 61):
            if len(results) >= limit:
                break
            body = {
                "recordsPerPage": 10, "currentPageNo": page, "contest_field": "", "host_organ": "",
                "enter_qualified": "", "award_size": "", "searchStatus": "Y",
                "sidx": "finish_dt", "sord": "DESC",
            }
            try:
                resp = await self.client.post(self.API, content=json.dumps(body), headers=headers)
                rows = resp.json().get("listJsonData") or []
            except Exception as e:
                print(f"[Thinkgood] page {page} error: {e}")
                break
            if not rows:
                break
            stop = False
            for r in rows:
                end = (r.get("finish_dt") or "")[:10] or None
                if end and end < today_s:
                    stop = True
                    continue
                pk = r.get("contest_pk")
                if not pk or pk in seen or r.get("process") == "END":
                    continue
                seen.add(pk)
                title = r.get("program_nm") or ""
                field = r.get("contest_field_nm") or ""
                qual = r.get("enter_qualified_limit") or r.get("enter_qualified_nm") or ""
                results.append(make_item(
                    title=title,
                    organizer=r.get("host_company"),
                    category=normalize_category(title, field),
                    kind="대외활동" if r.get("reg_type") == "outside" else None,
                    target_type=qual,
                    prize=r.get("prize_money"),
                    description=self._summary(r.get("competition_syllabus")),
                    full_text=f"{title}\n{qual}\n{self._text(r.get('competition_syllabus'))}",
                    start_date=(r.get("accept_dt") or "")[:10] or None,
                    end_date=end,
                    end_time=self._time(r.get("finish_dt")),
                    source=self.source_name,
                    source_url=self.VIEW.format(reg=r.get("reg_type") or "contest", pk=pk),
                    homepage_url=(r.get("hompage_url") or "").split("?utm_")[0] or None,
                    views=r.get("hit"),
                ))
            if stop:
                break
            await self.pause()
        print(f"[Thinkgood] {len(results)}개 수집")
        return results[:limit]
