import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, AlertCircle, X, SlidersHorizontal } from 'lucide-react';
import { contestApi, CATEGORIES, KINDS, SOURCES, hiddenApi } from '../services/api';
import ContestCard from '../components/common/ContestCard';
import ContestDetailModal from '../components/common/ContestDetailModal';

const PAGE_SIZE = 12;
const sortOptions = [
  { value: 'deadline', label: '마감 임박순' },
  { value: 'latest', label: '새로 올라온 순' },
  { value: 'popular', label: '많이 올라온 순' },
  { value: 'interest', label: '내 관심사 순' },
];

const ContestListPage = () => {
  const [params, setParams] = useSearchParams();
  const get = (k, d) => params.get(k) ?? d;
  const category = get('category', '전체');
  const kind = get('kind', '전체');
  const source = get('source', '전체');
  const sortBy = get('sort_by', 'deadline');
  const excludeMine = get('exclude_mine', '0') === '1';
  const onlyNew = get('only_new', '0') === '1';
  const showHidden = get('show_hidden', '0') === '1';
  const page = Math.max(1, Number(get('page', '1')) || 1);
  const q = get('q', '');

  const [searchInput, setSearchInput] = useState(q);
  const [contests, setContests] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [hiddenCount, setHiddenCount] = useState(hiddenApi.count());

  const update = (patch, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      const isDefault = v === undefined || v === '' || v === '전체' || v === '0' || (k === 'sort_by' && v === 'deadline') || (k === 'page' && v === '1');
      if (isDefault) next.delete(k);
      else next.set(k, v);
    });
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  };

  const fetchContests = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await contestApi.getContests({
        category, kind, source, search: q, sort_by: sortBy,
        exclude_mine: excludeMine, only_new: onlyNew, show_hidden: showHidden,
        page, page_size: PAGE_SIZE,
      });
      setContests(res.items);
      setTotal(res.total);
      setHiddenCount(hiddenApi.count());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, kind, source, q, sortBy, excludeMine, onlyNew, showHidden, page]);

  useEffect(() => { fetchContests(); }, [fetchContests]);

  // 입력을 멈추면 자동 검색
  useEffect(() => {
    if (searchInput === q) return undefined;
    const t = setTimeout(() => update({ q: searchInput.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const goPage = (n) => {
    if (n < 1 || n > totalPages || n === page) return;
    update({ page: String(n) }, false);
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const pageNumbers = () => {
    let start = Math.max(1, page - 2);
    const end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  const activeFilterCount = [kind !== '전체', source !== '전체', excludeMine, onlyNew, showHidden].filter(Boolean).length;
  const toggleChip = (key, on, label) => (
    <button
      onClick={() => update({ [key]: on ? '0' : '1' })}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
        on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">공모전 탐색</h1>
          <p className="text-xs text-slate-500 mt-1">
            조건에 맞는 공모전 <span className="font-bold text-blue-600">{total.toLocaleString()}개</span>
            {' '}· 여러 사이트에 함께 올라온 공모전은 하나로 묶었어요
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="제목, 주최, 내용 검색 (띄어쓰기로 여러 단어)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
            {searchInput && (
              <button onClick={() => setSearchInput('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="검색어 지우기">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <select
            value={sortBy}
            onChange={(e) => update({ sort_by: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none cursor-pointer"
          >
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`relative px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              showFilters || activeFilterCount ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">필터</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* 분야 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {['전체', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => update({ category: cat })}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              category === cat ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 상세 필터 */}
      {(showFilters || activeFilterCount > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 w-14">종류</span>
            {['전체', ...KINDS].map((k) => (
              <button
                key={k}
                onClick={() => update({ kind: k })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${kind === k ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 w-14">사이트</span>
            {['전체', ...SOURCES].map((s) => (
              <button
                key={s}
                onClick={() => update({ source: s })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${source === s ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 w-14">보기</span>
            {toggleChip('exclude_mine', excludeMine, '북마크·접수한 것 빼기')}
            {toggleChip('only_new', onlyNew, '최근 3일 새 공모전만')}
            {hiddenCount > 0 && toggleChip('show_hidden', showHidden, `숨긴 공모전 보기 (${hiddenCount})`)}
            {activeFilterCount > 0 && (
              <button
                onClick={() => update({ kind: '전체', source: '전체', exclude_mine: '0', only_new: '0', show_hidden: '0' })}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 ml-1"
              >
                초기화
              </button>
            )}
          </div>
        </div>
      )}

      {error ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-rose-200 space-y-2">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">{error}</p>
          <button onClick={fetchContests} className="text-xs font-bold text-blue-600">다시 시도</button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />)}
        </div>
      ) : contests.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {contests.map((c) => (
              <ContestCard
                key={c.id}
                contest={c}
                onSelect={setSelected}
                onBookmarkChanged={fetchContests}
                onApplicationChanged={fetchContests}
                onHiddenChanged={fetchContests}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-6 pb-2">
            <button onClick={() => goPage(page - 1)} disabled={page <= 1} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 disabled:opacity-40">이전</button>
            {pageNumbers().map((n) => (
              <button
                key={n}
                onClick={() => goPage(n)}
                className={`w-9 h-9 rounded-xl text-xs font-bold ${n === page ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
              >
                {n}
              </button>
            ))}
            <button onClick={() => goPage(page + 1)} disabled={page >= totalPages} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 disabled:opacity-40">다음</button>
            <span className="text-[11px] text-slate-400 ml-2 hidden sm:inline">{page} / {totalPages}쪽</span>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <AlertCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">조건에 맞는 공모전이 없어요</h3>
          <p className="text-xs text-slate-500">검색어나 필터를 바꿔 보세요.</p>
        </div>
      )}

      <ContestDetailModal
        contest={selected}
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        onBookmarkChanged={fetchContests}
        onApplicationChanged={fetchContests}
      />
    </div>
  );
};

export default ContestListPage;
