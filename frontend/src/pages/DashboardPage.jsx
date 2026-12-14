import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, ChevronRight, AlertCircle } from 'lucide-react';
import { contestApi, bookmarkApi, preferenceApi } from '../services/api';
import ContestCard from '../components/common/ContestCard';
import ContestDetailModal from '../components/common/ContestDetailModal';
import DDayBadge from '../components/common/DDayBadge';

const ICON = { strokeWidth: 1.75 };

const formatUpdated = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const Section = ({ title, count, link, linkLabel = '전체 보기', children }) => (
  <section>
    <div className="flex items-end justify-between mb-3">
      <h2 className="section-title">
        {title}
        {count != null && <span className="ml-1.5 text-zinc-400 font-medium num">{count.toLocaleString()}</span>}
      </h2>
      {link && (
        <Link to={link} className="inline-flex items-center gap-0.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
          {linkLabel}
          <ChevronRight className="w-4 h-4" {...ICON} />
        </Link>
      )}
    </div>
    {children}
  </section>
);

const CardGrid = ({ children }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{children}</div>
);

const DashboardPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, fresh: 0, myActive: 0, myUrgent: 0 });
  const [meta, setMeta] = useState(null);
  const [nickname, setNickname] = useState('');
  const [quickQuery, setQuickQuery] = useState('');
  const [myDeadlines, setMyDeadlines] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [fresh, setFresh] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const [all, freshRes, rec, bms, m] = await Promise.all([
        contestApi.getContests({ page_size: 1 }),
        contestApi.getContests({ only_new: true, exclude_mine: true, sort_by: 'deadline', page_size: 6 }),
        contestApi.getRecommended(6),
        bookmarkApi.getBookmarks(),
        contestApi.getMeta(),
      ]);
      const mine = bms
        .filter((c) => !c.is_applied && c.dday !== null && c.dday >= 0)
        .sort((a, b) => a.dday - b.dday);
      setMyDeadlines(mine);
      setRecommended(rec);
      setFresh(freshRes.items);
      setMeta(m);
      setStats({
        total: all.total,
        fresh: freshRes.total,
        myActive: mine.length,
        myUrgent: mine.filter((c) => c.dday <= 3).length,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    preferenceApi.getPreferences().then((p) => setNickname((p?.nickname || '').trim())).catch(() => {});
  }, []);

  const submitQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    navigate(q ? `/contests?q=${encodeURIComponent(q)}` : '/contests');
  };

  const statItems = [
    { label: '접수 중인 공모전', value: stats.total, to: '/contests' },
    { label: '최근 3일 새로 올라옴', value: stats.fresh, to: '/contests?only_new=1&exclude_mine=1' },
    { label: '준비 중인 북마크', value: stats.myActive, to: '/bookmarks' },
    { label: '북마크 중 D-3 이내', value: stats.myUrgent, to: '/bookmarks', alert: true },
  ];

  if (error) {
    return (
      <div className="card p-10 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-zinc-300 mx-auto" {...ICON} />
        <p className="text-sm font-medium text-zinc-800">{error}</p>
        <button onClick={load} className="btn btn-secondary btn-sm">다시 시도</button>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fadeIn">
      {/* 헤더: 타이포그래피 + 빠른 검색 */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[24px] sm:text-[28px] leading-tight font-bold tracking-tightest text-zinc-900">
            {nickname ? `${nickname}님, ` : ''}이번 주 도전해 볼 공모전이에요
          </h1>
          <p className="mt-2 text-[13px] text-zinc-500">
            8개 사이트를 매일 모아 같은 공모전은 하나로 묶었어요
            {meta?.generated_at && <span className="num"> · {formatUpdated(meta.generated_at)} 업데이트</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 lg:w-auto">
          <form onSubmit={submitQuickSearch} className="relative flex-1 lg:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" {...ICON} />
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="공모전 이름, 주최, 키워드"
              aria-label="공모전 빠른 검색"
              className="input h-10 pl-9"
            />
          </form>
          <Link to="/contests?exclude_mine=1" className="btn btn-primary h-10 px-4 shrink-0">
            <span className="hidden sm:inline">새 공모전 찾기</span>
            <span className="sm:hidden">찾기</span>
            <ArrowRight className="w-4 h-4" {...ICON} />
          </Link>
        </div>
      </header>

      {/* 요약 지표: 한 줄 바, 세로 구분선 */}
      <div className="card grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        {statItems.map(({ label, value, to, alert }, i) => (
          <Link
            key={label}
            to={to}
            className={`px-5 py-4 hover:bg-zinc-50/80 transition-colors border-zinc-100
              ${i % 2 === 1 ? 'border-l' : ''} ${i >= 2 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <p className="text-xs text-zinc-500">{label}</p>
            <p className={`mt-1 text-[22px] font-semibold tracking-snug num ${alert && value > 0 ? 'text-rose-600' : 'text-zinc-900'}`}>
              {loading ? <span className="inline-block w-10 h-6 rounded bg-zinc-100 animate-pulse align-middle" /> : value.toLocaleString()}
              {!loading && <span className="ml-0.5 text-sm font-medium text-zinc-400">개</span>}
            </p>
          </Link>
        ))}
      </div>

      {myDeadlines.length > 0 && (
        <Section title="내 북마크 마감 순서" count={myDeadlines.length} link="/bookmarks" linkLabel="북마크 전체">
          <div className="card divide-y divide-zinc-100 overflow-hidden">
            {myDeadlines.slice(0, 5).map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className="w-full flex items-center gap-3 px-4 sm:px-5 h-12 text-left hover:bg-zinc-50/80 transition-colors"
              >
                <DDayBadge dday={c.dday} className="w-[68px] justify-center shrink-0" />
                <span className="flex-1 text-sm text-zinc-800 truncate">{c.title}</span>
                <span className="text-xs text-zinc-400 shrink-0 hidden sm:block num">{c.end_date?.replace(/-/g, '.')}</span>
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section title="맞춤 추천" link="/contests?sort_by=interest&exclude_mine=1" linkLabel="더 보기">
        {loading ? (
          <CardGrid>
            {[1, 2, 3].map((n) => <div key={n} className="skeleton h-60" />)}
          </CardGrid>
        ) : recommended.length > 0 ? (
          <CardGrid>
            {recommended.map((c) => (
              <ContestCard key={c.id} contest={c} onSelect={setSelected} onBookmarkChanged={load} onApplicationChanged={load} onHiddenChanged={load} />
            ))}
          </CardGrid>
        ) : (
          <div className="card px-6 py-10 text-center text-[13px] text-zinc-500">
            아직 맞는 공모전이 없어요.{' '}
            <Link to="/preferences" className="font-semibold text-zinc-900 underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900">맞춤 설정</Link>
            에서 관심 분야와 키워드를 넣어 보세요.
          </div>
        )}
      </Section>

      {fresh.length > 0 && (
        <Section title="새로 올라온 공모전" count={stats.fresh} link="/contests?only_new=1&exclude_mine=1">
          <CardGrid>
            {fresh.map((c) => (
              <ContestCard key={c.id} contest={c} onSelect={setSelected} onBookmarkChanged={load} onApplicationChanged={load} onHiddenChanged={load} />
            ))}
          </CardGrid>
        </Section>
      )}

      <ContestDetailModal
        contest={selected}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        onBookmarkChanged={load}
        onApplicationChanged={load}
      />
    </div>
  );
};

export default DashboardPage;
