import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Bookmark, ArrowRight, ArrowUpRight, Search, Trash2, Save } from 'lucide-react';
import { applicationApi, calcDday } from '../services/api';
import ContestDetailModal from '../components/common/ContestDetailModal';
import DDayBadge from '../components/common/DDayBadge';

// 접수한 공모전 포스터 (없거나 못 불러오면 분야 글자를 넣은 빈 칸)
const Poster = ({ contest }) => {
  const [failed, setFailed] = useState(false);
  const show = contest.thumbnail_url && !failed;
  return (
    <div className="w-16 sm:w-[72px] aspect-[3/4] shrink-0 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200/80 flex items-center justify-center">
      {show ? (
        <img
          src={contest.thumbnail_url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span className="text-[11px] font-medium text-zinc-400 px-1 text-center break-all">{contest.category || '공모전'}</span>
      )}
    </div>
  );
};

const ApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | active | closed
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContest, setSelectedContest] = useState(null);
  const [memoDrafts, setMemoDrafts] = useState({});
  const [savedMemoId, setSavedMemoId] = useState(null);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const data = await applicationApi.getApplications();
      const list = Array.isArray(data) ? data : [];
      setApplications(list);
      const drafts = {};
      list.forEach((item) => {
        drafts[item.id] = item.application_memo || '';
      });
      setMemoDrafts(drafts);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleSaveMemo = async (e, contestId) => {
    e.stopPropagation();
    try {
      await applicationApi.updateMemo(contestId, memoDrafts[contestId] || '');
      setSavedMemoId(contestId);
      setTimeout(() => setSavedMemoId(null), 2000);
      fetchApplications();
    } catch (err) {
      alert('메모 저장 실패: ' + err.message);
    }
  };

  const handleRemoveApplication = async (e, contestId) => {
    e.stopPropagation();
    try {
      await applicationApi.removeApplication(contestId);
      fetchApplications();
    } catch (err) {
      alert('접수 취소 실패: ' + err.message);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '날짜 정보 없음';
    try {
      return new Date(iso).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const activeCount = applications.filter((c) => (c.dday ?? 0) >= 0).length;
  const closedCount = applications.filter((c) => (c.dday ?? 0) < 0).length;

  const filteredApps = applications.filter((c) => {
    if (filter === 'active' && (c.dday ?? 0) < 0) return false;
    if (filter === 'closed' && (c.dday ?? 0) >= 0) return false;
    if (searchQuery.trim()) {
      const kw = searchQuery.toLowerCase().trim();
      const hay = `${c.title || ''} ${c.organizer || ''} ${c.application_memo || ''}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  const summary = [
    { label: '총 접수 완료', value: applications.length },
    { label: '결과 대기', value: applications.filter((c) => (c.result || 'pending') === 'pending').length },
    { label: '입상', value: applications.filter((c) => c.result === 'won').length },
  ];

  // 발표일·결과는 바꾸는 즉시 저장하고 목록에도 바로 반영
  const handleResult = async (id, patch) => {
    await applicationApi.updateResult(id, patch);
    setApplications((list) => list.map((c) => (c.id === id
      ? { ...c, ...patch, announce_dday: 'announce_date' in patch ? (patch.announce_date ? calcDday(patch.announce_date) : null) : c.announce_dday }
      : c)));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">접수 완료</h1>
          <p className="page-desc">신청·접수를 마친 공모전과 지원 메모를 모아 봐요.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/bookmarks" className="btn btn-secondary">
            <Bookmark className="w-4 h-4 text-zinc-400" strokeWidth={1.75} />
            북마크 보기
          </Link>
          <Link to="/contests" className="btn btn-primary">
            공모전 더 찾기
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      {/* 요약: 한 줄 바 */}
      <div className="card grid grid-cols-3 divide-x divide-zinc-100">
        {summary.map((m) => (
          <div key={m.label} className="px-4 sm:px-5 py-4">
            <p className="text-xs text-zinc-500">{m.label}</p>
            <p className="mt-1 text-[22px] font-semibold tracking-snug text-zinc-900 num">
              {m.value.toLocaleString()}<span className="ml-0.5 text-sm font-medium text-zinc-400">개</span>
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="segment num">
          {[
            { key: 'all', label: `전체 ${applications.length}` },
            { key: 'active', label: `진행 중 ${activeCount}` },
            { key: 'closed', label: `마감 ${closedCount}` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`segment-item ${filter === tab.key ? 'segment-item-active' : ''}`}
              aria-pressed={filter === tab.key}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
          <input
            type="text"
            placeholder="공모전 이름, 메모 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-9"
            aria-label="접수 내역 검색"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--grid-gap)]">
          {[1, 2, 3].map((n) => <div key={n} className="skeleton h-48" />)}
        </div>
      ) : filteredApps.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--grid-gap)]">
          {filteredApps.map((contest) => (
            <article
              key={contest.id}
              onClick={() => setSelectedContest(contest)}
              className="card card-hover p-5 cursor-pointer flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {contest.result === 'won' ? (
                    <span className="badge bg-emerald-600 text-[#fff]">입상</span>
                  ) : contest.result === 'lost' ? (
                    <span className="badge badge-neutral">미선정</span>
                  ) : contest.announce_dday !== null && contest.announce_dday !== undefined && contest.announce_dday >= 0 ? (
                    <span className={`badge num ${contest.announce_dday <= 3 ? 'bg-accent-100 text-accent-700' : 'badge-outline'}`}>
                      발표 {contest.announce_dday === 0 ? '오늘' : `D-${contest.announce_dday}`}
                    </span>
                  ) : (
                    <DDayBadge dday={contest.dday} />
                  )}
                  {contest.category && <span className="badge badge-neutral">{contest.category}</span>}
                </div>
                <button
                  onClick={(e) => handleRemoveApplication(e, contest.id)}
                  className="icon-btn -mr-1.5 hover:text-rose-600 hover:bg-rose-50"
                  title="접수 완료 표시 해제"
                  aria-label="접수 완료 표시 해제"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex gap-3.5">
                <Poster contest={contest} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-zinc-900 text-[15px] leading-[1.45] tracking-snug line-clamp-3">{contest.title}</h3>
                  {contest.organizer && <p className="mt-1 text-[13px] text-zinc-500 truncate">{contest.organizer}</p>}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px] num">
                <div>
                  <dt className="text-xs text-zinc-400">마감</dt>
                  <dd className="text-zinc-700 mt-0.5">{contest.end_date ? `${contest.end_date.replace(/-/g, '.')}${contest.end_time ? ` ${contest.end_time}` : ''}` : '미확인'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-400">접수한 날</dt>
                  <dd className="text-emerald-700 font-medium mt-0.5">{formatDate(contest.applied_at)}</dd>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <dt className="text-xs text-zinc-400">발표일</dt>
                  <dd className="mt-0.5">
                    <input
                      type="date"
                      value={contest.announce_date || ''}
                      onChange={(e) => handleResult(contest.id, { announce_date: e.target.value || null })}
                      className="input h-8 px-2 text-xs w-full num"
                      aria-label="발표 예정일"
                    />
                  </dd>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <dt className="text-xs text-zinc-400">결과</dt>
                  <dd className="mt-0.5">
                    <select
                      value={contest.result || 'pending'}
                      onChange={(e) => handleResult(contest.id, { result: e.target.value })}
                      className="input h-8 px-2 text-xs w-full"
                      aria-label="결과"
                    >
                      <option value="pending">결과 대기</option>
                      <option value="won">입상</option>
                      <option value="lost">미선정</option>
                    </select>
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-4" onClick={(e) => e.stopPropagation()}>
                <div className="pt-3 border-t border-zinc-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={memoDrafts[contest.id] ?? ''}
                      onChange={(e) => setMemoDrafts({ ...memoDrafts, [contest.id]: e.target.value })}
                      placeholder="지원 메모 (팀명, 제출 파일 등)"
                      className="input h-8 text-xs bg-zinc-50 focus:bg-white"
                    />
                    <button onClick={(e) => handleSaveMemo(e, contest.id)} className="btn btn-secondary btn-sm shrink-0">
                      <Save className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {savedMemoId === contest.id ? '저장됨' : '저장'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 truncate">{contest.sources?.map((x) => x.name).join(' · ') || contest.source}</span>
                    <a
                      href={contest.sources?.[0]?.url || contest.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-zinc-500 hover:text-zinc-900 shrink-0"
                    >
                      원문
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card px-6 py-14 text-center">
          <CircleCheck className="w-6 h-6 text-zinc-300 mx-auto mb-4" strokeWidth={1.75} />
          <h3 className="text-[15px] font-semibold text-zinc-900">
            {applications.length === 0 ? '아직 접수 완료로 표시한 공모전이 없어요' : '조건에 맞는 접수 내역이 없어요'}
          </h3>
          <p className="text-[13px] text-zinc-500 mt-1">
            공모전 카드나 상세 화면에서 [접수 완료 표시]를 누르면 지원 내역과 메모를 여기서 관리할 수 있어요.
          </p>
          <div className="flex items-center justify-center gap-2 mt-5">
            <Link to="/bookmarks" className="btn btn-secondary">내 북마크</Link>
            <Link to="/contests" className="btn btn-primary">
              공모전 탐색하기
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      )}

      <ContestDetailModal
        contest={selectedContest}
        isOpen={!!selectedContest}
        onClose={() => setSelectedContest(null)}
        onBookmarkChanged={fetchApplications}
        onApplicationChanged={fetchApplications}
      />
    </div>
  );
};

export default ApplicationsPage;
