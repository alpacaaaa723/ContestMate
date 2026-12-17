import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight, Bookmark, CircleCheck, Save } from 'lucide-react';
import DDayBadge from './DDayBadge';
import SourceLinks from './SourceLinks';
import { bookmarkApi, applicationApi } from '../../services/api';
import { matchTags } from '../../utils/matchTags';
import { RiskSection } from './RiskFlags';
import Checklist from './Checklist';

const RESULTS = [
  ['pending', '결과 대기'],
  ['won', '입상'],
  ['lost', '미선정'],
];

const ContestDetailModal = ({ contest, isOpen, onClose, onBookmarkChanged, onApplicationChanged, onChecklistChanged }) => {
  const [isBookmarked, setIsBookmarked] = useState(Boolean(contest?.is_bookmarked));
  const [isApplied, setIsApplied] = useState(Boolean(contest?.is_applied));
  const [appliedAt, setAppliedAt] = useState(contest?.applied_at || null);
  const [memo, setMemo] = useState(contest?.application_memo || '');
  const [memoSaved, setMemoSaved] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [appLoading, setAppLoading] = useState(false);
  const [announceDate, setAnnounceDate] = useState(contest?.announce_date || '');
  const [result, setResult] = useState(contest?.result || 'pending');

  useEffect(() => {
    setIsBookmarked(Boolean(contest?.is_bookmarked));
    setIsApplied(Boolean(contest?.is_applied));
    setAppliedAt(contest?.applied_at || null);
    setMemo(contest?.application_memo || '');
    setMemoSaved(false);
    setAnnounceDate(contest?.announce_date || '');
    setResult(contest?.result || 'pending');
  }, [contest?.announce_date, contest?.result, contest?.is_bookmarked, contest?.is_applied, contest?.applied_at, contest?.application_memo, contest?.id]);

  if (!isOpen || !contest) return null;

  const handleToggleBookmark = async () => {
    if (bookmarkLoading || !contest?.id) return;
    try {
      setBookmarkLoading(true);
      if (isBookmarked) {
        await bookmarkApi.removeBookmark(contest.id);
        setIsBookmarked(false);
        if (onBookmarkChanged) onBookmarkChanged(contest.id, false);
      } else {
        await bookmarkApi.addBookmark(contest.id);
        setIsBookmarked(true);
        if (onBookmarkChanged) onBookmarkChanged(contest.id, true);
      }
    } catch (e) {
      alert('북마크 변경 실패: ' + e.message);
    } finally {
      setBookmarkLoading(false);
    }
  };

  const handleToggleApplication = async () => {
    if (appLoading || !contest?.id) return;
    try {
      setAppLoading(true);
      if (isApplied) {
        await applicationApi.removeApplication(contest.id);
        setIsApplied(false);
        setAppliedAt(null);
        if (onApplicationChanged) onApplicationChanged(contest.id, false);
      } else {
        const res = await applicationApi.addApplication(contest.id, memo);
        setIsApplied(true);
        setAppliedAt(res.applied_at || new Date().toISOString());
        if (onApplicationChanged) onApplicationChanged(contest.id, true);
      }
    } catch (e) {
      alert('접수 상태 변경 실패: ' + e.message);
    } finally {
      setAppLoading(false);
    }
  };

  const handleSaveMemo = async () => {
    if (!contest?.id) return;
    try {
      await applicationApi.updateMemo(contest.id, memo);
      setMemoSaved(true);
      setTimeout(() => setMemoSaved(false), 2000);
      if (onApplicationChanged) onApplicationChanged(contest.id, true);
    } catch (e) {
      alert('메모 저장 실패: ' + e.message);
    }
  };

  // 발표일·결과는 바꾸는 즉시 저장
  const saveResult = async (patch) => {
    if (!contest?.id) return;
    if ('announce_date' in patch) setAnnounceDate(patch.announce_date || '');
    if ('result' in patch) setResult(patch.result);
    await applicationApi.updateResult(contest.id, patch);
    if (onApplicationChanged) onApplicationChanged(contest.id, true);
  };

  const formatAppliedDate = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const sources = contest.sources || [{ name: contest.source, url: contest.source_url }];
  const tags = matchTags(contest, 6);
  const facts = [
    { label: '주최', value: contest.organizer || '원문 확인' },
    {
      label: '접수 기간',
      value: contest.end_date
        ? `${contest.start_date ? `${contest.start_date.replace(/-/g, '.')} ~ ` : '~ '}${contest.end_date.replace(/-/g, '.')}${contest.end_time ? ` ${contest.end_time}` : ''}`
        : '원문에서 확인',
    },
    { label: '참가 대상', value: contest.target_type || '원문 확인' },
    { label: '시상', value: contest.prize || '원문 확인', strong: Boolean(contest.prize) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40 animate-fadeIn"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={contest.title}
        className="bg-white w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-pop animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 머리 */}
        <div className="px-6 pt-6 pb-5 flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur z-10 border-b border-zinc-100">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-2.5 flex-wrap">
              <DDayBadge dday={contest.dday} />
              {isApplied && (
                <span className="badge bg-emerald-50 text-emerald-700">
                  <CircleCheck className="w-3 h-3" strokeWidth={1.75} />
                  접수 완료
                </span>
              )}
              {contest.kind && <span className="badge badge-outline">{contest.kind}</span>}
              {contest.category && <span className="badge badge-neutral">{contest.category}</span>}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-900 leading-snug tracking-snug">{contest.title}</h2>
          </div>
          <button onClick={onClose} aria-label="닫기" className="icon-btn -mr-2 -mt-1 shrink-0">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* 본문 */}
        <div className="px-6 py-6 space-y-7 text-sm text-zinc-600">
          {isApplied && (
            <div className="rounded-xl bg-emerald-50/60 ring-1 ring-inset ring-emerald-100 p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-[13px] font-semibold text-emerald-800">접수를 마친 공모전이에요</p>
                {appliedAt && <span className="text-xs text-emerald-700 num">{formatAppliedDate(appliedAt)} 접수</span>}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="지원 메모 (팀명, 제출한 파일명, 아이디 등)"
                  className="input flex-1"
                />
                <button onClick={handleSaveMemo} className="btn btn-primary shrink-0">
                  <Save className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {memoSaved ? '저장됨' : '메모 저장'}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-emerald-800 shrink-0">
                  발표일
                  <input
                    type="date"
                    value={announceDate}
                    onChange={(e) => saveResult({ announce_date: e.target.value || null })}
                    className="input h-9 w-40 num"
                    aria-label="발표 예정일"
                  />
                </label>
                <div className="flex gap-1" role="group" aria-label="결과">
                  {RESULTS.map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => saveResult({ result: v })}
                      aria-pressed={result === v}
                      className={`btn btn-sm ${result === v
                        ? v === 'won' ? 'bg-emerald-600 text-[#fff] hover:bg-emerald-700' : v === 'lost' ? 'bg-zinc-600 text-[#fff] hover:bg-zinc-700' : 'bg-zinc-900 text-[#fff] hover:bg-zinc-800'
                        : 'btn-secondary'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <RiskSection flags={contest.flags} />

          {/* 핵심 정보 */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {facts.map((f) => (
              <div key={f.label} className="min-w-0">
                <dt className="text-xs text-zinc-400">{f.label}</dt>
                <dd className={`mt-0.5 text-[14px] num break-words ${f.strong ? 'font-semibold text-zinc-900' : 'text-zinc-800'}`}>{f.value}</dd>
              </div>
            ))}
          </dl>

          {(contest.is_archived || contest.date_unverified) && (
            <p className="px-3.5 py-2.5 rounded-lg bg-amber-50 text-xs text-amber-800">
              {contest.is_archived
                ? '현재 수집 목록에서는 빠진 공모전이에요(마감 등). 저장해 둔 정보로 보여 주고 있어요.'
                : '예전 버전에서 가져온 정보라 마감일이 정확하지 않을 수 있어요. 원문에서 확인해 주세요.'}
            </p>
          )}

          {/* 올라온 사이트 */}
          <section>
            <h3 className="text-[13px] font-semibold text-zinc-900 mb-2.5">
              올라온 사이트
              {sources.length > 1 && <span className="ml-1.5 font-normal text-zinc-400 num">{sources.length}곳 · 같은 공모전</span>}
            </h3>
            <SourceLinks sources={sources} />
            {contest.homepage_url && (
              <a
                href={contest.homepage_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 mt-3 text-[13px] font-medium text-zinc-600 hover:text-zinc-900 underline underline-offset-4 decoration-zinc-300"
              >
                주최 측 공고 페이지
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </a>
            )}
          </section>

          {isBookmarked && <Checklist contestId={contest.id} onChange={onChecklistChanged} />}

          {contest.description && (
            <section>
              <h3 className="text-[13px] font-semibold text-zinc-900 mb-2.5">요약</h3>
              <p className="leading-relaxed whitespace-pre-line text-zinc-600 text-[13px]">{contest.description}</p>
            </section>
          )}

          {tags.length > 0 && (
            <section>
              <h3 className="text-[13px] font-semibold text-zinc-900 mb-2.5">내 맞춤 설정과 맞는 점</h3>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => <span key={t} className="badge badge-match">{t}</span>)}
              </div>
            </section>
          )}
        </div>

        {/* 하단 동작 */}
        <div className="px-6 py-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 sticky bottom-0 bg-white">
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleBookmark}
              disabled={bookmarkLoading}
              className="btn btn-secondary"
              aria-pressed={isBookmarked}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-zinc-900' : 'text-zinc-400'}`} strokeWidth={1.75} />
              {isBookmarked ? '북마크됨' : '북마크'}
            </button>
            <button
              onClick={handleToggleApplication}
              disabled={appLoading}
              className={`btn ${isApplied ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'btn-secondary'}`}
              aria-pressed={isApplied}
            >
              <CircleCheck className={`w-4 h-4 ${isApplied ? '' : 'text-zinc-400'}`} strokeWidth={1.75} />
              {isApplied ? '접수 완료됨' : '접수 완료 표시'}
            </button>
          </div>
          <a
            href={sources[0]?.url || contest.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            원문 공고 보기
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default ContestDetailModal;
