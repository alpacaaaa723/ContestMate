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
        // 무채색 중심 톤. 주요 액션은 차콜(ink), 아주 드물게 쓰는 포인트는 딥 인디고(accent)
        canvas: '#FAFAFA',
        ink: {
          DEFAULT: '#18181B',
          hover: '#27272A',
        },
        accent: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          600: '#4338CA',
          700: '#3730A3',
        },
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
