import React, { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { calendarApi, contestApi, CATEGORIES } from '../services/api';
import ContestDetailModal from '../components/common/ContestDetailModal';
import DDayBadge from '../components/common/DDayBadge';

const categories = ['전체 분야', ...CATEGORIES];

const CalendarPage = () => {
  const calendarRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchParams] = useSearchParams();
  const [filterType, setFilterType] = useState(searchParams.get('filter') === 'bookmark' ? 'bookmark' : 'all'); // all | bookmark | urgent
  const [selectedCategory, setSelectedCategory] = useState('전체 분야');

  // Selected Date Modal for clicking a specific calendar date cell
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [clickedDate, setClickedDate] = useState('');
  const [dateEvents, setDateEvents] = useState([]);

  // Selected Contest Modal
  const [selectedContest, setSelectedContest] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterType === 'bookmark') params.bookmark_only = true;
      if (filterType === 'urgent') params.deadline_within = 3;
      if (selectedCategory !== '전체 분야') params.category = selectedCategory;

      const data = await calendarApi.getEvents(params);
      setEvents(data);
    } catch (err) {
      console.error('Failed to fetch calendar events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [filterType, selectedCategory]);

  // Handle Event Click
  const handleEventClick = async (info) => {
    info.jsEvent.preventDefault();
    // 발표일 일정은 id 뒤에 __announce가 붙어 있어서 원래 공모전 id를 씀
    const contestId = info.event.extendedProps?.contest_id || info.event.id;
    try {
      const detail = await contestApi.getContestDetail(contestId);
      setSelectedContest(detail);
    } catch (err) {
      // Fallback: extendedProps 기반으로 구성
      const props = info.event.extendedProps || {};
      setSelectedContest({
        id: contestId,
        title: info.event.title.replace(/^[✓★]\s*/, ''),
        organizer: props.organizer,
        category: props.category,
        target_type: props.target_type,
        dday: props.dday,
        prize: props.prize,
        description: props.description,
        source: props.source,
        source_url: props.sourceUrl,
        end_date: info.event.startStr,
        is_bookmarked: props.isBookmarked
      });
    }
  };

  // Handle Date Cell Click
  const handleDateClick = (arg) => {
    const clickedDateStr = arg.dateStr;
    const matching = events.filter(e => e.start === clickedDateStr);
    setClickedDate(clickedDateStr);
    setDateEvents(matching);
    setDateModalOpen(true);
  };

  const filterTabs = [
    { key: 'all', label: '전체' },
    { key: 'bookmark', label: '북마크' },
    { key: 'urgent', label: 'D-3 이내' },
  ];
  const legend = [
    { label: 'D-3 이내', cls: 'bg-rose-100' },
    { label: 'D-4 ~ D-7', cls: 'bg-amber-100' },
    { label: 'D-8 이상', cls: 'bg-zinc-100 ring-1 ring-inset ring-zinc-200' },
    { label: '접수 완료', cls: 'bg-emerald-100' },
    { label: '마감', cls: 'bg-zinc-50 ring-1 ring-inset ring-zinc-200' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">마감 캘린더</h1>
          <p className="page-desc">마감일 기준으로 공모전 일정을 한눈에 봐요. ✓ 접수 완료 · ★ 북마크</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="segment">
            {filterTabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setFilterType(t.key)}
                className={`segment-item ${filterType === t.key ? 'segment-item-active' : ''}`}
                aria-pressed={filterType === t.key}
              >
                {t.label}
              </button>
            ))}
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input h-8 w-auto pr-8 text-xs font-medium text-zinc-700 cursor-pointer"
            aria-label="분야"
          >
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-4 sm:p-6 relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 z-20 flex items-center justify-center rounded-2xl">
            <div className="flex items-center gap-2 text-[13px] font-medium text-zinc-600">
              <span className="w-4 h-4 border-2 border-zinc-800 border-t-transparent rounded-full animate-spin" />
              일정 불러오는 중
            </div>
          </div>
        )}

        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,today,next',
            center: 'title',
            right: 'dayGridMonth,dayGridWeek,dayGridDay'
          }}
          buttonText={{
            today: '오늘',
            month: '월간',
            week: '주간',
            day: '일간'
          }}
          events={events}
          eventClick={handleEventClick}
          dateClick={handleDateClick}
          locale="ko"
          dayMaxEvents={3}
          // 주간·일간은 칸이 넉넉하니 그날 마감을 모두 보여 줌
          views={{ dayGridWeek: { dayMaxEvents: false }, dayGridDay: { dayMaxEvents: false } }}
          height="auto"
          displayEventTime={false}
        />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-4 pt-4 border-t border-zinc-100 text-[11px] text-zinc-500">
          {legend.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-sm ${l.cls}`} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      {/* 날짜를 눌렀을 때: 그날 마감 공모전 */}
      {dateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/40 animate-fadeIn"
          onClick={() => setDateModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white w-full sm:max-w-lg max-h-[80vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-pop animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pt-6 pb-4 flex items-start justify-between sticky top-0 bg-white z-10 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-[17px] text-zinc-900 tracking-snug num">{clickedDate.replace(/-/g, '.')} 마감</h3>
                <p className="text-[13px] text-zinc-500 mt-0.5 num">공모전 {dateEvents.length}개</p>
              </div>
              <button onClick={() => setDateModalOpen(false)} aria-label="닫기" className="icon-btn -mr-2 -mt-1">
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-2">
              {dateEvents.length > 0 ? (
                dateEvents.map((evt) => {
                  const props = evt.extendedProps || {};
                  return (
                    <button
                      key={evt.id}
                      onClick={() => {
                        setDateModalOpen(false);
                        handleEventClick({ jsEvent: { preventDefault: () => {} }, event: evt });
                      }}
                      className="w-full text-left px-4 py-3 rounded-xl hover:bg-zinc-50 transition-colors"
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <DDayBadge dday={props.dday} />
                        {props.category && <span className="badge badge-neutral">{props.category}</span>}
                      </div>
                      <h4 className="font-semibold text-zinc-900 text-sm leading-snug">{evt.title}</h4>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">{props.organizer || '주최 원문 확인'}</p>
                    </button>
                  );
                })
              ) : (
                <div className="py-10 text-center text-zinc-400 text-[13px]">이 날짜에 마감되는 공모전이 없어요.</div>
              )}
            </div>
          </div>
        </div>
      )}

      <ContestDetailModal
        contest={selectedContest}
        isOpen={!!selectedContest}
        onClose={() => setSelectedContest(null)}
        onBookmarkChanged={fetchEvents}
        onApplicationChanged={fetchEvents}
      />
    </div>
  );
};

export default CalendarPage;
