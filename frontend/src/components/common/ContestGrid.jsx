import React, { createContext, useContext } from 'react';
import { LayoutGrid, List, GalleryVertical } from 'lucide-react';
import { useViewMode, setViewMode } from '../../theme/viewMode';

// 안에 든 ContestCard가 카드 모양인지 목록 한 줄 모양인지 알려 준다
const LayoutContext = createContext('card');
export const useContestLayout = () => useContext(LayoutContext);

// 포스터 격자: 한 쪽 12개가 2·3·4열 어디서든 줄이 딱 맞게
const POSTER_GRID = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-[var(--grid-gap)] gap-y-6';
// 포스터 선반(홈 화면): 옆으로 넘기는 한 줄, 다음 포스터가 살짝 보이게
const POSTER_SHELF =
  'grid grid-flow-col auto-cols-[44%] sm:auto-cols-[30%] lg:auto-cols-[calc((100%-3*var(--grid-gap))/4)] ' +
  'gap-[var(--grid-gap)] overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 scroll-px-4 sm:scroll-px-0';

// 공모전 카드 묶음: 보기 방식에 따라 격자(카드) / 한 장 안의 줄(목록) / 세로 포스터
// shelf: 포스터 보기일 때 여러 줄 대신 옆으로 넘기는 한 줄 (홈 화면 묶음용)
const ContestGrid = ({ children, shelf = false }) => {
  const mode = useViewMode();
  let cls = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[var(--grid-gap)]';
  if (mode === 'list') cls = 'card overflow-hidden divide-y divide-zinc-100';
  if (mode === 'poster') cls = shelf ? POSTER_SHELF : POSTER_GRID;
  return (
    <LayoutContext.Provider value={mode}>
      <div className={cls}>{children}</div>
    </LayoutContext.Provider>
  );
};

// 불러오는 동안 보여 줄 빈 자리
export const ContestGridSkeleton = ({ count = 3, shelf = false }) => {
  const mode = useViewMode();
  if (mode === 'poster') count = Math.max(count, 4);
  const items = Array.from({ length: count }, (_, i) => i);
  if (mode === 'poster') {
    return (
      <div className={shelf ? POSTER_SHELF : POSTER_GRID}>
        {items.map((n) => (
          <div key={n} className="space-y-2.5">
            <div className="skeleton aspect-[3/4]" />
            <div className="h-3.5 w-4/5 rounded bg-zinc-200/60 animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-zinc-200/60 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }
  if (mode === 'list') {
    return (
      <div className="card overflow-hidden divide-y divide-zinc-100">
        {items.map((n) => (
          <div key={n} className="h-[68px] px-4 flex items-center gap-4">
            <div className="h-[22px] w-14 rounded-md bg-zinc-200/60 animate-pulse" />
            <div className="h-3.5 flex-1 max-w-md rounded bg-zinc-200/60 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[var(--grid-gap)]">
      {items.map((n) => <div key={n} className="skeleton h-60" />)}
    </div>
  );
};

// 카드 / 목록 / 포스터 전환 버튼
export const ViewModeToggle = ({ className = '' }) => {
  const mode = useViewMode();
  const opts = [
    ['card', '카드로 보기', LayoutGrid],
    ['list', '목록으로 보기', List],
    ['poster', '포스터로 보기', GalleryVertical],
  ];
  return (
    <div className={`segment ${className}`} role="group" aria-label="보기 방식">
      {opts.map(([v, label, Icon]) => (
        <button
          key={v}
          type="button"
          onClick={() => setViewMode(v)}
          className={`segment-item px-2 ${mode === v ? 'segment-item-active' : ''}`}
          aria-pressed={mode === v}
          aria-label={label}
          title={label}
        >
          <Icon className="w-4 h-4" strokeWidth={1.75} />
        </button>
      ))}
    </div>
  );
};

export default ContestGrid;
