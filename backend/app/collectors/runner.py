import json
import uuid
from pathlib import Path
from typing import List, Dict, Any
from datetime import datetime, date, timedelta
from app.collectors.wevity import WevityCollector
from app.collectors.thinkgood import ThinkgoodCollector
from app.collectors.linkareer import LinkareerCollector
from app.collectors.contestkorea import ContestkoreaCollector
from app.collectors.allcon import AllconCollector
from app.collectors.campuspick import CampuspickCollector
from app.collectors.devevent import DevEventCollector
from app.collectors.thinkyou import ThinkyouCollector
from app.core.database import get_supabase_client, local_db

# 초기 데이터: 수집 스크립트(scripts/build_contests.py)가 만든 실제 공모전 목록을 그대로 사용
# (예전의 가짜 예시 공모전은 제거)
_DATA_FILE = Path(__file__).resolve().parents[3] / "frontend" / "public" / "data" / "contests.json"


def load_seed_contests() -> List[Dict[str, Any]]:
    try:
        items = json.loads(_DATA_FILE.read_text(encoding="utf-8")).get("items", [])
    except Exception:
        return []
    keep = ["title", "organizer", "category", "target_type", "description", "prize",
            "start_date", "end_date", "source", "source_url", "thumbnail_url"]
    dates = {"start_date", "end_date"}
    return [{k: (it.get(k) or (None if k in dates else "")) for k in keep} for it in items]


DEFAULT_SEED_CONTESTS = load_seed_contests()


class CollectorRunner:
    """
    사이트별 수집기를 순차 또는 병렬 실행하고 DB에 저장하는 오케스트레이터
    """
    def __init__(self):
        self.collectors = [
            WevityCollector(),
            LinkareerCollector(),
            CampuspickCollector(),
            AllconCollector(),
            DevEventCollector(),
            ContestkoreaCollector(),
            ThinkgoodCollector(),
            ThinkyouCollector(),
        ]

    def _save_contests(self, items: List[Dict[str, Any]]) -> int:
        supabase = get_supabase_client()
        saved_count = 0
        now_iso = datetime.utcnow().isoformat()

        for item in items:
            source_url = item.get("source_url")
            if not source_url:
                continue

            record = {
                **item,
                "updated_at": now_iso,
                "last_crawled_at": now_iso
            }

            if supabase:
                try:
                    # UPSERT by source_url
                    res = supabase.table("contests").upsert(
                        record, on_conflict="source_url"
                    ).execute()
                    saved_count += 1
                except Exception as e:
                    print(f"[CollectorRunner] Supabase upsert error: {e}")
            else:
                # Local in-memory upsert
                existing_id = None
                for cid, cdata in local_db.contests.items():
                    if cdata.get("source_url") == source_url:
                        existing_id = cid
                        break

                if existing_id:
                    record["id"] = existing_id
                    record["created_at"] = local_db.contests[existing_id].get("created_at")
                    local_db.contests[existing_id] = record
                else:
                    record["id"] = f"contest_{uuid.uuid4().hex[:8]}"
                    record["created_at"] = now_iso
                    local_db.contests[record["id"]] = record
                saved_count += 1

        return saved_count

    def _log_collector_run(self, source: str, status: str, count: int, error_msg: str, started_at: datetime, completed_at: datetime):
        supabase = get_supabase_client()
        log_entry = {
            "id": f"log_{uuid.uuid4().hex[:8]}",
            "source": source,
            "status": status,
            "collected_count": count,
            "error_message": error_msg,
            "started_at": started_at.isoformat(),
            "completed_at": completed_at.isoformat()
        }

        if supabase:
            try:
                supabase.table("collector_logs").insert(log_entry).execute()
            except Exception as e:
                print(f"[CollectorRunner] Supabase log insert error: {e}")
        else:
            local_db.collector_logs.append(log_entry)

    async def run_all(self) -> Dict[str, Any]:
        """모든 수집기 실행 및 통계 반환"""
        # 먼저 기본 시드 데이터가 비어있다면 자동 적재
        if len(local_db.contests) == 0:
            self._save_contests(DEFAULT_SEED_CONTESTS)

        summary = {}
        for collector in self.collectors:
            started_at = datetime.utcnow()
            status = "SUCCESS"
            err_msg = None
            collected_count = 0

            try:
                # robots.txt 확인
                is_allowed = await collector.check_robots_allowed(collector.base_url)
                if not is_allowed:
                    status = "FAILED"
                    err_msg = "Disallowed by robots.txt"
                    summary[collector.source_name] = {"status": status, "count": 0, "error": err_msg}
                    self._log_collector_run(collector.source_name, status, 0, err_msg, started_at, datetime.utcnow())
                    continue

                items = await collector.collect(limit=120)
                if items:
                    collected_count = self._save_contests(items)
                else:
                    status = "PARTIAL"
                    err_msg = "0 items collected (possible dynamic rendering or anti-scraping policy)"

                summary[collector.source_name] = {
                    "status": status,
                    "count": collected_count,
                    "error": err_msg
                }
            except Exception as e:
                status = "FAILED"
                err_msg = str(e)
                summary[collector.source_name] = {
                    "status": status,
                    "count": 0,
                    "error": err_msg
                }
            finally:
                completed_at = datetime.utcnow()
                self._log_collector_run(collector.source_name, status, collected_count, err_msg, started_at, completed_at)

        return summary

    async def close_all(self):
        for col in self.collectors:
            await col.close()

collector_runner = CollectorRunner()
