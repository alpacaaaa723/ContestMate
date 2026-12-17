import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CalendarDays, ArrowRight, CircleCheck } from 'lucide-react';
import { bookmarkApi } from '../services/api';
import ContestCard from '../components/common/ContestCard';
import ContestGrid, { ContestGridSkeleton, ViewModeToggle } from '../components/common/ContestGrid';
import ContestDetailModal from '../components/common/ContestDetailModal';
import ReminderPanel from '../components/common/ReminderPanel';

const BookmarksPage = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContest, setSelectedContest] = useState(null);
  const [applyFilter, setApplyFilter] = useState('all'); // all | pending | applied
  const [, setChecklistTick] = useState(0); // 체크리스트를 바꾸면 카드 진행도를 다시 그림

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">북마크</h1>
          <p className="page-desc num">
            저장한 공모전 <span className="font-semibold text-zinc-900">{normalizedBookmarks.length}</span>개
            <span className="text-zinc-300"> · </span>접수 완료 {appliedCount}
            <span className="text-zinc-300"> · </span>지원 전 {pendingCount}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/applications" className="btn btn-secondary">
            <CircleCheck className="w-4 h-4 text-zinc-400" strokeWidth={1.75} />
            접수 완료 내역
          </Link>
          <Link to="/calendar?filter=bookmark" className="btn btn-primary">
            <CalendarDays className="w-4 h-4" strokeWidth={1.75} />
            캘린더에서 보기
          </Link>
        </div>
      </div>

      {normalizedBookmarks.length > 0 && <ReminderPanel />}

      {normalizedBookmarks.length > 0 && (
        <div className="flex items-center justify-between gap-2">
        <div className="segment num">
          {[
            { key: 'all', label: `전체 ${normalizedBookmarks.length}` },
            { key: 'pending', label: `지원 전 ${pendingCount}` },
            { key: 'applied', label: `접수 완료 ${appliedCount}` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setApplyFilter(tab.key)}
              className={`segment-item ${applyFilter === tab.key ? 'segment-item-active' : ''}`}
              aria-pressed={applyFilter === tab.key}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <ViewModeToggle className="shrink-0" />
        </div>
      )}

      {loading ? (
        <ContestGridSkeleton count={3} />
      ) : filteredBookmarks.length > 0 ? (
        <ContestGrid>
          {filteredBookmarks.map((contest) => (
            <ContestCard
              key={contest.id}
              contest={contest}
              onSelect={setSelectedContest}
              onBookmarkChanged={fetchBookmarks}
              onApplicationChanged={fetchBookmarks}
            />
          ))}
        </ContestGrid>
      ) : normalizedBookmarks.length > 0 ? (
        <div className="card px-6 py-12 text-center">
          <h3 className="text-[15px] font-semibold text-zinc-900">이 상태의 북마크가 없어요</h3>
          <p className="text-[13px] text-zinc-500 mt-1">다른 탭을 골라 보세요.</p>
        </div>
      ) : (
        <div className="card px-6 py-14 text-center">
          <Bookmark className="w-6 h-6 text-zinc-300 mx-auto mb-4" strokeWidth={1.75} />
          <h3 className="text-[15px] font-semibold text-zinc-900">아직 저장한 공모전이 없어요</h3>
          <p className="text-[13px] text-zinc-500 mt-1">
            공모전 카드의 북마크 아이콘을 누르면 이곳과 캘린더에서 모아 볼 수 있어요.
          </p>
          <Link to="/contests" className="btn btn-primary mt-5">
            공모전 탐색하기
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>
      )}

      <ContestDetailModal
        contest={selectedContest}
        isOpen={!!selectedContest}
        onClose={() => setSelectedContest(null)}
        onBookmarkChanged={fetchBookmarks}
        onApplicationChanged={fetchBookmarks}
        onChecklistChanged={() => setChecklistTick((t) => t + 1)}
      />
    </div>
  );
};

export default BookmarksPage;
