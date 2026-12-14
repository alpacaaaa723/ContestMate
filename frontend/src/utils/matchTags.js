// 맞춤 추천 이유(matched_reasons)를 카드에 보여 줄 짧은 꼬리표로 정리
//  - 분야가 맞은 경우: 분야 태그와 겹치지 않게 '관심 분야'로
//  - 키워드가 분야 이름에 이미 들어 있으면(예: 'AI / 인공지능' 과 '#AI') 뺌
//  - 같은 꼬리표는 한 번만
const squash = (s) => String(s || '').toLowerCase().replace(/[\s/#·]+/g, '');

export const matchTags = (contest, max = 3) => {
  const reasons = contest?.matched_reasons || [];
  const category = squash(contest?.category);
  const out = [];
  reasons.forEach((r) => {
    let label = r;
    if (r === contest?.category) label = '관심 분야';
    else if (r.startsWith('#')) {
      const kw = squash(r);
      if (kw && category.includes(kw)) return;
    } else if (r === '참가 대상 일치') label = '대상 일치';
    if (!out.includes(label)) out.push(label);
  });
  return out.slice(0, max);
};
