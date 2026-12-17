"""
공모전 데이터 빌드 스크립트

모든 수집기를 돌려서
  1) 마감 안 된 공모전만 모으고
  2) 여러 사이트에 함께 올라온 같은 공모전을 하나로 합치고
  3) 한번 붙은 ID는 계속 유지되게(북마크·접수 기록 보존) ID를 붙인 뒤
  4) frontend/public/data/contests.json 으로 저장한다.

실행:  cd backend && python scripts/build_contests.py
"""
import asyncio
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.collectors.wevity import WevityCollector            # noqa: E402
from app.collectors.linkareer import LinkareerCollector      # noqa: E402
from app.collectors.campuspick import CampuspickCollector    # noqa: E402
from app.collectors.allcon import AllconCollector            # noqa: E402
from app.collectors.devevent import DevEventCollector        # noqa: E402
from app.collectors.contestkorea import ContestkoreaCollector  # noqa: E402
from app.collectors.thinkgood import ThinkgoodCollector      # noqa: E402
from app.collectors.thinkyou import ThinkyouCollector        # noqa: E402

OUT = ROOT / "frontend" / "public" / "data" / "contests.json"
KST = timezone(timedelta(hours=9))

# 같은 공모전이 여러 곳에 있을 때 대표로 쓸 사이트 순서 (정보가 자세한 순)
PRIORITY = ["씽굿", "콘테스트코리아", "씽유", "올콘", "링커리어", "위비티", "캠퍼스픽", "데브이벤트"]
# 수집이 잠깐 실패해도 이 기간 안에 본 공모전은 남겨 둠
KEEP_UNSEEN_DAYS = 7
DESC_LIMIT = 400


def collectors():
    return [WevityCollector(), LinkareerCollector(), CampuspickCollector(), AllconCollector(),
            DevEventCollector(), ContestkoreaCollector(), ThinkgoodCollector(), ThinkyouCollector()]


async def run_all():
    cs = collectors()

    async def one(c):
        try:
            return c.source_name, await c.collect(), None
        except Exception as e:  # 한 사이트가 실패해도 나머지는 계속
            return c.source_name, [], str(e)
        finally:
            await c.close()

    return await asyncio.gather(*[one(c) for c in cs])


# ───────────────────────── 중복 판정 ─────────────────────────

STOP = ["공모전", "공모", "모집", "대회", "개최", "안내", "참가자", "참가팀", "공고", "접수"]


def norm_key(title: str, keep_brackets: bool = False) -> str:
    t = title.lower()
    if keep_brackets:
        t = re.sub(r"[\[【][^\]】]*[\]】]", " ", t)   # [말머리]만 빼고 (괄호 속 제목)은 살림
        for w in STOP:
            t = t.replace(w, " ")
        return re.sub(r"[^0-9a-z가-힣]", "", t)
    t = re.sub(r"[\[【].*?[\]】]|\(.*?\)", " ", t)   # [말머리]·(부가설명)은 빼고, 「제목」 같은 건 글자만 남김
    t = re.sub(r"(20\d\d)\s*년", r"\1", t)
    t = re.sub(r"제\s*(\d+)\s*회", r"\1회", t)
    for w in STOP:
        t = t.replace(w, " ")
    return re.sub(r"[^0-9a-z가-힣]", "", t)


def bigrams(s: str) -> set:
    return {s[i:i + 2] for i in range(len(s) - 1)} if len(s) > 1 else {s}


def jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a and b else 0.0


def day_gap(a, b):
    if not a or not b:
        return None
    return abs((datetime.fromisoformat(a) - datetime.fromisoformat(b)).days)


