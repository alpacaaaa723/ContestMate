import React, { useState, useEffect } from 'react';
import { Plus, X, CircleCheck, Download, Upload } from 'lucide-react';
import { preferenceApi, backupApi, hiddenApi, contestApi, CATEGORIES } from '../services/api';
import ThemePicker from '../components/common/ThemePicker';
import ViewModePicker from '../components/common/ViewModePicker';

const availableCategories = CATEGORIES;

const availableTargets = [
  '대학생',
  '대학원생',
  '일반인',
  '청소년',
  '직장인',
  '제한 없음'
];

const defaultKeywords = ['해커톤', 'AI', '대학생', '아이디어', '포스터', '슬로건', '네이밍', '영상'];

const PreferencesPage = () => {
  const [pref, setPref] = useState({
    categories: ['IT / 개발', 'AI / 인공지능'],
    keywords: ['해커톤', 'AI', '개발'],
    keyword_match_type: 'OR',
    target_types: ['대학생', '제한 없음'],
    exclude_keywords: [],
    nickname: '',
  });
  const [excludeInput, setExcludeInput] = useState('');
  const [hiddenCount, setHiddenCount] = useState(hiddenApi.count());
  const [meta, setMeta] = useState(null);

  const [customKeyword, setCustomKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    preferenceApi.getPreferences()
      .then(data => {
        if (data) setPref(data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
    contestApi.getMeta().then(setMeta).catch(() => {});
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleCategoryToggle = (cat) => {
    setPref(prev => {
      const exists = prev.categories.includes(cat);
      const nextCats = exists 
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat];
      return { ...prev, categories: nextCats };
    });
  };

  const handleTargetToggle = (target) => {
    setPref(prev => {
      const exists = prev.target_types.includes(target);
      const nextTargets = exists 
        ? prev.target_types.filter(t => t !== target)
        : [...prev.target_types, target];
      return { ...prev, target_types: nextTargets };
    });
  };

  const addKeyword = (kw) => {
    const trimmed = kw.trim();
    if (!trimmed || pref.keywords.includes(trimmed)) return;
    setPref(prev => ({ ...prev, keywords: [...prev.keywords, trimmed] }));
    setCustomKeyword('');
  };

  const removeKeyword = (kw) => {
    setPref(prev => ({ ...prev, keywords: prev.keywords.filter(k => k !== kw) }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await preferenceApi.updatePreferences(pref);
      showToast('맞춤 설정을 저장했어요.');
    } catch (err) {
      alert('저장 실패: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const addExclude = () => {
    const t = excludeInput.trim();
    if (!t || (pref.exclude_keywords || []).includes(t)) return;
    setPref((p) => ({ ...p, exclude_keywords: [...(p.exclude_keywords || []), t] }));
    setExcludeInput('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(backupApi.exportData(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `contestmate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('내 기록을 파일로 저장했어요.');
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = backupApi.importData(JSON.parse(await file.text()));
      showToast(`불러오기 완료: 북마크 ${res.bookmarks}개, 접수 ${res.applications}개 (기존 기록과 합침)`);
      const fresh = await preferenceApi.getPreferences();
      setPref(fresh);
    } catch (err) {
      alert('불러오기 실패: ' + err.message);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-zinc-400">설정 불러오는 중...</div>;
  }

  const Block = ({ title, desc, aside, children }) => (
    <section className="py-6 first:pt-0 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 md:gap-8">
      <div>
        <h2 className="section-title">{title}</h2>
        {desc && <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{desc}</p>}
        {aside}
      </div>
      <div className="min-w-0 space-y-3">{children}</div>
    </section>
  );

  const removeBtn = (onClick, label) => (
    <button type="button" onClick={onClick} aria-label={`${label} 빼기`} className="-mr-1 p-0.5 rounded text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60">
      <X className="w-3 h-3" strokeWidth={1.75} />
    </button>
  );

  return (
    <div className="max-w-4xl space-y-8 animate-fadeIn pb-12">
      {toastMessage && (
        <div role="status" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-50 bg-ink text-on-ink px-4 py-2.5 rounded-xl shadow-pop flex items-center gap-2 text-[13px] font-medium animate-slideUp">
          <CircleCheck className="w-4 h-4 text-emerald-400" strokeWidth={1.75} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div>
        <h1 className="page-title">맞춤 설정</h1>
        <p className="page-desc">관심 분야와 키워드, 참가 대상을 정하면 홈의 맞춤 추천에 반영돼요.</p>
      </div>

      <form onSubmit={handleSave} className="card px-5 sm:px-7 py-6 divide-y divide-zinc-100">
        {Block({
          title: '부를 이름',
          desc: '홈 화면 인사말에 쓰여요. 비워 두면 이름 없이 보여요.',
          children: (
            <input
              type="text"
              maxLength={20}
              placeholder="예: 진우"
              value={pref.nickname || ''}
              onChange={(e) => setPref((p) => ({ ...p, nickname: e.target.value }))}
              className="input max-w-xs"
            />
          ),
        })}

        {Block({
          title: '관심 분야',
          desc: '고른 분야의 공모전에 추천 점수를 더 줘요.',
          children: (
            <div className="flex flex-wrap gap-1.5">
              {availableCategories.map((cat) => {
                const active = pref.categories.includes(cat);
                return (
                  <button type="button" key={cat} onClick={() => handleCategoryToggle(cat)} className={`chip ${active ? 'chip-active' : ''}`} aria-pressed={active}>
                    {cat}
                  </button>
                );
              })}
            </div>
          ),
        })}

        {Block({
          title: '키워드',
          desc: pref.keyword_match_type === 'OR'
            ? '키워드 중 하나라도 들어 있으면 추천 점수를 줘요.'
            : '모든 키워드가 들어 있어야 추천 위쪽에 보여요.',
          aside: (
            <div className="segment mt-3">
              {[['OR', '하나라도'], ['AND', '모두']].map(([v, label]) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => setPref((p) => ({ ...p, keyword_match_type: v }))}
                  className={`segment-item ${pref.keyword_match_type === v ? 'segment-item-active' : ''}`}
                >
                  {label} <span className="text-zinc-400">{v}</span>
                </button>
              ))}
            </div>
          ),
          children: (
            <>
              {pref.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {pref.keywords.map((kw) => (
                    <span key={kw} className="inline-flex items-center gap-1 h-8 pl-3 pr-2 rounded-full bg-zinc-100 text-[13px] text-zinc-800">
                      #{kw}
                      {removeBtn(() => removeKeyword(kw), kw)}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="키워드 입력 (예: 해커톤, 장학금)"
                  value={customKeyword}
                  onChange={(e) => setCustomKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addKeyword(customKeyword);
                    }
                  }}
                  className="input"
                />
                <button type="button" onClick={() => addKeyword(customKeyword)} className="btn btn-secondary shrink-0">
                  <Plus className="w-4 h-4" strokeWidth={1.75} />
                  추가
                </button>
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-xs text-zinc-400 mr-1">추천</span>
                {defaultKeywords.filter((k) => !pref.keywords.includes(k)).map((k) => (
                  <button type="button" key={k} onClick={() => addKeyword(k)} className="h-6 px-2 rounded-md text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900">
                    +{k}
                  </button>
                ))}
              </div>
            </>
          ),
        })}

        {Block({
          title: '참가 대상',
          desc: '공모전 참가 대상과 맞으면 추천 점수를 줘요.',
          children: (
            <div className="flex flex-wrap gap-1.5">
              {availableTargets.map((target) => {
                const active = pref.target_types.includes(target);
                return (
                  <button type="button" key={target} onClick={() => handleTargetToggle(target)} className={`chip ${active ? 'chip-active' : ''}`} aria-pressed={active}>
                    {target}
                  </button>
                );
              })}
            </div>
          ),
        })}

        {Block({
          title: '추천에서 뺄 단어',
          desc: '이 단어가 들어간 공모전은 맞춤 추천에 나오지 않아요. 예: 초등학생, 체험단',
          children: (
            <>
              {(pref.exclude_keywords || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {pref.exclude_keywords.map((kw) => (
                    <span key={kw} className="inline-flex items-center gap-1 h-8 pl-3 pr-2 rounded-full bg-rose-50 text-[13px] text-rose-700">
                      {kw}
                      {removeBtn(() => setPref((p) => ({ ...p, exclude_keywords: p.exclude_keywords.filter((k) => k !== kw) })), kw)}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="뺄 단어 입력"
                  value={excludeInput}
                  onChange={(e) => setExcludeInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExclude(); } }}
                  className="input"
                />
                <button type="button" onClick={addExclude} className="btn btn-secondary shrink-0">
                  <Plus className="w-4 h-4" strokeWidth={1.75} />
                  추가
                </button>
              </div>
            </>
          ),
        })}

        <div className="pt-6 flex justify-end">
          <button type="submit" disabled={saving} className="btn btn-primary h-10 px-5">
            {saving ? '저장 중...' : '설정 저장'}
          </button>
        </div>
      </form>

      <section className="card px-5 sm:px-7 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 md:gap-8">
        <div>
          <h2 className="section-title">화면 테마</h2>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            색과 함께 모서리·테두리·간격·제목 글꼴까지 바뀌어요. 고르면 바로 적용되고, 저장 버튼은 누르지 않아도 돼요.
          </p>
        </div>
        <ThemePicker />
      </section>

      <section className="card px-5 sm:px-7 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 md:gap-8">
        <div>
          <h2 className="section-title">공모전 보기 방식</h2>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            홈·공모전 탐색·북마크에 똑같이 적용돼요. 공모전 탐색과 북마크 화면 위쪽 버튼으로도 바꿀 수 있어요. 포스터 보기에서 홈 화면은 옆으로 넘기는 한 줄로 보여요.
          </p>
        </div>
        <ViewModePicker />
      </section>

      <section className="card px-5 sm:px-7 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 md:gap-8">
        <div>
          <h2 className="section-title">내 기록 백업</h2>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            북마크·접수 완료·메모·설정은 이 브라우저에만 저장돼요. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 파일로 저장해 두세요.
          </p>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExport} className="btn btn-primary">
              <Download className="w-4 h-4" strokeWidth={1.75} /> 파일로 저장
            </button>
            <label className="btn btn-secondary cursor-pointer">
              <Upload className="w-4 h-4" strokeWidth={1.75} /> 파일 불러오기
              <input type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
            </label>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={async () => { await hiddenApi.clear(); setHiddenCount(0); showToast('숨긴 공모전을 모두 다시 보이게 했어요.'); }}
                className="btn btn-ghost"
              >
                숨긴 공모전 <span className="num">{hiddenCount}</span>개 다시 보이기
              </button>
            )}
          </div>
          <p className="text-xs text-zinc-400">불러오기는 지금 기록을 지우지 않고 합쳐요.</p>
        </div>
      </section>

      {meta && (
        <section className="card px-5 sm:px-7 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 md:gap-8">
          <div>
            <h2 className="section-title">공모전 데이터 현황</h2>
            <p className="text-xs text-zinc-500 mt-1 num">
              {new Date(meta.generated_at).toLocaleString('ko-KR')} 업데이트 · 중복을 합친 뒤 {meta.total.toLocaleString()}개
            </p>
          </div>
          <div className="rounded-xl border border-zinc-100 divide-y divide-zinc-100 text-[13px]">
            {Object.entries(meta.sources || {}).map(([name, s]) => (
              <div key={name} className="flex items-center justify-between px-4 h-10">
                <span className="text-zinc-700">{name}</span>
                <span className={`num ${s.error ? 'text-rose-600' : 'text-zinc-500'}`}>
                  {s.error ? '이번 수집 실패' : `${s.count.toLocaleString()}개`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default PreferencesPage;
