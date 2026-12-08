import React, { useState, useEffect } from 'react';
import { Bookmark, ExternalLink, Calendar, Building, Sparkles, CheckCircle2, EyeOff, Eye, Award } from 'lucide-react';
import DDayBadge from './DDayBadge';
import SourceLinks from './SourceLinks';
import { bookmarkApi, applicationApi, hiddenApi } from '../../services/api';

const ContestCard = ({ contest, onSelect, onBookmarkChanged, onApplicationChanged, onHiddenChanged }) => {
  const [isBookmarked, setIsBookmarked] = useState(Boolean(contest.is_bookmarked));
  const [isApplied, setIsApplied] = useState(Boolean(contest.is_applied));
  const [busy, setBusy] = useState(false);

  useEffect(() => setIsBookmarked(Boolean(contest.is_bookmarked)), [contest.is_bookmarked, contest.id]);
  useEffect(() => setIsApplied(Boolean(contest.is_applied)), [contest.is_applied, contest.id]);

  const run = async (e, fn) => {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const toggleBookmark = (e) => run(e, async () => {
    if (isBookmarked) await bookmarkApi.removeBookmark(contest.id);
    else await bookmarkApi.addBookmark(contest.id);
    setIsBookmarked(!isBookmarked);
    onBookmarkChanged?.(contest.id, !isBookmarked);
  });

  const toggleApplied = (e) => run(e, async () => {
    if (isApplied) await applicationApi.removeApplication(contest.id);
    else await applicationApi.addApplication(contest.id);
    setIsApplied(!isApplied);
    onApplicationChanged?.(contest.id, !isApplied);
  });

  const toggleHidden = (e) => run(e, async () => {
    if (contest.is_hidden) await hiddenApi.unhide(contest.id);
    else await hiddenApi.hide(contest.id);
    onHiddenChanged?.(contest.id, !contest.is_hidden);
  });

  const sources = contest.sources || [{ name: contest.source, url: contest.source_url }];

  return (
    <div
      onClick={() => onSelect && onSelect(contest)}
      className={`bg-white rounded-2xl border p-4 sm:p-5 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between group ${
        isApplied ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200/80 hover:border-blue-300'
      } ${contest.is_archived || contest.dday < 0 ? 'opacity-80' : ''}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <DDayBadge dday={contest.dday} />
            {contest.is_new && (
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-200">NEW</span>
            )}
            {contest.kind === '대외활동' && (
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">대외활동</span>
            )}
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
              {contest.category}
            </span>
            {isApplied && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                접수완료
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onHiddenChanged && !isBookmarked && !isApplied && (
              <button
                onClick={toggleHidden}
                disabled={busy}
                className="p-1.5 rounded-lg border border-transparent text-slate-300 hover:text-slate-600 hover:border-slate-200 transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100"
                title={contest.is_hidden ? '다시 보이기' : '관심 없음 (목록에서 숨기기)'}
              >
                {contest.is_hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={toggleApplied}
              disabled={busy}
              className={`p-1.5 rounded-lg border transition-all ${
                isApplied
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
                  : 'border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50/50'
              }`}
              title={isApplied ? '접수 완료 해제' : '접수 완료 표시'}
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
            <button
              onClick={toggleBookmark}
              disabled={busy}
              className={`p-1.5 rounded-lg border transition-all ${
                isBookmarked
                  ? 'bg-amber-50 border-amber-300 text-amber-500'
                  : 'border-slate-200 text-slate-400 hover:text-amber-500 hover:bg-amber-50/50'
              }`}
              title={isBookmarked ? '북마크 해제' : '북마크'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <h3 className="font-bold text-slate-900 text-[15px] leading-snug group-hover:text-blue-600 transition-colors line-clamp-2 mb-2">
          {contest.title}
        </h3>

        <div className="space-y-1.5 text-xs text-slate-500 mb-3">
          {contest.organizer && (
            <div className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{contest.organizer}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              마감 {contest.end_date || '미확인'}
              {contest.date_unverified && <span className="text-amber-600"> (원문 확인)</span>}
            </span>
          </div>
          {contest.prize && (
            <div className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{contest.prize}</span>
            </div>
          )}
        </div>

        {contest.matched_reasons && contest.matched_reasons.length > 0 && (
          <div className="mb-3 flex items-center gap-1 flex-wrap">
            <Sparkles className="w-3 h-3 text-blue-600" />
            {contest.matched_reasons.slice(0, 4).map((r) => (
              <span key={r} className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100 font-medium">
                {r}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
        <SourceLinks sources={sources} compact />
        <a
          href={sources[0]?.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800 shrink-0"
        >
          <span>원문</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};

export default ContestCard;