def group_duplicates(items):
    n = len(items)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    keys = [norm_key(it["title"]) for it in items]
    fulls = [norm_key(it["title"], keep_brackets=True) for it in items]
    grams = [bigrams(k) for k in keys]
    fgrams = [bigrams(k) for k in fulls]

    # 1) 정규화한 제목이 같으면 같은 공모전 (마감일이 크게 다르면 회차가 다른 것으로 봄)
    by_key = defaultdict(list)
    for i, k in enumerate(keys):
        if len(k) >= 4:
            by_key[k].append(i)
    for idxs in by_key.values():
        for j in idxs[1:]:
            g = day_gap(items[idxs[0]]["end_date"], items[j]["end_date"])
            if g is None or g <= 7:
                union(idxs[0], j)

    # 2) 제목이 거의 같고 마감일이 가까우면 같은 공모전
    for i in range(n):
        for j in range(i + 1, n):
            if items[i]["source"] == items[j]["source"]:
                continue
            g = day_gap(items[i]["end_date"], items[j]["end_date"])
            if g is not None and g > 3:
                continue
            # 괄호를 뺀 제목 / 살린 제목 두 가지로 비교해 더 비슷한 쪽을 씀
            for ka, kb, ga, gb in ((keys[i], keys[j], grams[i], grams[j]), (fulls[i], fulls[j], fgrams[i], fgrams[j])):
                if len(ka) < 6 or len(kb) < 6:
                    continue
                sim = jaccard(ga, gb)
                contained = ka in kb or kb in ka
                if sim >= 0.72 or (sim >= 0.55 and contained) or (
                        contained and g is not None and g <= 1 and min(len(ka), len(kb)) >= 8):
                    union(i, j)
                    break

    groups = defaultdict(list)
    for i in range(n):
        groups[find(i)].append(items[i])
    return list(groups.values())


def rank(src):
    return PRIORITY.index(src) if src in PRIORITY else len(PRIORITY)


def merge(group):
    group = sorted(group, key=lambda x: rank(x["source"]))
    main = dict(group[0])
    for field in ["organizer", "target_type", "description", "prize", "start_date",
                  "homepage_url", "thumbnail_url"]:
        if not main.get(field):
            main[field] = next((g[field] for g in group if g.get(field)), None)
    # 마감일: 여러 곳이 말하는 날짜 중 가장 많이 나온 것, 같으면 대표 사이트 것
    ends = Counter(g["end_date"] for g in group if g.get("end_date"))
    if ends:
        top = max(ends.values())
        main["end_date"] = next(g["end_date"] for g in group if ends.get(g["end_date"]) == top)
    # 마감 시각: 고른 마감일과 날짜가 같은 곳 중 시각을 알려 준 첫 사이트 것
    main["end_time"] = next((g.get("end_time") for g in group
                             if g.get("end_time") and g.get("end_date") == main.get("end_date")), None)
    # 요강 위험 표시: 어느 사이트에서든 찾은 것은 모두 모음
    main["flags"] = sorted({f for g in group for f in (g.get("flags") or [])})
    kinds = Counter(g["kind"] for g in group)
    main["kind"] = "공모전" if kinds.get("공모전") else main["kind"]
    if main.get("category") == "기타":
        main["category"] = next((g["category"] for g in group if g["category"] != "기타"), "기타")
    views = [g["views"] for g in group if isinstance(g.get("views"), int)]
    main["views"] = max(views) if views else None
    seen, sources = set(), []
    for g in group:
        if g["source_url"] not in seen:
            seen.add(g["source_url"])
            sources.append({"name": g["source"], "url": g["source_url"]})
    main["sources"] = sources
    if main.get("description") and len(main["description"]) > DESC_LIMIT:
        main["description"] = main["description"][:DESC_LIMIT].rstrip() + "…"
    return main


