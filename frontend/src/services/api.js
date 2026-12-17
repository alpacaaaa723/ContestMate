// ContestMate 데이터 계층
// - 공모전 목록: /data/contests.json (매일 수집 스크립트가 만드는 정적 파일)
// - 내 기록(북마크·접수 완료·메모·숨김·설정): 브라우저 localStorage
//   * 키 이름은 예전 버전과 같아서 기존 기록이 그대로 이어진다.
//   * 북마크/접수한 공모전은 '스냅샷'을 따로 저장해, 공모전이 목록에서 빠져도 기록이 남는다.

const KEYS = {
  bookmarks: 'contestmate_bookmarks',
  applications: 'contestmate_applications',
  preferences: 'contestmate_preferences',
  snapshots: 'contestmate_snapshots',
  hidden: 'contestmate_hidden',
  checklists: 'contestmate_checklists',
  reminders: 'contestmate_reminders',
  migrated: 'contestmate_migrated_v2',
  backupV1: 'contestmate_backup_v1',
};

export const CATEGORIES = [
  'IT / 개발', 'AI / 인공지능', '기획 / 아이디어', '디자인', '마케팅',
  '영상 / 콘텐츠', '창업', '과학 / 기술', '기타',
];
export const KINDS = ['공모전', '대외활동'];
export const SOURCES = ['씽굿', '콘테스트코리아', '씽유', '올콘', '링커리어', '위비티', '캠퍼스픽', '데브이벤트'];

const DEFAULT_PREFS = {
  categories: ['IT / 개발', 'AI / 인공지능', '기획 / 아이디어'],
  keywords: ['해커톤', 'AI', '대학생', '아이디어'],
  keyword_match_type: 'OR',
  target_types: ['대학생', '제한 없음'],
  exclude_keywords: [],
  nickname: '', // 홈 화면 인사말에 쓸 이름 (비우면 이름 없이)
};

// ───────────── localStorage 도우미 ─────────────
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('[ContestMate] 저장 실패', key, e);
  }
};

