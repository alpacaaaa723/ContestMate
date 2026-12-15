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

const FilterRow = ({ label, children }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="text-xs text-zinc-400 w-12 shrink-0">{label}</span>
    {children}
  </div>
);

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
    <button onClick={() => update({ [key]: on ? '0' : '1' })} className={`chip ${on ? 'chip-active' : ''}`} aria-pressed={on}>
      {label}
    </button>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">공모전 탐색</h1>
          <p className="page-desc">
            조건에 맞는 공모전 <span className="font-semibold text-zinc-900 num">{total.toLocaleString()}</span>개
            <span className="text-zinc-300"> · </span>여러 사이트에 함께 올라온 공모전은 하나로 묶었어요
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
            <input
              type="text"
              placeholder="제목, 주최, 내용 (띄어쓰기로 여러 단어)"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="input h-10 pl-9 pr-8"
              aria-label="공모전 검색"
            />
            {searchInput && (
              <button onClick={() => setSearchInput('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700" aria-label="검색어 지우기">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          <select
            value={sortBy}
            onChange={(e) => update({ sort_by: e.target.value })}
            className="input h-10 w-auto pr-8 font-medium text-zinc-700 cursor-pointer"
            aria-label="정렬"
          >
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`btn h-10 ${showFilters || activeFilterCount ? 'btn-primary' : 'btn-secondary'}`}
            aria-expanded={showFilters || activeFilterCount > 0}
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">필터</span>
            {activeFilterCount > 0 && <span className="num text-xs opacity-80">{activeFilterCount}</span>}
          </button>
        </div>
      </div>

      {/* 분야 */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {['전체', ...CATEGORIES].map((cat) => (
          <button key={cat} onClick={() => update({ category: cat })} className={`chip ${category === cat ? 'chip-active' : ''}`} aria-pressed={category === cat}>
            {cat}
          </button>
        ))}
      </div>

      {/* 상세 필터 */}
      {(showFilters || activeFilterCount > 0) && (
        <div className="card p-4 space-y-3 animate-fadeIn">
          <FilterRow label="종류">
            {['전체', ...KINDS].map((k) => (
              <button key={k} onClick={() => update({ kind: k })} className={`chip ${kind === k ? 'chip-active' : ''}`}>{k}</button>
            ))}
          </FilterRow>
          <FilterRow label="사이트">
            {['전체', ...SOURCES].map((s) => (
              <button key={s} onClick={() => update({ source: s })} className={`chip ${source === s ? 'chip-active' : ''}`}>{s}</button>
            ))}
          </FilterRow>
          <FilterRow label="보기">
            {toggleChip('exclude_mine', excludeMine, '북마크·접수한 것 빼기')}
            {toggleChip('only_new', onlyNew, '최근 3일 새 공모전만')}
            {hiddenCount > 0 && toggleChip('show_hidden', showHidden, `숨긴 공모전 보기 ${hiddenCount}`)}
            {activeFilterCount > 0 && (
              <button
                onClick={() => update({ kind: '전체', source: '전체', exclude_mine: '0', only_new: '0', show_hidden: '0' })}
                className="text-xs font-medium text-zinc-400 hover:text-zinc-800 ml-1 underline underline-offset-4 decoration-zinc-200"
              >
                초기화
              </button>
            )}
          </FilterRow>
        </div>
      )}

      {error ? (
        <div className="card p-10 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-zinc-300 mx-auto" strokeWidth={1.75} />
          <p className="text-sm font-medium text-zinc-800">{error}</p>
          <button onClick={fetchContests} className="btn btn-secondary btn-sm">다시 시도</button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="skeleton h-60" />)}
        </div>
      ) : contests.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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

          <nav aria-label="쪽 이동" className="flex flex-wrap items-center justify-center gap-1 pt-6 pb-2 num">
            <button onClick={() => goPage(page - 1)} disabled={page <= 1} className="btn btn-ghost btn-sm">이전</button>
            {pageNumbers().map((n) => (
              <button
                key={n}
                onClick={() => goPage(n)}
                aria-current={n === page ? 'page' : undefined}
                className={`w-8 h-8 rounded-lg text-[13px] font-medium transition-colors ${n === page ? 'bg-ink text-on-ink' : 'text-zinc-600 hover:bg-zinc-100'}`}
              >
                {n}
              </button>
            ))}
            <button onClick={() => goPage(page + 1)} disabled={page >= totalPages} className="btn btn-ghost btn-sm">다음</button>
            <span className="text-xs text-zinc-400 ml-2 hidden sm:inline">{page} / {totalPages}쪽</span>
          </nav>
        </>
      ) : (
        <div className="card px-6 py-14 text-center">
          <h3 className="text-[15px] font-semibold text-zinc-900">조건에 맞는 공모전이 없어요</h3>
          <p className="text-[13px] text-zinc-500 mt-1">검색어나 필터를 바꿔 보세요.</p>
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
