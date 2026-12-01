import uuid
from typing import List, Dict, Any
from datetime import datetime, timezone
from app.core.database import get_supabase_client, local_db
from app.services.matcher_service import matcher_service


class ApplicationService:
    def get_applications(self, user_id: str = "demo_user") -> List[Dict[str, Any]]:
        supabase = get_supabase_client()
        apps_data = []

        if supabase:
            try:
                res = supabase.table("applications").select("*, contests(*)").eq("user_id", user_id).execute()
                apps_data = res.data or []
            except Exception as e:
                print(f"[ApplicationService] Supabase get applications error: {e}")

        if not apps_data:
            user_apps = [a for a in local_db.applications if a["user_id"] == user_id]
            bookmarked_ids = {b["contest_id"] for b in local_db.bookmarks if b["user_id"] == user_id}
            for app in user_apps:
                cid = app["contest_id"]
                cdata = local_db.contests.get(cid)
                if not cdata:
                    for c in local_db.contests.values():
                        if str(c.get("id")) == str(cid):
                            cdata = c
                            break

                enriched_c = None
                if cdata:
                    enriched_c = dict(cdata)
                    enriched_c["dday"] = matcher_service.calculate_dday(cdata.get("end_date"))
                    enriched_c["is_bookmarked"] = str(cid) in bookmarked_ids

                apps_data.append({
                    "id": app["id"],
                    "user_id": user_id,
                    "contest_id": cid,
                    "status": app.get("status", "applied"),
                    "memo": app.get("memo", ""),
                    "applied_at": app["applied_at"],
                    "contest": enriched_c,
                })

        return apps_data

    def add_application(self, user_id: str, contest_id: str, memo: str = "") -> Dict[str, Any]:
        supabase = get_supabase_client()
        now_iso = datetime.now(timezone.utc).isoformat()
        app_id = f"app_{uuid.uuid4().hex[:8]}"

        if supabase:
            try:
                res = supabase.table("applications").upsert({
                    "user_id": user_id,
                    "contest_id": contest_id,
                    "status": "applied",
                    "memo": memo or "",
                    "applied_at": now_iso,
                }, on_conflict="user_id,contest_id").execute()
                if res.data:
                    return res.data[0]
            except Exception as e:
                print(f"[ApplicationService] Supabase application add error: {e}")

        for a in local_db.applications:
            if a["user_id"] == user_id and str(a["contest_id"]) == str(contest_id):
                if memo is not None and memo != "":
                    a["memo"] = memo
                return a

        new_app = {
            "id": app_id,
            "user_id": user_id,
            "contest_id": str(contest_id),
            "status": "applied",
            "memo": memo or "",
            "applied_at": now_iso,
        }
        local_db.applications.append(new_app)
        return new_app

    def update_memo(self, user_id: str, contest_id: str, memo: str) -> Dict[str, Any]:
        supabase = get_supabase_client()
        if supabase:
            try:
                res = supabase.table("applications").update({"memo": memo}).eq("user_id", user_id).eq("contest_id", contest_id).execute()
                if res.data:
                    return res.data[0]
            except Exception as e:
                print(f"[ApplicationService] Supabase update memo error: {e}")

        for a in local_db.applications:
            if a["user_id"] == user_id and str(a["contest_id"]) == str(contest_id):
                a["memo"] = memo
                return a
        return self.add_application(user_id=user_id, contest_id=contest_id, memo=memo)

    def remove_application(self, user_id: str, contest_id: str) -> bool:
        supabase = get_supabase_client()
        if supabase:
            try:
                supabase.table("applications").delete().eq("user_id", user_id).eq("contest_id", contest_id).execute()
            except Exception as e:
                print(f"[ApplicationService] Supabase application remove error: {e}")

        before = len(local_db.applications)
        local_db.applications = [
            a for a in local_db.applications
            if not (a["user_id"] == user_id and str(a["contest_id"]) == str(contest_id))
        ]
        return len(local_db.applications) < before


application_service = ApplicationService()
