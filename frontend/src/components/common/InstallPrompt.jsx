import React, { useState, useEffect } from 'react';
import { Download, X, Share2, PlusSquare } from 'lucide-react';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    // 1. 이미 PWA standalone 모드로 실행 중인지 확인
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // 2. iOS Safari 감지
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent);
    if (isIosDevice && isSafari) {
      setIsIOS(true);
      // 로컬 스토리지에 이전에 닫은 적이 없다면 표시
      const dismissed = localStorage.getItem('contestmate_ios_prompt_dismissed');
      if (!dismissed) {
        setShowBanner(true);
      }
    }

    // 3. Chrome / Edge / Android 네이티브 PWA 설치 이벤트 감지
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // 전역 window 객체에도 보관하여 헤더/사이드바 버튼에서도 호출 가능하게 함
      window.deferredInstallPrompt = e;
      setShowBanner(true);
    };

    const handleAppInstalled = () => {
      console.log('[ContestMate] PWA installed successfully');
      setIsInstalled(true);
      setShowBanner(false);
      setDeferredPrompt(null);
      window.deferredInstallPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    const promptEvent = deferredPrompt || window.deferredInstallPrompt;
    if (!promptEvent) {
      alert('이미 앱이 설치되어 있거나 브라우저 메뉴(⋮)에서 [앱 설치] 또는 [홈 화면에 추가]를 선택해주세요.');
      return;
    }

    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    console.log(`[ContestMate] Install prompt outcome: ${outcome}`);
    if (outcome === 'accepted') {
      setShowBanner(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    if (isIOS) {
      localStorage.setItem('contestmate_ios_prompt_dismissed', 'true');
    }
  };

  if (isInstalled || !showBanner) return null;

  return (
    <>
      {/* 하단 플로팅 앱 설치 안내 (닫을 수 있음) */}
      <aside aria-label="앱 설치 안내" className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-6 md:w-[22rem] z-40 animate-slideUp">
        <div className="bg-white p-3.5 rounded-2xl shadow-pop border border-zinc-200/80 flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="w-10 h-10 rounded-xl object-cover shrink-0 ring-1 ring-zinc-200/70" />
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-[13px] text-zinc-900 tracking-snug">ContestMate 앱 설치</h4>
            <p className="text-xs text-zinc-500 mt-0.5 truncate">홈 화면에서 바로 마감일을 확인하세요</p>
          </div>
          <button onClick={handleInstallClick} className="btn btn-primary btn-sm shrink-0">
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            설치
          </button>
          <button onClick={handleDismiss} aria-label="닫기" className="icon-btn shrink-0 -mr-1">
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </aside>

      {/* iOS Safari 전용 홈 화면 추가 안내 */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 bg-zinc-900/40 flex items-end sm:items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-zinc-900 shadow-pop animate-slideUp">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-base tracking-snug">아이폰에서 앱 설치하기</h3>
              <button onClick={() => setShowIOSModal(false)} aria-label="닫기" className="icon-btn -mr-1.5">
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <ol className="space-y-4 text-sm text-zinc-600 mb-6">
              {[
                <>Safari 아래쪽의 <b className="font-semibold text-zinc-900 inline-flex items-center gap-1"><Share2 className="w-3.5 h-3.5" strokeWidth={1.75} />공유</b> 버튼을 누릅니다.</>,
                <>메뉴를 내려 <b className="font-semibold text-zinc-900 inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5" strokeWidth={1.75} />홈 화면에 추가</b>를 고릅니다.</>,
                <>오른쪽 위 <b className="font-semibold text-zinc-900">추가</b>를 누르면 홈 화면에 아이콘이 생겨요.</>,
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-zinc-100 text-zinc-700 font-semibold flex items-center justify-center shrink-0 text-[11px] num mt-0.5">{i + 1}</span>
                  <div>{text}</div>
                </li>
              ))}
            </ol>

            <button onClick={() => setShowIOSModal(false)} className="btn btn-primary w-full h-10">
              확인했어요
            </button>
          </div>
        </div>
      )}
    </>
  );
}
