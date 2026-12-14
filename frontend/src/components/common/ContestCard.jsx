import React, { useState, useEffect } from 'react';
import { Bookmark, ArrowUpRight, CircleCheck, EyeOff, Eye } from 'lucide-react';
import DDayBadge from './DDayBadge';
import { SourcePopover } from './SourceLinks';
import { bookmarkApi, applicationApi, hiddenApi } from '../../services/api';
import { matchTags } from '../../utils/matchTags';

const ICON = { strokeWidth: 1.75 };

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
  const tags = matchTags(contest);
  const faded = contest.is_archived || contest.dday < 0;

  return (
    <article
      onClick={() => onSelect && onSelect(contest)}
      className={`group relative bg-white rounded-2xl border p-5 flex flex-col cursor-pointer transition-[border-color,box-shadow] duration-150 hover:shadow-sm ${
        isApplied ? 'border-emerald-200 hover:border-emerald-300' : 'border-zinc-200/80 hover:border-zinc-300'
      } ${faded ? 'opacity-70' : ''}`}
    >
      {/* 상단: 상태 뱃지 + 동작 */}
      <div className="flex items-center justify-between gap-2 mb-3 min-h-8">
        <div className="flex items-center gap-1.5 flex-wrap">
          <DDayBadge dday={contest.dday} />
          {isApplied && (
            <span className="badge bg-emerald-50 text-emerald-700">
              <CircleCheck className="w-3 h-3" {...ICON} />
              접수 완료
            </span>
          )}
          {contest.kind === '대외활동' && <span className="badge badge-outline">대외활동</span>}
          {contest.is_new && <span className="text-[11px] font-semibold text-rose-500 tracking-wide">NEW</span>}
        </div>

        <div className="flex items-center -mr-1.5 shrink-0">
          {onHiddenChanged && !isBookmarked && !isApplied && (
            <button
              onClick={toggleHidden}
              disabled={busy}
              className="icon-btn text-zinc-300 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
              title={contest.is_hidden ? '다시 보이기' : '관심 없음 (목록에서 숨기기)'}
              aria-label={contest.is_hidden ? '다시 보이기' : '관심 없음'}
            >
              {contest.is_hidden ? <Eye className="w-4 h-4" {...ICON} /> : <EyeOff className="w-4 h-4" {...ICON} />}
            </button>
          )}
          <button
            onClick={toggleApplied}
            disabled={busy}
            className={`icon-btn ${isApplied ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50' : ''}`}
            title={isApplied ? '접수 완료 해제' : '접수 완료 표시'}
            aria-label={isApplied ? '접수 완료 해제' : '접수 완료 표시'}
            aria-pressed={isApplied}
          >
            <CircleCheck className="w-[18px] h-[18px]" {...ICON} />
          </button>
          <button
            onClick={toggleBookmark}
            disabled={busy}
            className={`icon-btn ${isBookmarked ? 'text-zinc-900 hover:text-zinc-900' : ''}`}
            title={isBookmarked ? '북마크 해제' : '북마크'}
            aria-label={isBookmarked ? '북마크 해제' : '북마크'}
            aria-pressed={isBookmarked}
          >
            <Bookmark className={`w-[18px] h-[18px] ${isBookmarked ? 'fill-current' : ''}`} {...ICON} />
          </button>
        </div>
      </div>

      {/* 제목 · 주최 */}
      <h3 className="font-semibold text-zinc-900 text-[15px] leading-[1.45] tracking-snug line-clamp-2">
        {contest.title}
      </h3>
      {contest.organizer && (
        <p className="mt-1 text-[13px] text-zinc-500 truncate">{contest.organizer}</p>
      )}

      {/* 핵심 정보: 상금 강조, 마감일 */}
      <dl className="mt-4 space-y-1.5 text-[13px]">
        {contest.prize && (
          <div className="flex items-baseline gap-3">
            <dt className="w-8 shrink-0 text-zinc-400">상금</dt>
            <dd className="font-semibold text-zinc-900 truncate num">{contest.prize}</dd>
          </div>
        )}
        <div className="flex items-baseline gap-3">
          <dt className="w-8 shrink-0 text-zinc-400">마감</dt>
          <dd className="text-zinc-700 num">
            {contest.end_date ? contest.end_date.replace(/-/g, '.') : '미확인'}
            {contest.date_unverified && <span className="text-amber-700"> · 원문 확인</span>}
          </dd>
        </div>
      </dl>

      {/* 분야 태그 / 맞춤 이유 (스타일 구분) */}
      {(contest.category || tags.length > 0) && (
        <div className="mt-4 flex items-center gap-1.5 flex-wrap">
          {contest.category && <span className="badge badge-neutral">{contest.category}</span>}
          {tags.length > 0 && (
            <>
              {contest.category && <span className="w-px h-3 bg-zinc-200 mx-0.5" aria-hidden />}
              {tags.map((t) => (
                <span key={t} className="badge badge-match" title="맞춤 설정과 일치">
                  {t}
                </span>
              ))}
            </>
          )}
        </div>
      )}

      {/* 하단: 출처(팝오버) · 원문 */}
      <div className="mt-auto pt-4">
        <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
          <SourcePopover sources={sources} />
          <a
            href={sources[0]?.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 shrink-0 transition-colors"
          >
            원문
            <ArrowUpRight className="w-3.5 h-3.5" {...ICON} />
          </a>
        </div>
      </div>
    </article>
  );
};

export default ContestCard;
