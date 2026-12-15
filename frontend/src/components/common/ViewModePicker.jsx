import React from 'react';
import { Check } from 'lucide-react';
import { useViewMode, setViewMode } from '../../theme/viewMode';

// 카드 보기 견본: 카드 세 장
const CardSample = () => (
  <div className="h-full p-2.5 grid grid-cols-3 gap-1.5">
    {[0, 1, 2].map((n) => (
      <div key={n} className="bg-white rounded-md border border-zinc-200 p-1.5 space-y-1">
        <div className="h-1.5 w-6 rounded-sm bg-rose-100" />
        <div className="h-1 w-full rounded-full bg-zinc-300" />
        <div className="h-1 w-2/3 rounded-full bg-zinc-200" />
      </div>
    ))}
  </div>
);

// 목록 보기 견본: 한 장 안에 줄 네 개
const ListSample = () => (
  <div className="h-full p-2.5">
    <div className="h-full bg-white rounded-md border border-zinc-200 divide-y divide-zinc-100 flex flex-col">
      {[0, 1, 2, 3].map((n) => (
        <div key={n} className="flex-1 flex items-center gap-1.5 px-1.5">
          <div className="h-1.5 w-4 rounded-sm bg-rose-100 shrink-0" />
          <div className="h-1 flex-1 rounded-full bg-zinc-300" />
          <div className="h-1 w-4 rounded-full bg-zinc-200 shrink-0" />
        </div>
      ))}
    </div>
  </div>
);

// 포스터 보기 견본: 세로 포스터 네 장
const PosterSample = () => (
  <div className="h-full p-2.5 grid grid-cols-4 gap-1.5">
    {[0, 1, 2, 3].map((n) => (
      <div key={n} className="flex flex-col gap-1">
        <div className={`flex-1 rounded-sm ${['bg-zinc-300', 'bg-accent-100', 'bg-rose-100', 'bg-zinc-200'][n]}`} />
        <div className="h-1 w-full rounded-full bg-zinc-300" />
      </div>
    ))}
  </div>
);

const OPTIONS = [
  { id: 'card', name: '카드', desc: '정보를 넉넉하게, 한눈에 크게', Sample: CardSample },
  { id: 'list', name: '목록', desc: '한 줄씩 촘촘하게, 많이 훑어보기', Sample: ListSample },
  { id: 'poster', name: '포스터', desc: '포스터 이미지를 크게, 영상 앱처럼', Sample: PosterSample },
];

const ViewModePicker = () => {
  const mode = useViewMode();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      {OPTIONS.map(({ id, name, desc, Sample }) => {
        const selected = mode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setViewMode(id)}
            aria-pressed={selected}
            className={`text-left rounded-xl border bg-white overflow-hidden transition-[border-color,box-shadow] ${
              selected ? 'border-ink ring-2 ring-ink/20' : 'border-zinc-200 hover:border-zinc-300'
            }`}
          >
            <div className="h-20 bg-canvas border-b border-zinc-200/80">
              <Sample />
            </div>
            <div className="px-3 py-2.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-zinc-900">{name}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{desc}</p>
              </div>
              {selected && (
                <span className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-ink text-on-ink flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" strokeWidth={3} />
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ViewModePicker;
