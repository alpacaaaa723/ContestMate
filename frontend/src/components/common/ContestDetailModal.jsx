import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Bookmark, Building, Calendar, Award, Users, Tag, CheckCircle2, Save } from 'lucide-react';
import DDayBadge from './DDayBadge';
import SourceLinks from './SourceLinks';
import { bookmarkApi, applicationApi } from '../../services/api';

const ContestDetailModal = ({ contest, isOpen, onClose, onBookmarkChanged, onApplicationChanged }) => {
  const [isBookmarked, setIsBookmarked] = useState(Boolean(contest?.is_bookmarked));
  const [isApplied, setIsApplied] = useState(Boolean(contest?.is_applied));
  const [appliedAt, setAppliedAt] = useState(contest?.applied_at || null);
  const [memo, setMemo] = useState(contest?.application_memo || '');
  const [memoSaved, setMemoSaved] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [appLoading, setAppLoading] = useState(false);

  useEffect(() => {
    setIsBookmarked(Boolean(contest?.is_bookmarked));
    setIsApplied(Boolean(contest?.is_applied));
    setAppliedAt(contest?.applied_at || null);
    setMemo(contest?.application_memo || '');
    setMemoSaved(false);
  }, [contest?.is_bookmarked, contest?.is_applied, contest?.applied_at, contest?.application_memo, contest?.id]);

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

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur z-10">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {contest.kind && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                  {contest.kind}
                </span>
              )}
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                {contest.category}
              </span>
              <DDayBadge dday={contest.dday} />
              {isApplied && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  접수 완료
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 leading-snug">
              {contest.title}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-sm text-slate-600">
          {/* Application Status & Memo Box */}
          {isApplied && (
            <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>신청 / 접수 완료된 공모전입니다</span>
                </div>
                {appliedAt && (
                  <span className="text-xs font-semibold text-emerald-700 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                    {formatAppliedDate(appliedAt)} 접수
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="지원 메모 (예: 팀명, 제출한 파일명, 아이디 등)"
                  className="flex-1 px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <button
                  onClick={handleSaveMemo}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{memoSaved ? '저장됨!' : '메모 저장'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Key Facts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white shadow-sm border border-slate-200 text-blue-600">
                <Building className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">주최기관</p>
                <p className="font-bold text-slate-800">{contest.organizer || '원문 확인'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white shadow-sm border border-slate-200 text-rose-600">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">접수 마감일</p>
                <p className="font-bold text-slate-800">
                  {contest.end_date || '원문에서 확인'}
                  {contest.start_date && contest.end_date && (
                    <span className="block text-[11px] font-medium text-slate-400">접수 {contest.start_date} ~ {contest.end_date}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white shadow-sm border border-slate-200 text-amber-600">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">참가 대상</p>
                <p className="font-bold text-slate-800">{contest.target_type || '원문 확인'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white shadow-sm border border-slate-200 text-emerald-600">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">시상 및 혜택</p>
                <p className="font-bold text-slate-800">{contest.prize || '원문 확인'}</p>
              </div>
            </div>
          </div>

          {(contest.is_archived || contest.date_unverified) && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {contest.is_archived
                ? '현재 수집 목록에서는 빠진 공모전이에요(마감 등). 저장해 둔 정보로 보여 주고 있어요.'
                : '예전 버전에서 가져온 정보라 마감일이 정확하지 않을 수 있어요. 원문에서 확인해 주세요.'}
            </div>
          )}

          {/* Sources */}
          <div>
            <h3 className="font-bold text-slate-900 mb-2">
              올라온 사이트 {contest.sources?.length > 1 && <span className="text-xs font-semibold text-slate-400">({contest.sources.length}곳 · 같은 공모전)</span>}
            </h3>
            <SourceLinks sources={contest.sources || [{ name: contest.source, url: contest.source_url }]} />
            {contest.homepage_url && (
              <a
                href={contest.homepage_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                주최 측 공고 페이지 <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Description */}
          {contest.description && (
            <div>
              <h3 className="font-bold text-slate-900 mb-2">요약</h3>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 leading-relaxed whitespace-pre-line text-slate-700 text-[13px]">
                {contest.description}
              </div>
            </div>
          )}

          {/* Matching Reasons */}
          {contest.matched_reasons && contest.matched_reasons.length > 0 && (
            <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4">
              <h3 className="font-bold text-blue-900 text-xs mb-2 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                사용자 맞춤 조건 일치 내역
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {contest.matched_reasons.map((r, i) => (
                  <span key={i} className="text-xs bg-white text-blue-700 px-2 py-1 rounded-lg border border-blue-200 font-semibold">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleToggleApplication}
              disabled={appLoading}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition shadow-sm ${
                isApplied
                  ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-500/20'
                  : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isApplied ? '접수 완료됨 ✓' : '접수 완료 표시'}</span>
            </button>

            <button
              onClick={handleToggleBookmark}
              disabled={bookmarkLoading}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition shadow-sm ${
                isBookmarked
                  ? 'bg-amber-50 border-amber-300 text-amber-700 shadow-amber-500/10'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
              <span>{isBookmarked ? '북마크 저장됨' : '북마크 추가'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              닫기
            </button>
            <a
              href={contest.sources?.[0]?.url || contest.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold hover:bg-blue-700 transition shadow-md shadow-blue-500/20"
            >
              <span>원문 공고 보기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContestDetailModal;
