// ───────────── 화면 테마 ─────────────
// 화면의 모든 색은 CSS 변수(--zinc-500, --ink 같은 것)로 되어 있고,
// 테마를 바꾸면 이 변수 값만 바뀐다. Tailwind 클래스(text-zinc-900, bg-white, bg-ink …)는 그대로 쓴다.
//
// 색 이름의 뜻
//   zinc-50 ~ 950 : 무채색 단계 (50 = 배경에 가까운 쪽, 900 = 본문 글자)
//   white         : 카드·입력창 같은 면 색
//   canvas        : 맨 바깥 배경
//   ink / on-ink  : 주요 버튼·선택된 칩의 바탕 / 그 위 글자
//   accent        : 맞춤 추천 뱃지 같은 포인트
//   emerald·rose·amber : 접수 완료·마감 임박 같은 상태 색

const ZINC_LIGHT = {
  50: '#FAFAFA', 100: '#F4F4F5', 200: '#E4E4E7', 300: '#D4D4D8', 400: '#A1A1AA', 500: '#71717A',
  600: '#52525B', 700: '#3F3F46', 800: '#27272A', 900: '#18181B', 950: '#09090B',
};

const STATUS_LIGHT = {
  'emerald-50': '#ECFDF5', 'emerald-100': '#D1FAE5', 'emerald-200': '#A7F3D0', 'emerald-300': '#6EE7B7',
  'emerald-400': '#34D399', 'emerald-500': '#10B981', 'emerald-600': '#059669', 'emerald-700': '#047857',
  'emerald-800': '#065F46',
  'rose-50': '#FFF1F2', 'rose-100': '#FFE4E6', 'rose-500': '#F43F5E', 'rose-600': '#E11D48', 'rose-700': '#BE123C',
  'amber-50': '#FFFBEB', 'amber-100': '#FEF3C7', 'amber-700': '#B45309', 'amber-800': '#92400E',
};

const STATUS_DARK = {
  'emerald-50': '#0B2A1E', 'emerald-100': '#0F3A28', 'emerald-200': '#14532D', 'emerald-300': '#166534',
  'emerald-400': '#34D399', 'emerald-500': '#10B981', 'emerald-600': '#34D399', 'emerald-700': '#6EE7B7',
  'emerald-800': '#A7F3D0',
  'rose-50': '#2F1318', 'rose-100': '#4C1D24', 'rose-500': '#FB7185', 'rose-600': '#FB7185', 'rose-700': '#FDA4AF',
  'amber-50': '#2C2110', 'amber-100': '#45330F', 'amber-700': '#FCD34D', 'amber-800': '#FDE68A',
};

const zinc = (scale) => Object.fromEntries(Object.entries(scale).map(([k, v]) => [`zinc-${k}`, v]));

const BASE_LIGHT = {
  ...zinc(ZINC_LIGHT),
  white: '#FFFFFF',
  canvas: '#FAFAFA',
  ink: '#18181B',
  'ink-hover': '#27272A',
  'on-ink': '#FFFFFF',
  'accent-50': '#EEF2FF', 'accent-100': '#E0E7FF', 'accent-600': '#4338CA', 'accent-700': '#3730A3',
  ...STATUS_LIGHT,
};

const BASE_DARK = {
  ...zinc({
    50: '#1F1F23', 100: '#27272A', 200: '#2E2E33', 300: '#3F3F46', 400: '#71717A', 500: '#A1A1AA',
    600: '#B4B4BB', 700: '#D4D4D8', 800: '#E4E4E7', 900: '#F4F4F5', 950: '#FAFAFA',
  }),
  white: '#18181B',
  canvas: '#09090B',
  ink: '#F4F4F5',
  'ink-hover': '#E4E4E7',
  'on-ink': '#18181B',
  'accent-50': '#1E1B4B', 'accent-100': '#312E81', 'accent-600': '#818CF8', 'accent-700': '#A5B4FC',
  ...STATUS_DARK,
};

