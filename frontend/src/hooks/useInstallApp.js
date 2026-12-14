import { useEffect, useState } from 'react';

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

const isIOSSafari = () => {
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua) && /safari/.test(ua) && !/chrome|crios|fxios/.test(ua);
};

/**
 * PWA 설치 상태와 설치 동작.
 * InstallPrompt가 받아 둔 beforeinstallprompt 이벤트(window.deferredInstallPrompt)를 함께 씀.
 */
export default function useInstallApp() {
  const [installed, setInstalled] = useState(isStandalone());

  useEffect(() => {
    const onInstalled = () => setInstalled(true);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  const install = async () => {
    const promptEvent = window.deferredInstallPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.deferredInstallPrompt = null;
      if (outcome === 'accepted') setInstalled(true);
      return;
    }
    if (isIOSSafari()) {
      alert('Safari 아래쪽 [공유] 버튼을 누른 뒤 [홈 화면에 추가]를 선택해 주세요.');
      return;
    }
    alert('브라우저 주소창 오른쪽의 [설치] 버튼을 누르거나, 휴대폰에서는 [홈 화면에 추가]를 선택해 주세요.');
  };

  return { installed, install };
}