# ───────────────────────── 포스터 크기 줄이기 ─────────────────────────
# 링커리어 원본 포스터는 한 장에 600KB가 넘기도 함. 이미지 서버가 ?d=가로x세로 로
# 줄인 그림을 주므로, 카드(3:4, 화면에서 최대 약 360x480)를 채우는 크기로 요청함.
# 이 서버는 비율을 지키지 않고 늘이기 때문에 원본 비율을 파일 앞부분에서 읽어 맞춤.
POSTER_BOX = (360, 480)
LINKAREER_ID = re.compile(r"^https://(?:api\.linkareer\.com/attachments|media-cdn\.linkareer\.com/activity_manager/thumbnail)/(\d+)")


def image_size(b: bytes):
    """PNG·JPEG·GIF·WebP 파일 앞부분에서 (가로, 세로)를 읽음. 모르면 None."""
    import struct
    if b[:8] == b"\x89PNG\r\n\x1a\n" and len(b) >= 24:
        return struct.unpack(">II", b[16:24])
    if b[:6] in (b"GIF87a", b"GIF89a") and len(b) >= 10:
        return struct.unpack("<HH", b[6:10])
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP" and len(b) >= 30:
        tag = b[12:16]
        if tag == b"VP8X":
            return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
        if tag == b"VP8 ":
            w, h = struct.unpack("<HH", b[26:30])
            return w & 0x3FFF, h & 0x3FFF
        if tag == b"VP8L":
            bits = int.from_bytes(b[21:25], "little")
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if b[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(b):
            if b[i] != 0xFF:
                i += 1
                continue
            marker = b[i + 1]
            if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
                i += 2
                continue
            seg = struct.unpack(">H", b[i + 2:i + 4])[0]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack(">HH", b[i + 5:i + 9])
                return w, h
            i += 2 + seg
    return None


def poster_dims(w: int, h: int):
    """카드 칸(POSTER_BOX)을 빈틈없이 채우는 가장 작은 크기. 원본이 더 작으면 원본 크기."""
    bw, bh = POSTER_BOX
    scale = min(1, max(bw / w, bh / h))
    return max(1, round(w * scale)), max(1, round(h * scale))


async def shrink_posters(items, prev_items):
    import httpx

    # 지난번에 이미 줄인 주소는 다시 받지 않음 (링커리어 이미지 번호 → 줄인 주소)
    known = {}
    for it in prev_items:
        u = it.get("thumbnail_url") or ""
        m = LINKAREER_ID.match(u)
        if m and "?d=" in u:
            known[m.group(1)] = u

    todo = {}
    for it in items:
        m = LINKAREER_ID.match(it.get("thumbnail_url") or "")
        if not m or "?d=" in it["thumbnail_url"]:
            continue
        if m.group(1) in known:
            it["thumbnail_url"] = known[m.group(1)]
        else:
            todo.setdefault(m.group(1), []).append(it)
    if not todo:
        return 0

    sem = asyncio.Semaphore(4)
    async with httpx.AsyncClient(timeout=15, follow_redirects=True,
                                 headers={"User-Agent": "Mozilla/5.0 (compatible; ContestMate)"}) as client:
        async def one(pid):
            base = f"https://media-cdn.linkareer.com/activity_manager/thumbnail/{pid}"
            async with sem:
                try:
                    # 크기 정보는 파일 맨 앞에 있으므로 앞부분만 받음
                    r = await client.get(base, headers={"Range": "bytes=0-65535"})
                    if r.status_code not in (200, 206):
                        return pid, None
                    size = image_size(r.content[:65536])
                except Exception:
                    return pid, None
                await asyncio.sleep(0.2)
            if not size or not all(size):
                return pid, None
            d = poster_dims(*size)
            return pid, f"{base}?d={d[0]}x{d[1]}"

        done = 0
        for pid, url in await asyncio.gather(*[one(p) for p in todo]):
            if url:
                done += 1
                for it in todo[pid]:
                    it["thumbnail_url"] = url
    return done


def new_id(url: str) -> str:
    return "c" + hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]


def load_previous():
    if OUT.exists():
        try:
            return json.loads(OUT.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"items": []}