// ───── 모양: 모서리 둥글기·카드 테두리/그림자·버튼 높이(촘촘함)·제목 글꼴 ─────
// r-*        : Tailwind rounded-sm ~ rounded-2xl 이 이 값을 쓴다 (r-2xl = 카드·창)
// r-btn      : 버튼, r-chip : 분야 칩
// card-bw    : 카드 테두리 두께 (0이면 테두리 없이 면 색으로만 구분)
// ctl-h      : 버튼·입력창 높이, chip-h : 칩 높이, card-pad : 카드 안쪽 여백, grid-gap : 카드 사이 간격
const SHAPE_DEFAULT = {
  'r-sm': '2px', 'r-md': '6px', 'r-lg': '8px', 'r-xl': '12px', 'r-2xl': '16px',
  'r-btn': '8px', 'r-chip': '9999px',
  'card-bw': '1px', 'card-shadow': 'none',
  'ctl-h': '2.25rem', 'ctl-h-sm': '2rem', 'chip-h': '2rem',
  'card-pad': '1.25rem', 'grid-gap': '1rem',
  'font-head': 'inherit',
};

const SERIF = '"Noto Serif KR", "Nanum Myeongjo", "AppleMyungjo", serif';
const SERIF_HREF = 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;700&display=swap';

// group: 'light' | 'dark' — 고르는 화면에서 묶어 보여 줄 때 쓴다.
// inspired: 어떤 앱의 분위기를 참고했는지 (화면에는 보이지 않음, 관리용 메모)
export const THEMES = [
  {
    id: 'default', name: '기본', desc: '차콜과 흰 바탕의 깔끔한 무채색', dark: false,
    colors: BASE_LIGHT,
  },
  {
    id: 'dark', name: '다크', desc: '밤에 보기 편한 어두운 무채색', dark: true,
    inspired: 'SNS 앱 다크 모드',
    colors: BASE_DARK,
  },
  {
    id: 'paper', name: '페이퍼', desc: '종이처럼 따뜻한 미색과 먹색', dark: false,
    inspired: '메모·문서 앱',
    shape: { // 문서처럼: 거의 각진 모서리, 넉넉한 여백, 명조 제목
      'r-sm': '2px', 'r-md': '3px', 'r-lg': '4px', 'r-xl': '6px', 'r-2xl': '6px',
      'r-btn': '4px', 'r-chip': '4px', 'card-pad': '1.5rem', 'font-head': SERIF,
    },
    font: SERIF_HREF,
    colors: {
      ...BASE_LIGHT,
      ...zinc({
        50: '#F7F6F3', 100: '#F1F0EC', 200: '#E9E8E4', 300: '#D3D1CB', 400: '#A5A29A', 500: '#787774',
        600: '#5F5E5B', 700: '#55534E', 800: '#45443F', 900: '#37352F', 950: '#191711',
      }),
      canvas: '#FBFBFA',
      ink: '#37352F', 'ink-hover': '#45443F',
      'accent-50': '#E7F3F8', 'accent-100': '#D3E5EF', 'accent-600': '#2383E2', 'accent-700': '#1F6FB5',
    },
  },
  {
    id: 'blue', name: '블루', desc: '시원한 파랑과 푸른 회색', dark: false,
    inspired: '금융·송금 앱',
    shape: { // 크고 둥근 카드, 테두리 없이 회색 바탕 위 흰 면, 큼직한 버튼
      'r-md': '8px', 'r-lg': '12px', 'r-xl': '16px', 'r-2xl': '22px',
      'r-btn': '12px', 'card-bw': '0px',
      'ctl-h': '2.5rem', 'ctl-h-sm': '2.125rem', 'chip-h': '2.25rem',
      'card-pad': '1.5rem', 'grid-gap': '0.75rem',
    },
    colors: {
      ...BASE_LIGHT,
      ...zinc({
        50: '#F9FAFB', 100: '#EAEDF0', 200: '#E5E8EB', 300: '#D1D6DB', 400: '#B0B8C1', 500: '#8B95A1',
        600: '#6B7684', 700: '#4E5968', 800: '#333D4B', 900: '#191F28', 950: '#0B0F14',
      }),
      canvas: '#F2F4F6',
      ink: '#2272EB', 'ink-hover': '#1B64DA',
      'accent-50': '#E8F3FF', 'accent-100': '#C9E2FF', 'accent-600': '#3182F6', 'accent-700': '#1B64DA',
    },
  },
  {
    id: 'green', name: '그린', desc: '산뜻한 초록 포인트', dark: false,
    inspired: '포털 검색 앱',
    shape: { // 단정한 중간 둥글기
      'r-lg': '6px', 'r-xl': '10px', 'r-2xl': '12px', 'r-btn': '6px',
    },
    colors: {
      ...BASE_LIGHT,
      ...zinc({
        50: '#F9FAFB', 100: '#F3F4F6', 200: '#E5E7EB', 300: '#D1D5DB', 400: '#9CA3AF', 500: '#6B7280',
        600: '#4B5563', 700: '#374151', 800: '#1F2937', 900: '#111827', 950: '#030712',
      }),
      canvas: '#F5F6F7',
      ink: '#009848', 'ink-hover': '#008440',
      'accent-50': '#E6F9EE', 'accent-100': '#C8F0D9', 'accent-600': '#03C75A', 'accent-700': '#00873E',
    },
  },
  {
    id: 'yellow', name: '옐로우', desc: '밝은 노랑 버튼과 검정 글자', dark: false,
    inspired: '메신저 앱',
    shape: { // 말풍선처럼 둥글고, 테두리 대신 옅은 그림자
      'r-lg': '10px', 'r-xl': '14px', 'r-2xl': '20px', 'r-btn': '10px',
      'card-bw': '0px', 'card-shadow': '0 1px 2px rgb(0 0 0 / 0.06), 0 1px 6px rgb(0 0 0 / 0.04)',
    },
    colors: {
      ...BASE_LIGHT,
      canvas: '#F6F6F6',
      ink: '#FEE500', 'ink-hover': '#F0D800', 'on-ink': '#191919',
      'accent-50': '#FFFBE0', 'accent-100': '#FFF6B3', 'accent-600': '#E0C400', 'accent-700': '#7A6100',
    },
  },
  {
    id: 'midnight', name: '미드나잇', desc: '푸른 기가 도는 어둠과 보라 포인트', dark: true,
    inspired: '게이머 채팅 앱',
    shape: { // 촘촘하고 각진 채팅 앱 느낌
      'r-md': '4px', 'r-lg': '4px', 'r-xl': '8px', 'r-2xl': '8px',
      'r-btn': '4px', 'r-chip': '4px', 'card-bw': '0px',
      'ctl-h': '2rem', 'ctl-h-sm': '1.75rem', 'chip-h': '1.75rem',
      'card-pad': '1rem', 'grid-gap': '0.5rem',
    },
    colors: {
      ...BASE_DARK,
      ...zinc({
        50: '#35373C', 100: '#383A40', 200: '#3F4147', 300: '#4E5058', 400: '#80848E', 500: '#949BA4',
        600: '#B5BAC1', 700: '#DBDEE1', 800: '#E3E5E8', 900: '#F2F3F5', 950: '#FFFFFF',
      }),
      white: '#2B2D31',
      canvas: '#1E1F22',
      ink: '#5865F2', 'ink-hover': '#4752C4', 'on-ink': '#FFFFFF',
      'accent-50': '#2E3156', 'accent-100': '#3C4270', 'accent-600': '#5865F2', 'accent-700': '#A3ABFF',
    },
  },
  {
    id: 'cinema', name: '시네마', desc: '새까만 바탕과 빨강 포인트', dark: true,
    inspired: '영상 스트리밍 앱',
    shape: { // 포스터처럼 각진 타일, 좁은 간격
      'r-md': '3px', 'r-lg': '4px', 'r-xl': '4px', 'r-2xl': '4px',
      'r-btn': '4px', 'r-chip': '4px', 'card-bw': '0px', 'grid-gap': '0.5rem',
    },
    colors: {
      ...BASE_DARK,
      ...zinc({
        50: '#242424', 100: '#2A2A2A', 200: '#333333', 300: '#444444', 400: '#7A7A7A', 500: '#AAAAAA',
        600: '#BBBBBB', 700: '#D6D6D6', 800: '#E5E5E5', 900: '#F5F5F5', 950: '#FFFFFF',
      }),
      white: '#1C1C1C',
      canvas: '#0F0F0F',
      ink: '#E50914', 'ink-hover': '#C11119', 'on-ink': '#FFFFFF',
      'accent-50': '#3A1214', 'accent-100': '#521A1D', 'accent-600': '#E50914', 'accent-700': '#FF8A8F',
    },
  },
  {
    id: 'music', name: '뮤직', desc: '어두운 바탕과 선명한 초록', dark: true,
    inspired: '음악 스트리밍 앱',
    shape: { // 둥근 알약 버튼, 테두리 없는 카드
      'r-lg': '6px', 'r-xl': '8px', 'r-2xl': '8px',
      'r-btn': '9999px', 'card-bw': '0px',
      'ctl-h': '2.5rem', 'chip-h': '2.25rem', 'grid-gap': '0.75rem',
    },
    colors: {
      ...BASE_DARK,
      ...zinc({
        50: '#242424', 100: '#2A2A2A', 200: '#333333', 300: '#404040', 400: '#727272', 500: '#A7A7A7',
        600: '#B3B3B3', 700: '#D9D9D9', 800: '#EBEBEB', 900: '#FFFFFF', 950: '#FFFFFF',
      }),
      white: '#181818',
      canvas: '#121212',
      ink: '#1DB954', 'ink-hover': '#1ED760', 'on-ink': '#000000',
      'accent-50': '#12301F', 'accent-100': '#1A4229', 'accent-600': '#1DB954', 'accent-700': '#1ED760',
    },
  },
];

