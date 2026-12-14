import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutGrid, Compass, CalendarDays, Bookmark, CircleCheck } from 'lucide-react';

const navItems = [
  { path: '/', label: '홈', icon: LayoutGrid },
  { path: '/contests', label: '탐색', icon: Compass },
  { path: '/calendar', label: '캘린더', icon: CalendarDays },
  { path: '/bookmarks', label: '북마크', icon: Bookmark },
  { path: '/applications', label: '접수완료', icon: CircleCheck },
];

export default function BottomNav() {
  return (
    <nav
      aria-label="모바일 하단 내비게이션"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/90 backdrop-blur-md border-t border-zinc-200/80 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center justify-around"
    >
      {navItems.map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1.5 px-3 transition-colors ${
              isActive ? 'text-zinc-900' : 'text-zinc-400 hover:text-zinc-700'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2 : 1.75} />
              <span className={`text-[10px] tracking-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
