import React, { useState, useEffect } from 'react';
import { 
  Save,
  Plus,
  X,
  CheckCircle2,
  Download,
  Upload,
  Database,
} from 'lucide-react';
import { preferenceApi, backupApi, hiddenApi, contestApi, CATEGORIES } from '../services/api';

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
      showToast('맞춤 설정이 안전하게 저장되었습니다!');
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
    return <div className="p-8 text-center text-slate-400">설정 로딩 중...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-semibold animate-slideUp">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">맞춤 설정 (Preferences)</h1>
        <p className="text-xs text-slate-500 mt-1">
          관심 분야, 필수 키워드, 참가 대상을 설정하여 최적화된 공모전을 추천받으세요.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. 관심 분야 */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">1</span>
            <h2 className="text-base font-bold text-slate-900">관심 분야 선택</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const active = pref.categories.includes(cat);
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => handleCategoryToggle(cat)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. 키워드 및 매칭 조건 */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">2</span>
              <h2 className="text-base font-bold text-slate-900">맞춤 키워드 및 매칭 방식</h2>
            </div>
            
            {/* OR / AND Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPref(p => ({ ...p, keyword_match_type: 'OR' }))}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  pref.keyword_match_type === 'OR'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                OR 매칭 (추천)
              </button>
              <button
                type="button"
                onClick={() => setPref(p => ({ ...p, keyword_match_type: 'AND' }))}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  pref.keyword_match_type === 'AND'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                AND 매칭 (엄격)
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {pref.keyword_match_type === 'OR' 
              ? '설정한 키워드 중 하나라도 포함되면 맞춤 추천 점수를 부여합니다.' 
              : '설정한 모든 키워드가 반드시 포함되어야만 추천 목록 상위에 노출됩니다.'}
          </p>

          {/* Keyword tags */}
          <div className="flex flex-wrap gap-2 items-center">
            {pref.keywords.map((kw) => (
              <span 
                key={kw}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold"
              >
                <span>#{kw}</span>
                <button
                  type="button"
                  onClick={() => removeKeyword(kw)}
                  className="p-0.5 hover:bg-blue-200 rounded-full"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          {/* Add Keyword input */}
          <div className="flex items-center gap-2 max-w-md pt-2">
            <input
              type="text"
              placeholder="자유 키워드 입력 (예: 해커톤, 장학금)..."
              value={customKeyword}
              onChange={(e) => setCustomKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addKeyword(customKeyword);
                }
              }}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="button"
              onClick={() => addKeyword(customKeyword)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>추가</span>
            </button>
          </div>

          {/* Quick Recommend Keywords */}
          <div className="pt-2 flex items-center gap-2 flex-wrap text-xs text-slate-400">
            <span className="font-semibold text-slate-500">추천 키워드:</span>
            {defaultKeywords.map(k => (
              <button
                type="button"
                key={k}
                onClick={() => addKeyword(k)}
                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px]"
              >
                +{k}
              </button>
            ))}
          </div>
        </div>

        {/* 3. 참가 대상 및 필터 옵션 */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">3</span>
            <h2 className="text-base font-bold text-slate-900">참가 대상 및 표시 옵션</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableTargets.map((target) => {
              const active = pref.target_types.includes(target);
              return (
                <button
                  type="button"
                  key={target}
                  onClick={() => handleTargetToggle(target)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {target}
                </button>
              );
            })}
          </div>

        </div>

        {/* 4. 제외 키워드 */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">4</span>
            <h2 className="text-base font-bold text-slate-900">추천에서 뺄 키워드</h2>
          </div>
          <p className="text-xs text-slate-500">이 단어가 들어간 공모전은 맞춤 추천에 나오지 않아요. (예: 초등학생, 서포터즈, 체험단)</p>
          <div className="flex flex-wrap gap-2">
            {(pref.exclude_keywords || []).map((kw) => (
              <span key={kw} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                <span>{kw}</span>
                <button type="button" onClick={() => setPref((p) => ({ ...p, exclude_keywords: p.exclude_keywords.filter((k) => k !== kw) }))} className="p-0.5 hover:bg-rose-200 rounded-full">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 max-w-md">
            <input
              type="text"
              placeholder="뺄 단어 입력..."
              value={excludeInput}
              onChange={(e) => setExcludeInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExclude(); } }}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button type="button" onClick={addExclude} className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>추가</span>
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-blue-600 text-white font-extrabold text-sm hover:bg-blue-700 transition shadow-lg shadow-blue-500/25 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? '저장 중...' : '맞춤 설정 저장하기'}</span>
          </button>
        </div>
      </form>

      {/* 내 기록 백업 */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">내 기록 백업 / 불러오기</h2>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          북마크·접수 완료·메모·설정은 이 브라우저에만 저장돼요. 다른 기기로 옮기거나 브라우저 데이터를 지우기 전에 파일로 저장해 두세요.
          불러오기는 지금 기록을 지우지 않고 합쳐요.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
            <Download className="w-4 h-4" /> 파일로 저장
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-4 h-4" /> 파일 불러오기
            <input type="file" accept="application/json,.json" onChange={handleImport} className="hidden" />
          </label>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={async () => { await hiddenApi.clear(); setHiddenCount(0); showToast('숨긴 공모전을 모두 다시 보이게 했어요.'); }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-500 hover:bg-slate-50"
            >
              숨긴 공모전 {hiddenCount}개 다시 보이기
            </button>
          )}
        </div>
      </div>

      {/* 데이터 현황 */}
      {meta && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">공모전 데이터 현황</h2>
          </div>
          <p className="text-xs text-slate-500">
            마지막 업데이트 {new Date(meta.generated_at).toLocaleString('ko-KR')} · 중복을 합친 뒤 {meta.total.toLocaleString()}개
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries(meta.sources || {}).map(([name, s]) => (
              <div key={name} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-700">{name}</p>
                <p className={`text-[11px] ${s.error ? 'text-rose-500' : 'text-slate-500'}`}>
                  {s.error ? '이번 수집 실패' : `${s.count}개`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PreferencesPage;
