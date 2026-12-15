import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { initTheme } from './theme/themes'

initTheme()

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ContestMate Global Error]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-zinc-900 flex flex-col items-center justify-center p-6 text-center">
          <span className="w-10 h-10 rounded-xl bg-ink text-on-ink text-lg font-bold flex items-center justify-center mb-5">C</span>
          <h1 className="text-lg font-bold tracking-snug mb-2">화면을 불러오는 중 문제가 생겼어요</h1>
          <p className="text-sm text-zinc-500 mb-6 max-w-md">
            잠시 후 다시 시도해 주세요. 북마크·접수 기록은 지워지지 않아요.
          </p>
          <button
            onClick={async () => {
              // 내 기록(localStorage)은 그대로 두고, 오래된 화면 캐시만 비운 뒤 새로고침
              try {
                const keys = await caches.keys();
                await Promise.all(keys.map((k) => caches.delete(k)));
              } catch {}
              window.location.reload();
            }}
            className="btn btn-primary"
          >
            새로고침
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <GlobalErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </GlobalErrorBoundary>
  </React.StrictMode>,
)
