import React, { useState } from 'react';
import { Check, Monitor } from 'lucide-react';
import { THEMES, SYSTEM, getTheme, getThemePref, setThemePref, themeStyle } from '../../theme/themes';

// 작은 화면 견본: 바깥 배경(canvas) 위에 카드 하나, 글줄 두 개, 버튼과 뱃지
const MiniScreen = () => (
  <div className="h-full bg-canvas p-2.5">
    <div className="h-full bg-white rounded-lg border border-zinc-200 p-2 flex flex-col justify-between">
      <div className="space-y-1">
        <div className="h-1.5 w-3/4 rounded-full bg-zinc-900" />
        <div className="h-1.5 w-1/2 rounded-full bg-zinc-300" />
      </div>
      <div className="flex items-center gap-1">
        <span className="h-3 w-8 rounded bg-ink" />
        <span className="h-3 w-5 rounded bg-accent-100" />
        <span className="h-3 w-4 rounded bg-rose-100" />
      </div>
    </div>
  </div>
);

const Tile = ({ selected, onClick, name, desc, preview }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={selected}
    className={`group text-left rounded-xl border bg-white overflow-hidden transition-[border-color,box-shadow] ${
      selected ? 'border-ink ring-2 ring-ink/20' : 'border-zinc-200 hover:border-zinc-300'
    }`}
  >
    <div className="h-20 border-b border-zinc-200/80 overflow-hidden">{preview}</div>
    <div className="px-3 py-2.5 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-zinc-900">{name}</p>
        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{desc}</p>
      </div>
      {selected && (
        <span className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-ink text-on-ink flex items-center justify-center">
          <Check className="w-2.5 h-2.5" strokeWidth={3} />
        </span>
      )}
    </div>
  </button>
);

const ThemePicker = () => {
  const [pref, setPref] = useState(getThemePref());

  const choose = (id) => {
    setPref(id);
    setThemePref(id);
  };

  const light = THEMES.filter((t) => !t.dark);
  const dark = THEMES.filter((t) => t.dark);

  const group = (label, list) => (
    <div className="space-y-2">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {list.map((t) => (
          <Tile
            key={t.id}
            selected={pref === t.id}
            onClick={() => choose(t.id)}
            name={t.name}
            desc={t.desc}
            preview={<div className="h-full" style={themeStyle(t)}><MiniScreen /></div>}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <Tile
          selected={pref === SYSTEM}
          onClick={() => choose(SYSTEM)}
          name={<span className="inline-flex items-center gap-1"><Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />기기 설정 따라가기</span>}
          desc="휴대폰·컴퓨터가 다크 모드면 다크, 아니면 기본"
          preview={
            <div className="h-full grid grid-cols-2">
              <div style={themeStyle(getTheme('default'))}><MiniScreen /></div>
              <div style={themeStyle(getTheme('dark'))}><MiniScreen /></div>
            </div>
          }
        />
      </div>
      {group('밝은 테마', light)}
      {group('어두운 테마', dark)}
    </div>
  );
};

export default ThemePicker;
