import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Sparkles, Bookmark, Clock, ArrowRight, Calendar, AlertCircle, Zap, RefreshCw } from 'lucide-react';
import { contestApi, bookmarkApi } from '../services/api';
import ContestCard from '../components/common/ContestCard';
import ContestDetailModal from '../components/common/ContestDetailModal';
import DDayBadge from '../components/common/DDayBadge';

const formatUpdated = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const Section = ({ icon: Icon, color, title, link, linkLabel, children }) => (
  <section className="space-y-3">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Icon className={`w-5 h-5 ${color}`} />
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      </div>
      {link && (
        <Link to={link} className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
          <span>{linkLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
    {children}
  </section>
);

const DashboardPage = () => {
  const [stats, setStats] = useState({ total: 0, fresh: 0, myActive: 0, myUrgent: 0 });
  const [meta, setMeta] = useState(null);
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

  useEffect(() => { load(); }, []);

  const statCards = [
    { label: '접수 중인 공모전', value: stats.total, icon: Trophy, tone: 'bg-blue-50 text-blue-600', to: '/contests' },
    { label: '최근 3일 새로 올라옴', value: stats.fresh, icon: Zap, tone: 'bg-rose-50 text-rose-600', to: '/contests?only_new=1&exclude_mine=1' },
    { label: '준비 중인 북마크', value: stats.myActive, icon: Bookmark, tone: 'bg-amber-50 text-amber-500', to: '/bookmarks' },
    { label: '북마크 중 D-3 이내', value: stats.myUrgent, icon: Clock, tone: 'bg-orange-50 text-orange-600', to: '/bookmarks' },
  ];

  if (error) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-rose-200 space-y-2">
        <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
        <p className="text-sm font-bold text-slate-800">{error}</p>
        <button onClick={load} className="text-xs font-bold text-blue-600">다시 시도</button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-3xl p-6 sm:p-7 text-white shadow-xl shadow-blue-500/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">오늘은 어떤 공모전에 도전할까요?</h1>
          <p className="text-blue-100 text-sm mt-2 max-w-xl">
            8개 공모전 사이트를 매일 모아, 같은 공모전은 하나로 묶어 보여 드려요.
          </p>
          {meta?.generated_at && (
            <p className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-semibold bg-white/15 px-2.5 py-1 rounded-full">
              <RefreshCw className="w-3 h-3" />
              {formatUpdated(meta.generated_at)} 업데이트
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to="/calendar" className="px-4 py-2.5 rounded-2xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>캘린더</span>
          </Link>
          <Link to="/contests?exclude_mine=1" className="px-4 py-2.5 rounded-2xl bg-blue-800/80 hover:bg-blue-800 text-white font-bold text-sm border border-white/20 flex items-center gap-2">
            <span>새 공모전 찾기</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {statCards.map(({ label, value, icon: Icon, tone, to }) => (
          <Link key={label} to={to} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-3 hover:border-blue-300 transition">
            <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-400 leading-snug break-keep">{label}</p>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900">{loading ? '–' : `${value.toLocaleString()}개`}</h3>
            </div>
          </Link>
        ))}
      </div>

      {myDeadlines.length > 0 && (
        <Section icon={Bookmark} color="text-amber-500" title="내 북마크 마감 순서" link="/bookmarks" linkLabel="북마크 전체">
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {myDeadlines.slice(0, 5).map((c) => (
              <button key={c.id} onClick={() => setSelected(c)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <DDayBadge dday={c.dday} className="w-20 justify-center" />
                <span className="flex-1 text-sm font-semibold text-slate-800 truncate">{c.title}</span>
                <span className="text-xs text-slate-400 shrink-0 hidden sm:block">{c.end_date}</span>
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section icon={Sparkles} color="text-indigo-600" title="맞춤 추천" link="/contests?sort_by=interest&exclude_mine=1" linkLabel="더보기">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => <div key={n} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />)}
          </div>
        ) : recommended.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {recommended.map((c) => (
              <ContestCard key={c.id} contest={c} onSelect={setSelected} onBookmarkChanged={load} onApplicationChanged={load} onHiddenChanged={load} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-sm text-slate-500">
            맞는 공모전이 아직 없어요. <Link to="/preferences" className="font-bold text-blue-600">맞춤 설정</Link>에서 관심 분야·키워드를 넣어 보세요.
          </div>
        )}
      </Section>

      {fresh.length > 0 && (
        <Section icon={Zap} color="text-rose-500" title="새로 올라온 공모전" link="/contests?only_new=1&exclude_mine=1" linkLabel={`${stats.fresh}개 모두 보기`}>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {fresh.map((c) => (
              <ContestCard key={c.id} contest={c} onSelect={setSelected} onBookmarkChanged={load} onApplicationChanged={load} onHiddenChanged={load} />
            ))}
          </div>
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
