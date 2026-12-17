import React, { useState, useEffect, Suspense, lazy } from 'react';
import { reminderApi } from './services/api';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/common/Sidebar';
import Navbar from './components/common/Navbar';
import DashboardPage from './pages/DashboardPage';
import ContestListPage from './pages/ContestListPage';
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
import BookmarksPage from './pages/BookmarksPage';
// 자주 열지 않는 화면은 열 때 받음
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage'));
const PreferencesPage = lazy(() => import('./pages/PreferencesPage'));
import InstallPrompt from './components/common/InstallPrompt';
import BottomNav from './components/common/BottomNav';

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 앱을 열 때 오늘 알릴 마감이 있으면 알림 (알림을 켠 경우만)
  useEffect(() => {
    reminderApi.checkNow().catch(() => {});
  }, []);

  return (
    <div className="flex h-screen bg-canvas overflow-hidden">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/40 md:hidden animate-fadeIn"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div 
            className="w-72 max-w-[85vw] h-full bg-white shadow-pop animate-slideInLeft"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar isMobile={true} onClose={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
        
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10 lg:py-8 pb-24 md:pb-10">
          <Suspense fallback={<div className="p-8 text-center text-sm text-zinc-400">불러오는 중...</div>}>
          <div className="max-w-6xl mx-auto">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/contests" element={<ContestListPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/bookmarks" element={<BookmarksPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/preferences" element={<PreferencesPage />} />
            <Route path="*" element={<DashboardPage />} />
          </Routes>
          </div>
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav />

      {/* PWA App Install Prompt */}
      <InstallPrompt />
    </div>
  );
}

export default App;
