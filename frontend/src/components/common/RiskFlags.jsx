import React from 'react';
import { TriangleAlert } from 'lucide-react';

// 요강 원문에서 자동으로 찾은 참가 조건 (수집 스크립트 backend/app/collectors/base.py RISK_RULES와 짝)
export const FLAG_INFO = {
  ai_banned: { short: 'AI 사용 제한', desc: '생성형 AI로 만든 작품은 제출할 수 없거나, 쓰면 수상이 취소될 수 있어요.' },
  rights_to_host: { short: '저작권 주최 측', desc: '수상작의 저작권·사용권이 주최 측으로 넘어간다는 문구가 있어요.' },
  unpublished_only: { short: '미발표작만', desc: '다른 곳에 발표했거나 다른 공모전에서 상을 받은 작품은 낼 수 없어요.' },
  no_return: { short: '작품 반환 안 함', desc: '낸 작품(실물·파일)을 돌려주지 않아요. 원본은 따로 보관하세요.' },
  one_entry: { short: '1인 1작품', desc: '한 사람이 여러 작품을 내거나 중복 응모할 수 없어요.' },
};

const known = (flags) => (flags || []).filter((f) => FLAG_INFO[f]);

// 카드에 붙이는 작은 배지
export const RiskBadges = ({ flags, max = 2 }) => {
  const list = known(flags);
  if (!list.length) return null;
  return (
    <span className="inline-flex items-center gap-1 flex-wrap" title={list.map((f) => FLAG_INFO[f].short).join(', ')}>
      {list.slice(0, max).map((f) => (
        <span key={f} className="badge bg-amber-50 text-amber-800">
          <TriangleAlert className="w-3 h-3" strokeWidth={1.75} />
          {FLAG_INFO[f].short}
        </span>
      ))}
      {list.length > max && <span className="text-[11px] text-amber-700 num">+{list.length - max}</span>}
    </span>
  );
};

// 상세 화면의 '요강 주의' 칸
export const RiskSection = ({ flags }) => {
  const list = known(flags);
  if (!list.length) return null;
  return (
    <section className="rounded-xl bg-amber-50/70 ring-1 ring-inset ring-amber-100 p-4">
      <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-amber-800 mb-2.5">
        <TriangleAlert className="w-4 h-4" strokeWidth={1.75} />
        요강에서 찾은 주의할 조건
      </h3>
      <ul className="space-y-1.5">
        {list.map((f) => (
          <li key={f} className="text-[13px] text-amber-900">
            <span className="font-semibold">{FLAG_INFO[f].short}</span>
            <span className="text-amber-800"> · {FLAG_INFO[f].desc}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[11px] text-amber-700">요강 문구를 자동으로 찾은 거라 틀릴 수 있어요. 제출 전에 원문 요강을 꼭 확인하세요.</p>
    </section>
  );
};
