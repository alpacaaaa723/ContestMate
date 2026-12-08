import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Calendar, ArrowRight, CheckCircle2 } from 'lucide-react';
import { bookmarkApi } from '../services/api';
import ContestCard from '../components/common/ContestCard';
import ContestDetailModal from '../components/common/ContestDetailModal';

const BookmarksPage = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContest, setSelectedContest] = useState(null);
  const [applyFilter, setApplyFilter] = useState('all'); // all | pending | applied

  const fetchBookmarks = async () => {
    try {
      setLoading(true);
      const data = await bookmarkApi.getBookmarks();
      setBookmarks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load bookmarks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, []);

  const normalizedBookmarks = bookmarks.map((bm) => {
    const contest = (bm.contest && bm.contest.title) ? bm.contest : bm;
    return {
      ...contest,
      is_bookmarked: true,
      is_applied: Boolean(contest.is_applied ?? bm.is_applied),
      applied_at: contest.applied_at ?? bm.applied_at ?? null,
      application_memo: contest.application_memo ?? bm.application_memo ?? '',
    };
  }).sort((a, b) => {
    // 진행 중(마감 가까운 순) → 마감일 미확인 → 마감된 것
    const k = (c) => (c.dday === null || c.dday === undefined ? 50000 : c.dday < 0 ? 100000 - c.dday : c.dday);
    return k(a) - k(b);
  });

  const appliedCount = normalizedBookmarks.filter((c) => c.is_applied).length;
  const pendingCount = normalizedBookmarks.length - appliedCount;

  const filteredBookmarks = normalizedBookmarks.filter((c) => {
    if (applyFilter === 'pending') return !c.is_applied;
    if (applyFilter === 'applied') return c.is_applied;
    return true;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">관심 공모전 북마크</h1>
          <p className="text-xs text-slate-500 mt-1">
            저장해 둔 <span className="font-bold text-amber-500">{normalizedBookmarks.length}개</span>의 공모전 중{' '}
            <span className="font-bold text-emerald-600">{appliedCount}개 접수 완료</span> /{' '}
            <span className="font-bold text-slate-700">{pendingCount}개 지원 대기</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/applications"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs hover:bg-emerald-100 transition shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>접수 완료 내역</span>
          </Link>
          <Link
            to="/calendar?filter=bookmark"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-xs hover:bg-amber-600 transition shadow-md shadow-amber-500/20"
          >
            <Calendar className="w-4 h-4" />
            <span>캘린더에서 보기</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      {normalizedBookmarks.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { key: 'all', label: `전체 (${normalizedBookmarks.length})` },
            { key: 'pending', label: `지원 전 / 미접수 (${pendingCount})` },
            { key: 'applied', label: `접수 완료 (${appliedCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setApplyFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                applyFilter === tab.key
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Bookmarks List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(n => (
            <div key={n} className="h-64 rounded-2xl bg-slate-200/70 animate-pulse"></div>
          ))}
        </div>
      ) : filteredBookmarks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBookmarks.map((contest) => (
            <ContestCard
              key={contest.id}
              contest={contest}
              onSelect={setSelectedContest}
              onBookmarkChanged={fetchBookmarks}
              onApplicationChanged={fetchBookmarks}
            />
          ))}
        </div>
      ) : normalizedBookmarks.length > 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">해당 상태의 북마크 공모전이 없습니다</h3>
          <p className="text-xs text-slate-500">다른 필터 탭을 선택해 보세요.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
            <Bookmark className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">아직 저장한 북마크가 없습니다</h3>
            <p className="text-xs text-slate-500 mt-1">
              관심 있는 공모전의 북마크 아이콘을 눌러 저장하면 이곳과 캘린더에서 모아볼 수 있습니다.
            </p>
          </div>
          <Link
            to="/contests"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition"
          >
            <span>공모전 탐색하러 가기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Modal */}
      <ContestDetailModal
        contest={selectedContest}
        isOpen={!!selectedContest}
        onClose={() => setSelectedContest(null)}
        onBookmarkChanged={fetchBookmarks}
        onApplicationChanged={fetchBookmarks}
      />
    </div>
  );
};

export default BookmarksPage;
