import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';

// 사이트 구분은 색 대신 작은 점으로만 (화면 전체 톤을 무채색으로 유지)
export const SOURCE_DOT = {
  '위비티': 'bg-orange-400',
  '씽굿': 'bg-emerald-400',
  '링커리어': 'bg-indigo-400',
  '콘테스트코리아': 'bg-sky-400',
  '캠퍼스픽': 'bg-pink-400',
  '올콘': 'bg-violet-400',
  '씽유': 'bg-teal-400',
  '데브이벤트': 'bg-zinc-400',
};
const dot = (name) => SOURCE_DOT[name] || 'bg-zinc-300';

// 예전 코드 호환용 (다른 곳에서 import 할 수 있음)
export const sourceColor = () => 'bg-zinc-100 text-zinc-700 border-zinc-200';

const stop = (e) => e.stopPropagation();

/**
 * 카드 아래쪽 "링커리어 외 2곳" → 누르거나(휴대폰) 마우스를 올리면(PC)
 * 같은 공모전이 올라온 사이트 목록이 뜨고, 각 원문으로 바로 이동
 */
export const SourcePopover = ({ sources = [] }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const lastPointer = useRef('mouse');

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  if (!sources.length) return null;
  const [first, ...rest] = sources;

  if (!rest.length) {
    return (
      <a
        href={first.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={stop}
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 transition-colors min-w-0"
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot(first.name)}`} />
        <span className="truncate">{first.name}</span>
      </a>
    );
  }

  const hoverOpen = (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hoverClose = (e) => {
    if (e.pointerType !== 'mouse') return;
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  return (
    <div
      ref={ref}
      className="relative min-w-0"
      onClick={stop}
      onPointerEnter={hoverOpen}
      onPointerLeave={hoverClose}
    >
      <button
        type="button"
        onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
        onClick={() => setOpen((o) => (lastPointer.current === 'mouse' ? true : !o))}
        aria-haspopup="true"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 h-6 pl-1.5 pr-1 -ml-1.5 rounded-md text-xs transition-colors ${
          open ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot(first.name)}`} />
        <span className="truncate">{first.name}</span>
        <span className="text-zinc-400 num">외 {rest.length}곳</span>
        <ChevronDown className={`w-3 h-3 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={1.75} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 bottom-full mb-1.5 z-30 w-56 p-1 bg-white rounded-xl border border-zinc-200/80 shadow-pop animate-popIn"
        >
          <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-zinc-400">
            같은 공모전이 올라온 사이트 <span className="num">{sources.length}</span>곳
          </p>
          {sources.map((s) => (
            <a
              key={s.url}
              role="menuitem"
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group/item flex items-center gap-2 h-8 px-2.5 rounded-lg text-[13px] text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900"
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot(s.name)}`} />
              <span className="flex-1 truncate">{s.name}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover/item:text-zinc-600" strokeWidth={1.75} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

// 상세 화면용: 모든 사이트를 줄지어 보여 줌
const SourceLinks = ({ sources = [], compact = false }) => {
  if (!sources.length) return null;
  if (compact) return <SourcePopover sources={sources} />;
  return (
    <div className="flex flex-wrap gap-1.5">
      {sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={stop}
          className="inline-flex items-center gap-1.5 h-8 pl-2.5 pr-2 rounded-lg border border-zinc-200 bg-white text-[13px] font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-900 transition-colors"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${dot(s.name)}`} />
          {s.name}
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
        </a>
      ))}
    </div>
  );
};

export default SourceLinks;
