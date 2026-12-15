import React, { createContext, useContext } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { useViewMode, setViewMode } from '../../theme/viewMode';

// 안에 든 ContestCard가 카드 모양인지 목록 한 줄 모양인지 알려 준다
const LayoutContext = createContext('card');
export const useContestLayout = () => useContext(LayoutContext);

// 공모전 카드 묶음: 보기 방식에 따라 격자(카드) 또는 한 장 안의 줄(목록)
const ContestGrid = ({ children }) => {
  const mode = useViewMode();
  return (
    <LayoutContext.Provider value={mode}>
      {mode === 'list' ? (
        <div className="card overflow-hidden divide-y divide-zinc-100">{children}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[var(--grid-gap)]">{children}</div>
      )}
    </LayoutContext.Provider>
  );
};

// 불러오는 동안 보여 줄 빈 자리
export const ContestGridSkeleton = ({ count = 3 }) => {
  const mode = useViewMode();
  const items = Array.from({ length: count }, (_, i) => i);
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

// 카드 ↔ 목록 전환 버튼
export const ViewModeToggle = ({ className = '' }) => {
  const mode = useViewMode();
  const opts = [
    ['card', '카드로 보기', LayoutGrid],
    ['list', '목록으로 보기', List],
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
