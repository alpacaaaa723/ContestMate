import React from 'react';
import { ExternalLink } from 'lucide-react';

export const SOURCE_COLORS = {
  '위비티': 'bg-orange-50 text-orange-700 border-orange-200',
  '씽굿': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  '링커리어': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  '콘테스트코리아': 'bg-sky-50 text-sky-700 border-sky-200',
  '캠퍼스픽': 'bg-pink-50 text-pink-700 border-pink-200',
  '올콘': 'bg-violet-50 text-violet-700 border-violet-200',
  '씽유': 'bg-teal-50 text-teal-700 border-teal-200',
  '데브이벤트': 'bg-slate-100 text-slate-700 border-slate-300',
};

export const sourceColor = (name) => SOURCE_COLORS[name] || 'bg-slate-50 text-slate-700 border-slate-200';

// 같은 공모전이 올라온 사이트들. compact면 첫 사이트 + "외 N곳"
const SourceLinks = ({ sources = [], compact = false }) => {
  if (!sources.length) return null;
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1">
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${sourceColor(sources[0].name)}`}>
          {sources[0].name}
        </span>
        {sources.length > 1 && (
          <span
            className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200"
            title={sources.map((s) => s.name).join(', ')}
          >
            외 {sources.length - 1}곳
          </span>
        )}
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border hover:shadow-sm transition ${sourceColor(s.name)}`}
        >
          {s.name}
          <ExternalLink className="w-3 h-3" />
        </a>
      ))}
    </div>
  );
};

export default SourceLinks;
