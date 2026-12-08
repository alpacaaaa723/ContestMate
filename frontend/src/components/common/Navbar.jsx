import React, { useEffect, useState } from 'react';
import { Menu, Download, RefreshCw } from 'lucide-react';
import { contestApi } from '../../services/api';

const Navbar = ({ onMobileMenuToggle }) => {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    contestApi.getMeta().then(setMeta).catch(() => {});
  }, []);

  const handleInstallApp = async () => {
    if (window.deferredInstallPrompt) {
      window.deferredInstallPrompt.prompt();
      await window.deferredInstallPrompt.userChoice;
      window.deferredInstallPrompt = null;
    } else {
      alert('브라우저 주소창 오른쪽의 [설치] 버튼을 누르거나, 휴대폰에서는 [홈 화면에 추가]를 선택해 주세요.');
    }
  };

  const updated = meta?.generated_at ? new Date(meta.generated_at) : null;

  return (
    <header className="h-14 sm:h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button onClick={onMobileMenuToggle} aria-label="메뉴 열기" className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
          <Menu className="w-5 h-5" />
        </button>
        <span className="md:hidden font-extrabold text-slate-900">ContestMate</span>
        {updated && (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <RefreshCw className="w-3.5 h-3.5" />
            공모전 {meta.total.toLocaleString()}개 · {updated.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}{' '}
            {updated.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 업데이트
          </span>
        )}
      </div>

      <button
        onClick={handleInstallApp}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200/80 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors"
        title="ContestMate 앱으로 설치"
      >
        <Download className="w-3.5 h-3.5" />
        <span>앱 설치</span>
      </button>
    </header>
  );
};

export default Navbar;
