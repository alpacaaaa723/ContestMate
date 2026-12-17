import React, { useState, useEffect } from 'react';
import { Plus, X, ListChecks } from 'lucide-react';
import { checklistApi } from '../../services/api';

// 제출 체크리스트 (북마크한 공모전에서만 보임)
const Checklist = ({ contestId, onChange }) => {
  const [items, setItems] = useState(() => checklistApi.get(contestId));
  const [draft, setDraft] = useState('');

  useEffect(() => setItems(checklistApi.get(contestId)), [contestId]);

  const save = (next) => {
    setItems(next);
    checklistApi.set(contestId, next);
    onChange?.(next);
  };
  const add = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    save([...items, checklistApi.newItem(text)]);
    setDraft('');
  };
  const done = items.filter((x) => x.done).length;

  return (
    <section>
      <div className="flex items-center justify-between mb-2.5">
        <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-zinc-900">
          <ListChecks className="w-4 h-4 text-zinc-500" strokeWidth={1.75} />
          제출 체크리스트
        </h3>
        <span className="text-xs text-zinc-500 num">{done}/{items.length}</span>
      </div>
      {items.length > 0 && (
        <div className="h-1 rounded-full bg-zinc-100 mb-3 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-[width]" style={{ width: `${(done / items.length) * 100}%` }} />
        </div>
      )}
      <ul className="space-y-0.5">
        {items.map((it) => (
          <li key={it.id} className="group flex items-center gap-2.5 px-2 py-1.5 -mx-2 rounded-lg hover:bg-zinc-50">
            <input
              type="checkbox"
              checked={it.done}
              onChange={() => save(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
              className="w-4 h-4 accent-emerald-600 shrink-0 cursor-pointer"
              aria-label={it.text}
            />
            <span className={`flex-1 text-[13px] ${it.done ? 'line-through text-zinc-400' : 'text-zinc-700'}`}>{it.text}</span>
            <button
              onClick={() => save(items.filter((x) => x.id !== it.id))}
              className="icon-btn w-7 h-7 text-zinc-300 hover:text-rose-600 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={`${it.text} 지우기`}
              title="지우기"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="항목 추가 (예: 포트폴리오 PDF 10MB 이하)"
          className="input h-9 text-[13px] flex-1"
        />
        <button type="submit" className="btn btn-secondary btn-sm shrink-0" disabled={!draft.trim()}>
          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
          추가
        </button>
      </form>
    </section>
  );
};

export default Checklist;
