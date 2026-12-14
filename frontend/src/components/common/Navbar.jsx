import React, { useEffect, useState } from 'react';
import { Menu, Download } from 'lucide-react';
import { contestApi } from '../../services/api';
import useInstallApp from '../../hooks/useInstallApp';
import { Logo } from './Sidebar';

const Navbar = ({ onMobileMenuToggle }) => {
  const [meta, setMeta] = useState(null);
  const { installed, install } = useInstallApp();

  useEffect(() => {
    contestApi.getMeta().then(setMeta).catch(() => {});
  }, []);

  const updated = meta?.generated_at ? new Date(meta.generated_at) : null;

  return (
    <header className="h-14 bg-canvas/85 backdrop-blur-md border-b border-zinc-200/70 px-4 md:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-2 min-w-0">
        <button onClick={onMobileMenuToggle} aria-label="메뉴 열기" className="md:hidden icon-btn -ml-1.5">
          <Menu className="w-5 h-5" strokeWidth={1.75} />
        </button>
        <span className="md:hidden"><Logo /></span>
        {updated && (
          <span className="hidden md:inline-flex items-center gap-2 text-xs text-zinc-500 num">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden />
            공모전 {meta.total.toLocaleString()}개
            <span className="text-zinc-300">·</span>
            {updated.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}{' '}
            {updated.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 업데이트
          </span>
        )}
      </div>

      {!installed && (
        <button onClick={install} className="btn btn-ghost btn-sm text-zinc-500" title="ContestMate를 앱으로 설치">
          <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>앱 설치</span>
        </button>
      )}
    </header>
  );
};

export default Navbar;
