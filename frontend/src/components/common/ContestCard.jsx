import React, { useState, useEffect } from 'react';
import { Bookmark, ArrowUpRight, CircleCheck, EyeOff, Eye } from 'lucide-react';
import DDayBadge, { ddayTone } from './DDayBadge';
import { SourcePopover, SOURCE_DOT } from './SourceLinks';
import { bookmarkApi, applicationApi, hiddenApi, checklistApi } from '../../services/api';
import { RiskBadges } from './RiskFlags';
import { matchTags } from '../../utils/matchTags';
import { useContestLayout } from './ContestGrid';

const ICON = { strokeWidth: 1.75 };

const ContestCard = ({ contest, onSelect, onBookmarkChanged, onApplicationChanged, onHiddenChanged }) => {
  const [isBookmarked, setIsBookmarked] = useState(Boolean(contest.is_bookmarked));
  const [isApplied, setIsApplied] = useState(Boolean(contest.is_applied));
  const [busy, setBusy] = useState(false);
  const layout = useContestLayout();
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [contest.thumbnail_url]);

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

  const actionButtons = (
    <>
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
    </>
  );

  const deadline = contest.end_date ? `${contest.end_date.replace(/-/g, '.')}${contest.end_time ? ` ${contest.end_time}` : ''}` : '미확인';
  // 북마크한 공모전만 제출 체크리스트 진행도 표시 (손댄 적 있을 때만)
  const progress = isBookmarked ? checklistApi.progress(contest.id) : null;
  const progressBadge = progress && (
    <span className={`badge ${progress.done === progress.total ? 'bg-emerald-50 text-emerald-700' : 'badge-neutral'} num`} title="제출 체크리스트">
      체크 {progress.done}/{progress.total}
    </span>
  );

  // ── 포스터 보기: 세로(3:4) 포스터 + 아래 제목 (유튜브 썸네일처럼) ──
  if (layout === 'poster') {
    const showImg = contest.thumbnail_url && !imgFailed;
    const tone = ddayTone(contest.dday);
    const urgent = contest.dday !== null && contest.dday !== undefined && contest.dday >= 0 && contest.dday <= 3;
    // 포스터 위에 얹는 글자·버튼은 테마와 상관없이 어두운 반투명 바탕 + 흰 글자
    const overlayBtn = 'w-8 h-8 rounded-full flex items-center justify-center bg-black/50 text-[#fff] backdrop-blur-sm hover:bg-black/70 transition';
    return (
      <article
        onClick={() => onSelect && onSelect(contest)}
        className={`group min-w-0 cursor-pointer snap-start ${faded ? 'opacity-70' : ''}`}
      >
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-100 border-zinc-200/80 border-[length:var(--card-bw)] shadow-[var(--card-shadow)]">
          {showImg ? (
            <img
              src={contest.thumbnail_url}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            // 포스터가 없을 때: 단색 바탕에 제목을 크게
            <div className="w-full h-full p-3 sm:p-4 flex flex-col gap-3">
              <span className="badge bg-white text-zinc-600 self-start">{contest.category || contest.kind || '공모전'}</span>
              <p
                className="text-[15px] sm:text-[17px] font-bold text-zinc-800 leading-snug tracking-snug line-clamp-6 break-all"
                style={{ fontFamily: 'var(--font-head)' }}
              >
                {contest.title}
              </p>
            </div>
          )}

          {/* 왼쪽 위: 접수 완료·대외활동·NEW */}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1 pr-20">
            {isApplied && <span className="badge bg-[#059669] text-[#fff]">접수 완료</span>}
            {contest.is_new && <span className="badge bg-[#E11D48] text-[#fff] font-semibold">NEW</span>}
            {contest.kind === '대외활동' && <span className="badge bg-black/55 text-[#fff]">대외활동</span>}
          </div>

          {/* 오른쪽 위: 접수 완료·북마크 (휴대폰은 늘 보이고, PC는 올렸을 때·켜져 있을 때) */}
          <div className="absolute top-2 right-2 flex gap-1">
            <button
              onClick={toggleApplied}
              disabled={busy}
              className={`${overlayBtn} ${isApplied ? '!bg-[#059669]' : 'md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'}`}
              title={isApplied ? '접수 완료 해제' : '접수 완료 표시'}
              aria-label={isApplied ? '접수 완료 해제' : '접수 완료 표시'}
              aria-pressed={isApplied}
            >
              <CircleCheck className="w-4 h-4" {...ICON} />
            </button>
            <button
              onClick={toggleBookmark}
              disabled={busy}
              className={`${overlayBtn} ${isBookmarked ? '' : 'md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100'}`}
              title={isBookmarked ? '북마크 해제' : '북마크'}
              aria-label={isBookmarked ? '북마크 해제' : '북마크'}
              aria-pressed={isBookmarked}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} {...ICON} />
            </button>
          </div>

          {/* 오른쪽 아래: D-day (영상 길이 자리) */}
          <span
            className={`absolute bottom-2 right-2 inline-flex items-center h-[22px] px-2 rounded-md text-[11px] font-semibold num text-[#fff] ${
              urgent ? 'bg-[#E11D48]' : 'bg-black/75'
            }`}
          >
            {tone.label}
          </span>
        </div>

        {/* 아래: 출처 점(채널 자리) + 제목·주최·상금/마감 */}
        <div className="pt-2.5 flex gap-2.5">
          <span
            className={`hidden sm:flex w-7 h-7 shrink-0 rounded-full items-center justify-center text-[11px] font-bold text-[#fff] ${SOURCE_DOT[sources[0]?.name] || 'bg-zinc-400'}`}
            title={sources.map((x) => x.name).join(', ')}
            aria-hidden
          >
            {(sources[0]?.name || '?').slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-semibold text-zinc-900 leading-snug tracking-snug line-clamp-2">{contest.title}</h3>
            {contest.organizer && <p className="mt-1 text-[12px] text-zinc-500 truncate">{contest.organizer}</p>}
            <p className="text-[12px] text-zinc-500 truncate num">
              {contest.prize && <span className="font-semibold text-zinc-700">{contest.prize}</span>}
              {contest.prize && <span className="text-zinc-300"> · </span>}
              마감 {deadline}
            </p>
            {((contest.flags || []).length > 0 || progressBadge) && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {progressBadge}
                <RiskBadges flags={contest.flags} max={1} />
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  // ── 목록 보기: 한 줄 ──
  if (layout === 'list') {
    return (
      <article
        onClick={() => onSelect && onSelect(contest)}
        className={`group flex items-center gap-3 sm:gap-4 px-4 py-3 cursor-pointer transition-colors hover:bg-zinc-50 ${faded ? 'opacity-70' : ''}`}
      >
        <div className="hidden sm:flex w-[76px] shrink-0">
          <DDayBadge dday={contest.dday} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-1 sm:hidden">
            <DDayBadge dday={contest.dday} />
            {isApplied && <span className="badge bg-emerald-50 text-emerald-700">접수 완료</span>}
          </div>
          <h3 className="flex items-center gap-1.5 min-w-0 text-[14px] font-semibold text-zinc-900 tracking-snug">
            <span className="truncate">{contest.title}</span>
            {contest.is_new && <span className="shrink-0 text-[10px] font-semibold text-rose-500 tracking-wide">NEW</span>}
            {isApplied && <span className="hidden sm:inline-flex badge bg-emerald-50 text-emerald-700 shrink-0">접수 완료</span>}
            {progressBadge && <span className="hidden sm:inline-flex shrink-0">{progressBadge}</span>}
            {(contest.flags || []).length > 0 && <span className="hidden sm:inline-flex shrink-0"><RiskBadges flags={contest.flags} max={1} /></span>}
          </h3>
          <p className="mt-0.5 text-[12px] text-zinc-500 truncate">
            {contest.organizer || contest.category}
            <span className="md:hidden num">
              <span className="text-zinc-300"> · </span>마감 {deadline}
              {contest.prize && <><span className="text-zinc-300"> · </span>{contest.prize}</>}
            </span>
          </p>
        </div>

        <div className="hidden lg:flex w-36 shrink-0 items-center gap-1 overflow-hidden">
          {tags.length > 0 ? (
            <span className="badge badge-match truncate" title="맞춤 설정과 일치">{tags[0]}</span>
          ) : contest.category ? (
            <span className="badge badge-neutral truncate">{contest.category}</span>
          ) : null}
        </div>
        <div className="hidden md:block w-28 shrink-0 text-[13px] font-semibold text-zinc-900 truncate num">
          {contest.prize || <span className="font-normal text-zinc-300">-</span>}
        </div>
        <div className="hidden md:block w-[84px] shrink-0 text-[13px] text-zinc-600 num">
          {deadline}
          {contest.date_unverified && <span className="block text-[11px] text-amber-700">원문 확인</span>}
        </div>

        <div className="flex items-center shrink-0 -mr-1.5">
          {actionButtons}
          <a
            href={sources[0]?.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="icon-btn hidden sm:inline-flex"
            title="원문 보기"
            aria-label="원문 보기"
          >
            <ArrowUpRight className="w-4 h-4" {...ICON} />
          </a>
        </div>
      </article>
    );
  }

  // ── 카드 보기 ──
  return (
    <article
      onClick={() => onSelect && onSelect(contest)}
      className={`group relative bg-white rounded-2xl border-[length:var(--card-bw)] shadow-[var(--card-shadow)] p-[var(--card-pad)] flex flex-col cursor-pointer transition-[border-color,box-shadow] duration-150 hover:shadow-sm ${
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
          {actionButtons}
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
            {deadline}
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

      {((contest.flags || []).length > 0 || progressBadge) && (
        <div className="mt-2 flex items-center gap-1.5 flex-wrap">
          {progressBadge}
          <RiskBadges flags={contest.flags} />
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
