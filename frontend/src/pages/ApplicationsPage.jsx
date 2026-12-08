import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Bookmark,
  ArrowRight,
  Search,
  Calendar,
  Building,
  ExternalLink,
  Trash2,
  Save,
  Clock
} from 'lucide-react';
import { applicationApi } from '../services/api';
import ContestDetailModal from '../components/common/ContestDetailModal';
import DDayBadge from '../components/common/DDayBadge';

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

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            지원 현황 트래커
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">신청 / 접수 완료 내역</h1>
          <p className="text-xs text-slate-500 mt-1">
            지금까지 <span className="font-bold text-emerald-600">{applications.length}개</span>의 공모전에 신청·접수를 완료했습니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/bookmarks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition shadow-sm"
          >
            <Bookmark className="w-4 h-4 text-amber-500" />
            <span>북마크 보기</span>
          </Link>
          <Link
            to="/contests"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition shadow-md shadow-emerald-500/20"
          >
            <span>공모전 더 찾기</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-400">총 접수 완료</p>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5">{applications.length}개</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-400">결과 대기 / 진행중</p>
          <p className="text-xl sm:text-2xl font-black text-blue-600 mt-0.5">{activeCount}개</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-slate-400">접수 기간 종료</p>
          <p className="text-xl sm:text-2xl font-black text-slate-700 mt-0.5">{closedCount}개</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { key: 'all', label: `전체 (${applications.length})` },
            { key: 'active', label: `진행중 (${activeCount})` },
            { key: 'closed', label: `마감됨 (${closedCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                filter === tab.key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="접수한 공모전, 메모 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredApps.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredApps.map((contest) => (
            <div
              key={contest.id}
              onClick={() => setSelectedContest(contest)}
              className="bg-white rounded-2xl border border-emerald-200/80 p-5 shadow-sm hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between space-y-4"
            >
              <div>
                {/* Top Tags */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      접수 완료
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                      {contest.category}
                    </span>
                    <DDayBadge dday={contest.dday} />
                  </div>

                  <button
                    onClick={(e) => handleRemoveApplication(e, contest.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="접수 완료 표시 해제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Title */}
                <h3 className="font-bold text-slate-900 text-base leading-snug mb-2 line-clamp-2 hover:text-emerald-700">
                  {contest.title}
                </h3>

                {/* Meta */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>{contest.organizer}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>마감: {contest.end_date || '미확인'}</span>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(contest.applied_at)} 접수</span>
                  </div>
                </div>
              </div>

              {/* Memo & Source Link */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={memoDrafts[contest.id] ?? ''}
                    onChange={(e) => setMemoDrafts({ ...memoDrafts, [contest.id]: e.target.value })}
                    placeholder="지원 메모 입력 (팀명, 제출 파일 등)"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    onClick={(e) => handleSaveMemo(e, contest.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition shrink-0"
                  >
                    <Save className="w-3 h-3" />
                    <span>{savedMemoId === contest.id ? '저장됨!' : '저장'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">{contest.sources?.map((x) => x.name).join(' · ') || contest.source}</span>
                  <a
                    href={contest.sources?.[0]?.url || contest.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800"
                  >
                    <span>원문 공고 확인</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {applications.length === 0
                ? '아직 신청/접수 완료로 표시한 공모전이 없습니다'
                : '조건에 맞는 접수 내역이 없습니다'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              공모전 카드나 상세 화면에서 [✓ 접수 완료] 버튼을 누르면 지원 내역과 메모를 한눈에 관리할 수 있습니다.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Link
              to="/bookmarks"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>내 북마크 확인하기</span>
            </Link>
            <Link
              to="/contests"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
            >
              <span>공모전 탐색하기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Detail Modal */}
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
