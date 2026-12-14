import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutGrid,
  Compass,
  CalendarDays,
  Bookmark,
  CircleCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';

const ICON = { strokeWidth: 1.75 };

const navItems = [
  { path: '/', label: '홈', icon: LayoutGrid },
  { path: '/contests', label: '공모전 탐색', icon: Compass },
  { path: '/calendar', label: '마감 캘린더', icon: CalendarDays },
  { path: '/bookmarks', label: '북마크', icon: Bookmark },
  { path: '/applications', label: '접수 완료', icon: CircleCheck },
  { path: '/preferences', label: '맞춤 설정', icon: SlidersHorizontal },
];

export const Logo = () => (
  <div className="flex items-center gap-2">
    {/* 앱 아이콘과 같은 모양 (public/icons) */}
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden>
      <rect width="24" height="24" rx="5.4" fill="#18181B" />
      <path d="M15.16 15.77A4.92 4.92 0 1 1 15.16 8.23" fill="none" stroke="#fff" strokeWidth="2.16" strokeLinecap="round" />
      <circle cx="16.92" cy="12" r="0.67" fill="#fff" />
    </svg>
    <span className="font-bold text-[15px] tracking-snug text-zinc-900">ContestMate</span>
  </div>
);

const Sidebar = ({ isMobile = false, onClose }) => {
  const handleLinkClick = () => {
    if (isMobile && onClose) onClose();
  };

  return (
    <aside
      className={
        isMobile
          ? 'w-full h-full bg-white flex flex-col overflow-y-auto'
          : 'w-60 bg-canvas border-r border-zinc-200/70 hidden md:flex flex-col shrink-0'
      }
    >
      <div className="h-14 flex items-center justify-between px-5">
        <Logo />
        {isMobile && onClose && (
          <button onClick={onClose} aria-label="메뉴 닫기" className="icon-btn">
            <X className="w-[18px] h-[18px]" {...ICON} />
          </button>
        )}
      </div>

      <nav className="px-3 pt-2 space-y-0.5 flex-1">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={handleLinkClick}
            className={({ isActive }) =>
              `flex items-center gap-2.5 h-9 px-3 rounded-lg text-[14px] transition-colors ${
                isActive
                  ? 'bg-white text-zinc-900 font-semibold shadow-soft ring-1 ring-zinc-200/70'
                  : 'text-zinc-500 font-medium hover:bg-zinc-100/80 hover:text-zinc-900'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" {...ICON} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-5 py-5">
        <p className="text-[11px] font-medium text-zinc-400 mb-1">매일 자동 수집</p>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          씽굿 · 콘테스트코리아 · 씽유 · 올콘 · 링커리어 · 위비티 · 캠퍼스픽 · 데브이벤트
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
