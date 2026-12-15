// CSS 변수(공백으로 나눈 RGB 값)를 Tailwind 색으로 — bg-zinc-100/60 같은 투명도도 그대로 된다
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const shades = (name, steps) => Object.fromEntries(steps.map((n) => [n, v(`${name}-${n}`)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Pretendard Variable"', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui',
          'Roboto', '"Helvetica Neue"', '"Segoe UI"', '"Apple SD Gothic Neo"', '"Noto Sans KR"',
          '"Malgun Gothic"', 'sans-serif',
        ],
      },
      colors: {
        // 모든 색은 CSS 변수로 연결해 테마(src/theme/themes.js)에 따라 바뀐다.
        // 기본 테마: 무채색 중심. 주요 액션은 차콜(ink), 아주 드물게 쓰는 포인트는 딥 인디고(accent)
        white: v('white'),
        canvas: v('canvas'),
        ink: {
          DEFAULT: v('ink'),
          hover: v('ink-hover'),
        },
        'on-ink': v('on-ink'),
        accent: shades('accent', [50, 100, 600, 700]),
        zinc: shades('zinc', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        emerald: shades('emerald', [50, 100, 200, 300, 400, 500, 600, 700, 800]),
        rose: shades('rose', [50, 100, 500, 600, 700]),
        amber: shades('amber', [50, 100, 700, 800]),
      },
      // 모서리 둥글기도 테마 값(--r-*)을 따른다. 기본 테마 값은 Tailwind 원래 값과 같다
      borderRadius: {
        sm: 'var(--r-sm)',
        md: 'var(--r-md)',
        lg: 'var(--r-lg)',
        xl: 'var(--r-xl)',
        '2xl': 'var(--r-2xl)',
      },
      letterSpacing: {
        tightest: '-0.03em',
        snug: '-0.02em',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(24, 24, 27, 0.04)',
        pop: '0 8px 24px -6px rgba(24, 24, 27, 0.12), 0 2px 6px -2px rgba(24, 24, 27, 0.06)',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'none' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        slideInLeft: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        popIn: { from: { opacity: '0', transform: 'translateY(-2px) scale(0.98)' }, to: { opacity: '1', transform: 'none' } },
      },
      animation: {
        fadeIn: 'fadeIn 0.2s ease-out',
        slideUp: 'slideUp 0.2s ease-out',
        slideInLeft: 'slideInLeft 0.2s ease-out',
        popIn: 'popIn 0.12s ease-out',
      },
    },
  },
  plugins: [],
}
