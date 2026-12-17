import React, { useState } from 'react';
import { BellRing, CalendarPlus } from 'lucide-react';
import { reminderApi } from '../../services/api';

// 북마크 화면 위: 마감 알림 켜기 + 캘린더 앱으로 내보내기
const ReminderPanel = () => {
  const [settings, setSettings] = useState(reminderApi.getSettings());
  const [perm, setPerm] = useState(reminderApi.permission());
  const [msg, setMsg] = useState('');
  const supported = reminderApi.supported();

  const toggle = async () => {
    if (!settings.enabled) {
      const p = perm === 'granted' ? 'granted' : await reminderApi.requestPermission();
      setPerm(p);
      if (p !== 'granted') {
        setMsg(p === 'denied' ? '브라우저에서 알림이 차단돼 있어요. 주소창 왼쪽 자물쇠 → 알림 허용 후 다시 눌러 주세요.' : '알림을 허용해야 켤 수 있어요.');
        return;
      }
      setSettings(await reminderApi.setSettings({ enabled: true }));
      const sent = await reminderApi.checkNow();
      setMsg(sent.length ? `지금 알릴 마감 ${sent.length}개를 보냈어요.` : '켜졌어요. 북마크한 공모전이 마감 3일 전·1일 전·당일이 되면 알려 드려요.');
    } else {
      setSettings(await reminderApi.setSettings({ enabled: false }));
      setMsg('알림을 껐어요.');
    }
  };

  const exportIcs = async () => {
    const { text, count } = await reminderApi.exportIcs();
    if (!count) {
      setMsg('내보낼 진행 중 북마크가 없어요.');
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contestmate-마감.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg(`마감 ${count}개를 캘린더 파일로 저장했어요. 휴대폰·구글 캘린더에서 열면 3일 전·1일 전에 알림이 와요.`);
  };

  return (
    <div className="card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <BellRing className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" strokeWidth={1.75} />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-zinc-900">마감 알림</p>
          <p className="text-[12px] text-zinc-500 mt-0.5">
            {msg || '북마크한 공모전 마감 3일 전·1일 전·당일에 알려 드려요. 접수 완료한 건 빼요.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {supported && (
          <button
            onClick={toggle}
            className={`btn ${settings.enabled ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'btn-secondary'}`}
            aria-pressed={settings.enabled}
          >
            <BellRing className="w-4 h-4" strokeWidth={1.75} />
            {settings.enabled ? '알림 켜짐' : '알림 켜기'}
          </button>
        )}
        <button onClick={exportIcs} className="btn btn-secondary" title="휴대폰 캘린더에 넣으면 앱을 안 열어도 알림이 와요">
          <CalendarPlus className="w-4 h-4" strokeWidth={1.75} />
          캘린더로 내보내기
        </button>
      </div>
    </div>
  );
};

export default ReminderPanel;