export const SYSTEM = 'system'; // 기기 설정(라이트/다크)을 따라 기본 ↔ 다크
const STORE_KEY = 'cm-theme';
const CACHE_KEY = 'cm-theme-cache'; // index.html이 화면 그리기 전에 미리 적용할 값

const byId = Object.fromEntries(THEMES.map((t) => [t.id, t]));

const hexToChannels = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
};

// 테마 → { '--zinc-50': '250 250 250', ... } (Tailwind가 rgb(var(--x) / 투명도)로 읽는다)
// 모양 값은 그대로 ({ '--r-2xl': '16px', ... })
export const themeVars = (theme) => ({
  ...Object.fromEntries(Object.entries(theme.colors).map(([k, v]) => [`--${k}`, hexToChannels(v)])),
  ...Object.fromEntries(Object.entries({ ...SHAPE_DEFAULT, ...theme.shape }).map(([k, v]) => [`--${k}`, v])),
});

// 제목 글꼴이 따로 있는 테마는 그 글꼴을 고를 때만 불러온다
export const loadFont = (href) => {
  if (!href || document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
};

// 미리보기 상자 등에 그 테마 색을 입힐 때 쓰는 style 객체
export const themeStyle = (theme) => ({ ...themeVars(theme), colorScheme: theme.dark ? 'dark' : 'light' });

const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const resolve = (pref) => {
  if (pref === SYSTEM) return systemPrefersDark() ? byId.dark : byId.default;
  return byId[pref] || byId.default;
};

export const getThemePref = () => {
  try {
    const v = localStorage.getItem(STORE_KEY);
    return v === SYSTEM || byId[v] ? v : 'default';
  } catch {
    return 'default';
  }
};

const apply = (pref) => {
  const theme = resolve(pref);
  const root = document.documentElement;
  const vars = themeVars(theme);
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.style.colorScheme = theme.dark ? 'dark' : 'light';
  root.dataset.theme = theme.id;
  loadFont(theme.font);

  const meta = theme.colors.canvas;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', meta);

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ pref, id: theme.id, dark: theme.dark, vars, meta, font: theme.font }));
  } catch {}
};

export const setThemePref = (pref) => {
  try {
    localStorage.setItem(STORE_KEY, pref);
  } catch {}
  apply(pref);
};

// 앱 시작 때 한 번: 저장된 테마를 적용하고, '기기 설정 따라가기'면 기기 설정이 바뀔 때도 따라 바꾼다
export const initTheme = () => {
  apply(getThemePref());
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (getThemePref() === SYSTEM) apply(SYSTEM);
  });
};

export const getTheme = (id) => byId[id];