def build(results):
    now = datetime.now(KST)
    today_s = now.strftime("%Y-%m-%d")
    raw, report = [], {}
    for name, items, err in results:
        ok = [it for it in items if it.get("title") and it.get("source_url")
              and it.get("end_date") and it["end_date"] >= today_s]
        raw.extend(ok)
        report[name] = {"count": len(ok), "error": err}

    merged = [merge(g) for g in group_duplicates(raw)]

    prev = load_previous()
    prev_exists = bool(prev.get("items"))
    url_to_id, prev_by_id = {}, {}
    for it in prev.get("items", []):
        prev_by_id[it["id"]] = it
        for s in it.get("sources") or [{"url": it.get("source_url")}]:
            if s.get("url"):
                url_to_id[s["url"]] = it["id"]

    used = set()
    for it in merged:
        cid = next((url_to_id[s["url"]] for s in it["sources"] if s["url"] in url_to_id
                    and url_to_id[s["url"]] not in used), None)
        if not cid:
            # 처음 보는 공모전: 대표 주소로 ID를 만들되, 이미 쓰인 ID면 다른 주소로 다시 만듦
            for s in it["sources"]:
                cand = new_id(s["url"])
                if cand not in used and cand not in prev_by_id:
                    cid = cand
                    break
            n = 1
            while not cid:
                cand = new_id(f'{it["sources"][0]["url"]}#{n}')
                cid = cand if cand not in used and cand not in prev_by_id else None
                n += 1
        it["id"] = cid
        used.add(cid)
        old = prev_by_id.get(it["id"])
        # 처음 만드는 파일이면 '언제 올라왔는지' 모르니 접수 시작일로 대신함 (없으면 비워 둠)
        it["first_seen"] = (old or {}).get("first_seen") or (today_s if prev_exists else it.get("start_date"))
        it["last_seen"] = today_s

    # 이번에 못 가져왔지만 아직 마감 전이고 최근에 본 공모전은 유지
    cutoff = (now - timedelta(days=KEEP_UNSEEN_DAYS)).strftime("%Y-%m-%d")
    current_urls = {s["url"] for it in merged for s in it["sources"]}
    for pid, old in prev_by_id.items():
        if pid in used:
            continue
        # 이번에 다른 항목으로 합쳐졌다면(주소가 이미 있음) 다시 넣지 않음
        if any(s.get("url") in current_urls for s in old.get("sources") or []):
            continue
        if old.get("end_date") and old["end_date"] >= today_s and old.get("last_seen", "") >= cutoff:
            merged.append(old)
            used.add(pid)

    merged.sort(key=lambda x: (x["end_date"] or "9999", x["title"]))
    shrunk = asyncio.run(shrink_posters(merged, prev.get("items", [])))
    print(f"포스터 크기 줄임: 새로 {shrunk}장")
    for it in merged:
        # 대표 출처는 sources[0]과 같으므로 파일에는 sources만 남김 (화면에서 다시 채움)
        it.pop("source", None)
        it.pop("source_url", None)
    source_counts = Counter(s["name"] for it in merged for s in it["sources"])
    return {
        "generated_at": now.isoformat(timespec="minutes"),
        "total": len(merged),
        "raw_total": len(raw),
        "sources": {name: {"count": source_counts.get(name, 0), "collected": r["count"], "error": r["error"]}
                    for name, r in report.items()},
        "items": merged,
    }


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    results = asyncio.run(run_all())
    data = build(results)
    # 전부 실패했으면 기존 파일을 덮어쓰지 않음
    if data["raw_total"] == 0:
        print("수집 결과가 0건이라 저장하지 않았습니다.")
        sys.exit(1)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"저장: {OUT}  (원본 {data['raw_total']}건 → 중복 정리 후 {data['total']}건)")
    for name, s in data["sources"].items():
        print(f"  {name}: 수집 {s['collected']}건" + (f"  오류: {s['error']}" if s["error"] else ""))


if __name__ == "__main__":
    main()
