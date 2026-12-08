"""
옛 버전(fallbackContests.json, ID 'contest_0001' 형식)에서 새 ID로 옮기는 지도 만들기.

브라우저에 저장된 북마크·접수 완료 기록은 옛 ID로 되어 있어서,
앱이 처음 열릴 때 이 지도를 보고 새 ID로 바꿔 준다.
새 데이터에 없는(이미 마감된) 공모전은 옛 정보를 그대로 넘겨 기록이 사라지지 않게 한다.

실행:  cd backend && python scripts/make_legacy_map.py <옛 fallbackContests.json>
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NEW = ROOT / "frontend" / "public" / "data" / "contests.json"
OUT = ROOT / "frontend" / "public" / "data" / "legacy-map.json"


def url_key(url: str) -> str:
    """사이트별 고유 번호만 뽑아 URL 표기 차이를 무시"""
    if not url:
        return ""
    for pat in [r"wevity\.com.*?ix=(\d+)", r"contestkorea\.com.*?str_no=(\w+)", r"linkareer\.com/activity/(\d+)",
                r"campuspick\.com/\w+/view\?id=(\d+)", r"all-con\.co\.kr/view/contest/(\d+)",
                r"thinkcontest\.com.*?contest_pk=(\d+)", r"thinkyou\.co\.kr/contest/(\d+)"]:
        m = re.search(pat, url)
        if m:
            return pat.split("\\.")[0] + ":" + m.group(1)
    return url.rstrip("/")


def main(old_path):
    old = json.loads(Path(old_path).read_text(encoding="utf-8"))
    new = json.loads(NEW.read_text(encoding="utf-8"))
    key_to_new = {}
    for it in new["items"]:
        for s in it.get("sources", []):
            key_to_new[url_key(s["url"])] = it["id"]

    mapping, matched = {}, 0
    for o in old:
        nid = key_to_new.get(url_key(o.get("source_url", "")))
        if nid:
            matched += 1
            mapping[o["id"]] = {"id": nid}
        else:
            snap = {k: o.get(k) for k in ["title", "organizer", "category", "target_type", "prize",
                                           "start_date", "end_date", "source", "source_url"]}
            snap["sources"] = [{"name": o.get("source"), "url": o.get("source_url")}]
            snap["date_unverified"] = True   # 옛 버전 마감일은 추정치인 경우가 있었음
            mapping[o["id"]] = {"id": o["id"], "snapshot": snap}
    OUT.write_text(json.dumps(mapping, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"옛 ID {len(old)}개 중 {matched}개를 새 데이터에 연결, 나머지는 옛 정보로 보존 → {OUT}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1])
