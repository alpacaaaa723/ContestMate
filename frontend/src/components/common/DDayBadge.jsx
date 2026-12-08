import React from 'react';

const DDayBadge = ({ dday, className = '' }) => {
  let label;
  let colorClasses;

  if (dday === null || dday === undefined || Number.isNaN(dday)) {
    label = '마감일 확인 필요';
    colorClasses = 'bg-slate-50 text-slate-500 border-slate-200';
  } else if (dday < 0) {
    label = '마감';
    colorClasses = 'bg-slate-100 text-slate-500 border-slate-300';
  } else if (dday === 0) {
    label = '오늘 마감';
    colorClasses = 'bg-red-600 text-white border-red-700 font-bold';
  } else if (dday <= 3) {
    label = `D-${dday}`;
    colorClasses = 'bg-rose-500 text-white border-rose-600 font-semibold';
  } else if (dday <= 7) {
    label = `D-${dday}`;
    colorClasses = 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
  } else {
    label = `D-${dday}`;
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200 font-medium';
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] border whitespace-nowrap ${colorClasses} ${className}`}>
      {label}
    </span>
  );
};

export default DDayBadge;
