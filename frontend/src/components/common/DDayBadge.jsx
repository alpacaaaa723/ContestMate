import React from 'react';

// 마감까지 남은 날 → 파스텔 배경 + 진한 글자
export const ddayTone = (dday) => {
  if (dday === null || dday === undefined || Number.isNaN(dday)) return { label: '마감일 확인', cls: 'bg-white text-zinc-500 ring-1 ring-inset ring-zinc-200' };
  if (dday < 0) return { label: '마감', cls: 'bg-zinc-100 text-zinc-400' };
  if (dday === 0) return { label: '오늘 마감', cls: 'bg-rose-50 text-rose-600 font-semibold' };
  if (dday <= 3) return { label: `D-${dday}`, cls: 'bg-rose-50 text-rose-600 font-semibold' };
  if (dday <= 7) return { label: `D-${dday}`, cls: 'bg-amber-50 text-amber-700 font-semibold' };
  return { label: `D-${dday}`, cls: 'bg-zinc-100 text-zinc-600 font-medium' };
};

const DDayBadge = ({ dday, className = '' }) => {
  const { label, cls } = ddayTone(dday);
  return (
    <span className={`inline-flex items-center h-[22px] px-2 rounded-md text-[11px] whitespace-nowrap num ${cls} ${className}`}>
      {label}
    </span>
  );
};

export default DDayBadge;