const getBookmarkIds = () => {
  const v = read(KEYS.bookmarks, []);
  return Array.isArray(v) ? Array.from(new Set(v.map(String))) : [];
};
const setBookmarkIds = (ids) => write(KEYS.bookmarks, Array.from(new Set(ids.map(String))));
const getApps = () => {
  const v = read(KEYS.applications, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
};
const setApps = (m) => write(KEYS.applications, m || {});
const getSnapshots = () => read(KEYS.snapshots, {}) || {};
const setSnapshots = (m) => write(KEYS.snapshots, m || {});
const getHidden = () => {
  const v = read(KEYS.hidden, []);
  return Array.isArray(v) ? v.map(String) : [];
};
const setHidden = (ids) => write(KEYS.hidden, Array.from(new Set(ids.map(String))));

const SNAPSHOT_FIELDS = ['id', 'title', 'organizer', 'category', 'kind', 'target_type', 'prize',
  'start_date', 'end_date', 'source', 'source_url', 'sources', 'homepage_url', 'thumbnail_url', 'end_time', 'flags', 'date_unverified'];
const toSnapshot = (c) => Object.fromEntries(SNAPSHOT_FIELDS.filter((k) => c[k] != null).map((k) => [k, c[k]]));

// ───────────── 날짜 ─────────────
const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const calcDday = (endDate) => {
  if (!endDate) return null;
  const a = Date.parse(`${todayStr()}T00:00:00Z`);
  const b = Date.parse(`${String(endDate).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
};

// ───────────── 데이터 불러오기 + 옛 기록 옮기기 ─────────────
let dataPromise = null;
let dataCache = null;

async function migrateLegacy() {
  if (localStorage.getItem(KEYS.migrated)) return;
  const bms = getBookmarkIds();
  const apps = getApps();
  const legacyIds = [...bms, ...Object.keys(apps)].filter((id) => /^contest_\d+$/.test(id));
  if (legacyIds.length === 0) {
    localStorage.setItem(KEYS.migrated, new Date().toISOString());
    return;
  }
  // 옮기기 전에 원래 기록을 그대로 백업
  if (!localStorage.getItem(KEYS.backupV1)) {
    write(KEYS.backupV1, { bookmarks: bms, applications: apps, saved_at: new Date().toISOString() });
  }
  let map;
  try {
    map = await fetch('/data/legacy-map.json', { cache: 'no-cache' }).then((r) => r.json());
  } catch (e) {
    console.warn('[ContestMate] 옛 기록 지도를 못 불러와 다음에 다시 시도합니다', e);
    return;
  }
  const snaps = getSnapshots();
  const conv = (id) => {
    const m = map[id];
    if (!m) return id;
    if (m.snapshot) snaps[m.id] = { ...m.snapshot, id: m.id };
    return m.id;
  };
  setBookmarkIds(bms.map(conv));
  const newApps = {};
  Object.entries(apps).forEach(([id, rec]) => {
    const nid = conv(id);
    newApps[nid] = { ...rec, contest_id: nid };
  });
  setApps(newApps);
  setSnapshots(snaps);
  localStorage.setItem(KEYS.migrated, new Date().toISOString());
}

export function loadData(force = false) {
  if (dataPromise && !force) return dataPromise;
  dataPromise = (async () => {
    const res = await fetch('/data/contests.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`공모전 데이터를 불러오지 못했습니다 (${res.status})`);
    const data = await res.json();
    await migrateLegacy();
    const byId = new Map(data.items.map((c) => [String(c.id), c]));
    // 내 기록에 있는 공모전은 최신 정보로 스냅샷 갱신
    const snaps = getSnapshots();
    let changed = false;
    [...getBookmarkIds(), ...Object.keys(getApps())].forEach((id) => {
      const c = byId.get(id);
      if (c) {
        snaps[id] = toSnapshot(c);
        changed = true;
      }
    });
    if (changed) setSnapshots(snaps);
    dataCache = { ...data, byId };
    return dataCache;
  })().catch((e) => {
    dataPromise = null;
    throw e;
  });
  return dataPromise;
}

const isNew = (c) => {
  if (!c.first_seen) return false;
  const d = calcDday(c.first_seen);
  return d !== null && d >= -3;
};

const enrich = (c, state) => {
  const id = String(c.id);
  const app = state.apps[id];
  // 데이터 파일에는 출처가 sources 목록에만 있음: 대표 출처(source·source_url)는 첫 번째 것으로 채움
  const sources = c.sources?.length ? c.sources : [{ name: c.source, url: c.source_url }];
  return {
    ...c,
    id,
    sources,
    source: sources[0]?.name,
    source_url: sources[0]?.url,
    dday: calcDday(c.end_date),
    is_new: isNew(c),
    is_bookmarked: state.bookmarks.includes(id),
    is_applied: Boolean(app),
    is_hidden: state.hidden.includes(id),
    applied_at: app?.applied_at || null,
    application_memo: app?.memo || '',
    announce_date: app?.announce_date || null,
    result: app?.result || 'pending', // pending | won | lost
    announce_dday: app?.announce_date ? calcDday(app.announce_date) : null,
  };
};
const userState = () => ({ bookmarks: getBookmarkIds(), apps: getApps(), hidden: getHidden() });

// 내 기록에 있는 공모전: 최신 데이터 → 없으면 스냅샷
const resolveMine = (data, ids, state) => {
  const snaps = getSnapshots();
  let snapsChanged = false;
  const out = ids
    .map((id) => {
      const live = data.byId.get(id);
      if (live) {
        // 예전 사본에는 포스터가 없었음: 목록에 있는 동안 채워 둬야 마감 뒤에도 포스터가 남음
        if (snaps[id] && live.thumbnail_url && snaps[id].thumbnail_url !== live.thumbnail_url) {
          snaps[id] = toSnapshot(live);
          snapsChanged = true;
        }
        return enrich(live, state);
      }
      const snap = snaps[id];
      return snap ? { ...enrich({ ...snap, id }, state), is_archived: true } : null;
    })
    .filter(Boolean);
  if (snapsChanged) setSnapshots(snaps);
  return out;
};

// ───────────── 맞춤 점수 ─────────────
const scoreContest = (c, prefs) => {
  const reasons = [];
  let score = 0;
  const text = `${c.title} ${c.organizer || ''} ${c.description || ''}`.toLowerCase();
  if ((prefs.exclude_keywords || []).some((k) => k && text.includes(k.toLowerCase()))) return { score: -1, reasons };
  if (prefs.categories?.includes(c.category)) {
    score += 3;
    reasons.push(c.category);
  }
  const kws = (prefs.keywords || []).filter(Boolean);
  const hit = kws.filter((k) => text.includes(k.toLowerCase()));
  if (prefs.keyword_match_type === 'AND' && kws.length && hit.length !== kws.length) {
    score -= 2;
  } else {
    score += hit.length * 2;
    hit.forEach((k) => reasons.push(`#${k}`));
  }
  const target = c.target_type || '';
  if (target && (prefs.target_types || []).some((t) => t !== '제한 없음' && target.includes(t))) {
    score += 1;
    reasons.push('참가 대상 일치');
  }
  if ((c.sources?.length || 1) >= 3) score += 0.5; // 여러 사이트에 올라온 큰 공모전
  return { score, reasons };
};

// ───────────── 공모전 API ─────────────
export const contestApi = {
  getMeta: async () => {
    const d = await loadData();
    return { generated_at: d.generated_at, total: d.total, sources: d.sources };
  },

  /**
   * params: category, kind, source, search, sort_by(deadline|latest|popular|interest),
   *         exclude_mine(북마크·접수한 것 빼기), only_new, show_hidden, include_expired,
   *         deadline_within, page, page_size
   */
  getContests: async (params = {}) => {
    const data = await loadData();
    const state = userState();
    const prefs = getPrefs();
    let items = data.items.map((c) => enrich(c, state));

    if (!params.include_expired) items = items.filter((c) => c.dday === null || c.dday >= 0);
    if (!params.show_hidden) items = items.filter((c) => !c.is_hidden);
    if (params.exclude_mine) items = items.filter((c) => !c.is_bookmarked && !c.is_applied);
    if (params.only_new) items = items.filter((c) => c.is_new);
    if (params.category && params.category !== '전체') items = items.filter((c) => c.category === params.category);
    if (params.kind && params.kind !== '전체') items = items.filter((c) => c.kind === params.kind);
    if (params.source && params.source !== '전체') {
      items = items
        .filter((c) => c.sources.some((s) => s.name === params.source))
        .map((c) => ({ ...c, sources: [...c.sources].sort((a, b) => (b.name === params.source) - (a.name === params.source)) }));
    }
    if (params.deadline_within !== undefined) {
      const lim = Number(params.deadline_within);
      items = items.filter((c) => c.dday !== null && c.dday >= 0 && c.dday <= lim);
    }
    const kw = (params.search || '').toLowerCase().trim();
    if (kw) {
      const terms = kw.split(/\s+/);
      items = items.filter((c) => {
        const hay = `${c.title} ${c.organizer || ''} ${c.description || ''} ${c.target_type || ''}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
    }

    const sortBy = params.sort_by || 'deadline';
    const ddayKey = (c) => (c.dday === null ? 99999 : c.dday);
    if (sortBy === 'deadline') items.sort((a, b) => ddayKey(a) - ddayKey(b));
    else if (sortBy === 'latest') items.sort((a, b) => (b.first_seen || '').localeCompare(a.first_seen || '') || ddayKey(a) - ddayKey(b));
    else if (sortBy === 'popular') items.sort((a, b) => (b.sources.length - a.sources.length) || ((b.views || 0) - (a.views || 0)));
    else if (sortBy === 'interest') {
      items = items.map((c) => {
        const { score, reasons } = scoreContest(c, prefs);
        return { ...c, _score: score, matched_reasons: reasons };
      });
      items.sort((a, b) => b._score - a._score || ddayKey(a) - ddayKey(b));
    }

    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.max(1, Number(params.page_size) || 12);
    return {
      total: items.length,
      items: items.slice((page - 1) * pageSize, page * pageSize),
      page,
      page_size: pageSize,
    };
  },

  getRecommended: async (limit = 6) => {
    const data = await loadData();
    const state = userState();
    const prefs = getPrefs();
    return data.items
      .map((c) => enrich(c, state))
      .filter((c) => (c.dday === null || c.dday >= 0) && !c.is_hidden && !c.is_bookmarked && !c.is_applied)
      .map((c) => {
        const { score, reasons } = scoreContest(c, prefs);
        return { ...c, _score: score, matched_reasons: reasons };
      })
      .filter((c) => c._score > 0)
      .sort((a, b) => b._score - a._score || (a.dday ?? 9999) - (b.dday ?? 9999))
      .slice(0, limit);
  },

  getContestDetail: async (id) => {
    const data = await loadData();
    const state = userState();
    const sid = String(id);
    const live = data.byId.get(sid);
    if (live) return enrich(live, state);
    const snap = getSnapshots()[sid];
    return snap ? { ...enrich({ ...snap, id: sid }, state), is_archived: true } : null;
  },
};

// ───────────── 캘린더 ─────────────
// 캘린더 이벤트 색: 파스텔 배경 + 진한 글자 [배경, 글자] — 테마 색 변수라 다크 테마에서도 맞게 바뀐다
const tc = (name) => `rgb(var(--${name}))`;
const ddayColor = (d) => (d <= 3 ? [tc('rose-100'), tc('rose-700')] : d <= 7 ? [tc('amber-100'), tc('amber-700')] : [tc('zinc-100'), tc('zinc-700')]);
const APPLIED_COLOR = [tc('emerald-100'), tc('emerald-700')];
const EXPIRED_COLOR = [tc('zinc-50'), tc('zinc-400')];
const ANNOUNCE_COLOR = [tc('accent-100'), tc('accent-700')];

export const calendarApi = {
  getEvents: async (params = {}) => {
    const data = await loadData();
    const state = userState();
    let items;
    if (params.bookmark_only) {
      items = resolveMine(data, state.bookmarks, state);
    } else {
      items = data.items.map((c) => enrich(c, state)).filter((c) => !c.is_hidden);
      // 마감된 북마크·접수 공모전도 달력에는 보이게
      const extra = resolveMine(data, [...state.bookmarks, ...Object.keys(state.apps)], state).filter((c) => c.is_archived);
      items = [...items, ...extra];
    }
    if (params.deadline_within !== undefined) {
      const lim = Number(params.deadline_within);
      items = items.filter((c) => c.dday !== null && c.dday >= 0 && c.dday <= lim);
    }
    if (params.category && params.category !== '전체 분야' && params.category !== '전체') {
      items = items.filter((c) => c.category === params.category);
    }
    // 접수한 공모전의 발표일도 달력에 (분야 필터만 적용, '마감 임박' 보기에서는 뺌)
    const announces = params.deadline_within !== undefined ? [] : resolveMine(data, Object.keys(state.apps), state)
      .filter((c) => c.announce_date)
      .filter((c) => !params.category || params.category === '전체 분야' || params.category === '전체' || c.category === params.category)
      .map((c) => {
        const [color, text] = c.result === 'won' ? APPLIED_COLOR : c.result === 'lost' ? EXPIRED_COLOR : ANNOUNCE_COLOR;
        return {
          id: `${c.id}__announce`,
          title: `발표 · ${c.title}`,
          start: c.announce_date,
          allDay: true,
          backgroundColor: color,
          borderColor: color,
          textColor: text,
          extendedProps: { contest_id: c.id, organizer: c.organizer, category: c.category, dday: c.announce_dday, is_announce: true },
        };
      });
    return items
      .filter((c) => c.end_date)
      .map((c) => {
        const [color, text] = c.is_applied ? APPLIED_COLOR : c.dday < 0 ? EXPIRED_COLOR : ddayColor(c.dday);
        return {
          id: c.id,
          title: `${c.is_applied ? '✓ ' : c.is_bookmarked ? '★ ' : ''}${c.title}`,
          start: c.end_date,
          allDay: true,
          backgroundColor: color,
          borderColor: color,
          textColor: text,
          extendedProps: {
            contest_id: c.id,
            organizer: c.organizer,
            category: c.category,
            dday: c.dday,
            is_bookmarked: c.is_bookmarked,
            is_applied: c.is_applied,
            source: c.source,
            source_url: c.source_url,
          },
        };
      })
      .concat(announces);
  },
};

// ───────────── 북마크 ─────────────
const rememberSnapshot = async (id) => {
  const data = await loadData();
  const c = data.byId.get(String(id));
  if (!c) return;
  const snaps = getSnapshots();
  snaps[String(id)] = toSnapshot(c);
  setSnapshots(snaps);
};

export const bookmarkApi = {
  getBookmarks: async () => {
    const data = await loadData();
    const state = userState();
    return resolveMine(data, state.bookmarks, state);
  },
  addBookmark: async (contestId) => {
    const id = String(contestId);
    setBookmarkIds([...getBookmarkIds(), id]);
    await rememberSnapshot(id);
    return { status: 'success', is_bookmarked: true };
  },
  removeBookmark: async (contestId) => {
    const id = String(contestId);
    setBookmarkIds(getBookmarkIds().filter((x) => x !== id));
    return { status: 'success', is_bookmarked: false };
  },
};

// ───────────── 접수 완료 ─────────────
export const applicationApi = {
  getApplications: async () => {
    const data = await loadData();
    const state = userState();
    return resolveMine(data, Object.keys(state.apps), state).sort(
      (a, b) => new Date(b.applied_at || 0) - new Date(a.applied_at || 0),
    );
  },
  addApplication: async (contestId, memo = '') => {
    const id = String(contestId);
    const apps = getApps();
    const prev = apps[id];
    apps[id] = {
      contest_id: id,
      status: 'applied',
      applied_at: prev?.applied_at || new Date().toISOString(),
      memo: memo || prev?.memo || '',
    };
    setApps(apps);
    await rememberSnapshot(id);
    return { status: 'success', is_applied: true, applied_at: apps[id].applied_at, memo: apps[id].memo };
  },
  updateMemo: async (contestId, memo) => {
    const id = String(contestId);
    const apps = getApps();
    apps[id] = {
      ...apps[id],
      contest_id: id,
      status: 'applied',
      applied_at: apps[id]?.applied_at || new Date().toISOString(),
      memo: memo || '',
    };
    setApps(apps);
    return { status: 'success', memo: memo || '' };
  },
  // 발표일·결과 기록 (patch: { announce_date?: 'YYYY-MM-DD' | null, result?: 'pending'|'won'|'lost' })
  updateResult: async (contestId, patch) => {
    const id = String(contestId);
    const apps = getApps();
    if (!apps[id]) return null;
    apps[id] = { ...apps[id], ...patch };
    setApps(apps);
    return apps[id];
  },
  removeApplication: async (contestId) => {
    const apps = getApps();
    delete apps[String(contestId)];
    setApps(apps);
    return { status: 'success', is_applied: false };
  },
};

// ───────────── 관심 없음(숨기기) ─────────────
export const hiddenApi = {
  hide: async (id) => setHidden([...getHidden(), String(id)]),
  unhide: async (id) => setHidden(getHidden().filter((x) => x !== String(id))),
  count: () => getHidden().length,
  clear: async () => setHidden([]),
};

// ───────────── 설정 ─────────────
function getPrefs() {
  const saved = read(KEYS.preferences, null);
  return { ...DEFAULT_PREFS, ...(saved || {}) };
}
export const preferenceApi = {
  getPreferences: async () => getPrefs(),
  updatePreferences: async (data) => {
    const next = { ...getPrefs(), ...data };
    write(KEYS.preferences, next);
    return next;
  },
};

// ───────────── 내 기록 백업 / 복원 ─────────────
export const backupApi = {
  exportData: () => ({
    app: 'ContestMate',
    version: 2,
    exported_at: new Date().toISOString(),
    bookmarks: getBookmarkIds(),
    applications: getApps(),
    snapshots: getSnapshots(),
    hidden: getHidden(),
    preferences: getPrefs(),
    checklists: read(KEYS.checklists, {}),
  }),
  // 기존 기록은 지우지 않고 합친다
  importData: (obj) => {
    if (!obj || obj.app !== 'ContestMate') throw new Error('ContestMate 백업 파일이 아닙니다.');
    setBookmarkIds([...getBookmarkIds(), ...(obj.bookmarks || [])]);
    setApps({ ...(obj.applications || {}), ...getApps() });
    setSnapshots({ ...(obj.snapshots || {}), ...getSnapshots() });
    setHidden([...getHidden(), ...(obj.hidden || [])]);
    if (obj.checklists) write(KEYS.checklists, { ...obj.checklists, ...read(KEYS.checklists, {}) });
    if (obj.preferences) write(KEYS.preferences, { ...getPrefs(), ...obj.preferences });
    return {
      bookmarks: (obj.bookmarks || []).length,
      applications: Object.keys(obj.applications || {}).length,
    };
  },
};

// ───────────── 제출 체크리스트 (북마크한 공모전만) ─────────────
// { [공모전 id]: [{ id, text, done }] } — 처음 열 때는 기본 항목을 보여 주고, 바꾸면 저장
export const DEFAULT_CHECKLIST = ['요강·참가 자격 확인', '작품(기획서) 완성', '제출 파일 형식·용량 확인', '신청서·동의서 작성', '제출 완료 화면 저장'];
const newItemId = () => Math.random().toString(36).slice(2, 9);
export const checklistApi = {
  get: (contestId) => {
    const saved = read(KEYS.checklists, {})[String(contestId)];
    if (Array.isArray(saved)) return saved;
    return DEFAULT_CHECKLIST.map((text) => ({ id: newItemId(), text, done: false }));
  },
  set: (contestId, items) => {
    const all = read(KEYS.checklists, {});
    all[String(contestId)] = items;
    write(KEYS.checklists, all);
    return items;
  },
  progress: (contestId) => {
    const saved = read(KEYS.checklists, {})[String(contestId)];
    if (!Array.isArray(saved) || saved.length === 0) return null;
    return { done: saved.filter((x) => x.done).length, total: saved.length };
  },
  newItem: (text) => ({ id: newItemId(), text, done: false }),
};

// ───────────── 마감 알림 ─────────────
// 서버가 없으므로 두 가지 방법:
//  1) 앱을 열 때(그리고 설치한 앱은 기기가 허락하면 하루 한 번 백그라운드에서) 북마크한 공모전 D-3·D-1·D-day 알림
//  2) 북마크 마감일을 캘린더 파일(.ics)로 내보내 휴대폰 캘린더 알림 쓰기 — 가장 확실함
const DEFAULT_REMINDERS = { enabled: false, days: [3, 1, 0], notified: {} };
const getReminders = () => ({ ...DEFAULT_REMINDERS, ...(read(KEYS.reminders, {}) || {}) });
const REMINDER_CACHE = 'contestmate-reminders';

const dueReminders = (items, settings) => items
  .filter((c) => !c.is_applied && c.dday !== null && settings.days.includes(c.dday))
  .filter((c) => !settings.notified[`${c.id}:${c.end_date}:${c.dday}`]);

const reminderText = (c) => {
  const when = c.dday === 0 ? '오늘 마감' : `마감 ${c.dday}일 전`;
  return { title: `${when} · ${c.title}`, body: `${c.end_date.replace(/-/g, '.')}${c.end_time ? ` ${c.end_time}` : ''} 마감${c.organizer ? ` · ${c.organizer}` : ''}` };
};

export const reminderApi = {
  supported: () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator,
  permission: () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  getSettings: () => {
    const { enabled, days } = getReminders();
    return { enabled, days };
  },
  setSettings: async (patch) => {
    const next = { ...getReminders(), ...patch };
    write(KEYS.reminders, next);
    await reminderApi.syncToWorker();
    return next;
  },
  // 브라우저 알림 권한 요청 (버튼을 눌렀을 때만 호출)
  requestPermission: async () => {
    if (!reminderApi.supported()) return 'unsupported';
    const p = await Notification.requestPermission();
    if (p === 'granted') {
      try {
        const reg = await navigator.serviceWorker.ready;
        // 설치한 앱(Chrome·Edge)에서만 되는 하루 한 번 백그라운드 확인. 안 되면 조용히 넘어감
        if ('periodicSync' in reg) await reg.periodicSync.register('deadline-check', { minInterval: 12 * 60 * 60 * 1000 });
      } catch {}
    }
    return p;
  },
  // 앱을 열 때 호출: 오늘 알려야 할 마감을 알림으로 띄움
  checkNow: async () => {
    const settings = getReminders();
    await reminderApi.syncToWorker();
    if (!settings.enabled || reminderApi.permission() !== 'granted') return [];
    const data = await loadData();
    const state = userState();
    // 서비스 워커가 백그라운드에서 이미 보낸 알림은 다시 보내지 않음
    const cache = await caches.open(REMINDER_CACHE);
    const sentRes = await cache.match('/__reminders-sent.json');
    const swSent = sentRes ? await sentRes.json() : {};
    Object.assign(settings.notified, swSent);
    const due = dueReminders(resolveMine(data, state.bookmarks, state), settings);
    if (!due.length) return [];
    const reg = await navigator.serviceWorker.ready;
    for (const c of due) {
      const { title, body } = reminderText(c);
      await reg.showNotification(title, { body, tag: `deadline-${c.id}`, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: '/bookmarks' } });
      settings.notified[`${c.id}:${c.end_date}:${c.dday}`] = new Date().toISOString().slice(0, 10);
    }
    // 오래된 알림 기록 정리 (30일)
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    Object.keys(settings.notified).forEach((k) => { if (settings.notified[k] < cutoff) delete settings.notified[k]; });
    write(KEYS.reminders, settings);
    await cache.put('/__reminders-sent.json', new Response(JSON.stringify(settings.notified)));
    return due;
  },
  // 서비스 워커가 백그라운드에서 읽을 수 있게 북마크 마감 목록을 캐시에 둠
  syncToWorker: async () => {
    try {
      if (!('caches' in window)) return;
      const settings = getReminders();
      const data = await loadData();
      const state = userState();
      const list = settings.enabled
        ? resolveMine(data, state.bookmarks, state)
          .filter((c) => !c.is_applied && c.end_date)
          .map((c) => ({ id: c.id, title: c.title, end_date: c.end_date, end_time: c.end_time || null, organizer: c.organizer || null }))
        : [];
      const cache = await caches.open(REMINDER_CACHE);
      await cache.put('/__reminders.json', new Response(JSON.stringify({ days: settings.days, items: list }), { headers: { 'content-type': 'application/json' } }));
    } catch {}
  },
  // 북마크한 공모전 마감일을 캘린더 파일로 (휴대폰·구글 캘린더에 가져오면 거기서 알림)
  exportIcs: async () => {
    const data = await loadData();
    const state = userState();
    const items = resolveMine(data, state.bookmarks, state).filter((c) => !c.is_applied && c.end_date && c.dday !== null && c.dday >= 0);
    const esc = (t) => String(t || '').replace(/[\;,]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
    const ymd = (d) => d.replace(/-/g, '');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ContestMate//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:ContestMate 마감',
      // 한국 시간대 정의 (서머타임 없음) — Outlook 등도 마감 시각을 바르게 읽게
      'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'END:STANDARD', 'END:VTIMEZONE'];
    items.forEach((c) => {
      const next = new Date(`${c.end_date}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      const url = c.sources?.[0]?.url || c.source_url || '';
      lines.push('BEGIN:VEVENT', `UID:${c.id}@contestmate`, `DTSTAMP:${stamp}`);
      if (c.end_time) {
        // 마감 시각을 알면 그 시각에 (한국 시간)
        lines.push(`DTSTART;TZID=Asia/Seoul:${ymd(c.end_date)}T${c.end_time.replace(':', '')}00`, `DTEND;TZID=Asia/Seoul:${ymd(c.end_date)}T${c.end_time.replace(':', '')}00`);
      } else {
        lines.push(`DTSTART;VALUE=DATE:${ymd(c.end_date)}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`);
      }
      lines.push(`SUMMARY:${esc(`[마감] ${c.title}`)}`, `DESCRIPTION:${esc(`${c.organizer || ''}\n${url}`)}`);
      if (url) lines.push(`URL:${url}`);
      [3, 1].forEach((d) => lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`마감 ${d}일 전 · ${c.title}`)}`, `TRIGGER:-P${d}D`, 'END:VALARM'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return { text: lines.join('\r\n'), count: items.length };
  },
};
