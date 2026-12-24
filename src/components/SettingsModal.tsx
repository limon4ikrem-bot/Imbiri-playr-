import {
  Check,
  HardDrive,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {formatBytes, formatPlaylistCount, formatTime, formatTrackCount} from '../lib/format';
import {
  ACCENT_PRESETS,
  EQ_PRESETS,
  STYLE_PRESETS,
  THEME_PRESETS,
  getAccentPreset,
  getStylePreset,
  getThemePreset,
} from '../lib/theme';
import type {
  AccentId,
  BorderRadiusOption,
  EqPreset,
  GlassTone,
  StylePresetId,
  ThemeId,
  UiFontOption,
  UiScaleOption,
} from '../types';
import {BrandMark} from './BrandMark';

interface SettingsModalProps {
  uiScale: UiScaleOption;
  onChangeUiScale: (scale: UiScaleOption) => void;
  stylePreset?: StylePresetId;
  onApplyStylePreset: (presetId: StylePresetId) => void;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  accent: AccentId;
  onChangeAccent: (accent: AccentId) => void;
  liquidGlass: boolean;
  onChangeLiquidGlass: (val: boolean) => void;
  glassTone: GlassTone;
  onChangeGlassTone: (tone: GlassTone) => void;
  glassBlur: number;
  onChangeGlassBlur: (val: number) => void;
  glassOpacity: number;
  onChangeGlassOpacity: (val: number) => void;
  showAmbientGlow: boolean;
  onChangeShowAmbientGlow: (val: boolean) => void;
  borderRadius: BorderRadiusOption;
  onChangeBorderRadius: (val: BorderRadiusOption) => void;
  uiFont: UiFontOption;
  onChangeUiFont: (val: UiFontOption) => void;
  onResetAppearance: () => void;
  eqPreset: EqPreset;
  onChangeEqPreset: (preset: EqPreset) => void;
  autoFetchLyrics: boolean;
  onChangeAutoFetchLyrics: (val: boolean) => void;
  karaokeAutoScroll: boolean;
  onChangeKaraokeAutoScroll: (val: boolean) => void;
  compactList: boolean;
  onChangeCompactList: (val: boolean) => void;
  sleepRemainingSec: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
  totalTracks: number;
  totalPlaylists: number;
  storageUsedBytes: number;
  onClearLibrary: () => void;
  onClose: () => void;
}

const SCALE_OPTIONS: {value: UiScaleOption; label: string}[] = [
  {value: 'auto', label: 'Авто'},
  {value: 0.9, label: '90%'},
  {value: 1, label: '100%'},
  {value: 1.1, label: '110%'},
  {value: 1.2, label: '120%'},
];

const RADIUS_OPTIONS: {value: BorderRadiusOption; label: string}[] = [
  {value: 'sharp', label: 'Острые'},
  {value: 'rounded', label: 'Обычные'},
  {value: 'pill', label: 'Мягкие'},
];

const FONT_OPTIONS: {value: UiFontOption; label: string}[] = [
  {value: 'manrope', label: 'Manrope'},
  {value: 'system', label: 'Системный'},
  {value: 'mono', label: 'Моно'},
];

const SLEEP_OPTIONS: {minutes: number | null; label: string}[] = [
  {minutes: null, label: 'Выкл'},
  {minutes: 15, label: '15 м'},
  {minutes: 30, label: '30 м'},
  {minutes: 45, label: '45 м'},
  {minutes: 60, label: '60 м'},
];

function IosSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cd9fc] ${
        checked ? 'bg-[#1c85e2]' : 'bg-white/[0.14] hover:bg-white/[0.2]'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function GlassSlider({
  label,
  hint,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (val: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-[#edf1f5]">{label}</p>
          {hint && <p className="text-[11px] text-[#6d7885]">{hint}</p>}
        </div>
        <span className="font-mono tabular-nums text-[12px] font-medium text-[#edf1f5] px-2 py-0.5 rounded-md bg-white/[0.08]">
          {value}
          {suffix}
        </span>
      </div>
      <div className="relative flex items-center h-5">
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/[0.14] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full bg-[#1c85e2]"
            style={{width: `${pct}%`}}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="imbiri-range relative z-10 w-full h-5"
        />
      </div>
    </div>
  );
}

function LiveStylePreview({
  stylePreset,
  themeId,
  accentId,
  liquidGlass,
  glassTone,
  glassBlur,
  glassOpacity,
  borderRadius,
  showAmbientGlow,
}: {
  stylePreset?: StylePresetId;
  themeId: ThemeId;
  accentId: AccentId;
  liquidGlass: boolean;
  glassTone: GlassTone;
  glassBlur: number;
  glassOpacity: number;
  borderRadius: BorderRadiusOption;
  showAmbientGlow: boolean;
}) {
  const theme = getThemePreset(themeId);
  const accent = getAccentPreset(accentId);
  const activeStyle = getStylePreset(stylePreset);
  const cardRadius =
    borderRadius === 'sharp' ? 6 : borderRadius === 'pill' ? 20 : 14;
  const dockRadius =
    borderRadius === 'sharp' ? 6 : borderRadius === 'pill' ? 22 : 14;

  const glassPaneStyle: React.CSSProperties = liquidGlass
    ? {
        background:
          glassTone === 'crystal'
            ? `rgba(210, 240, 255, ${Math.max(0.14, (100 - glassOpacity) / 260)})`
            : `rgba(12, 16, 24, ${Math.max(0.24, glassOpacity / 100)})`,
        backdropFilter: `blur(${Math.min(20, glassBlur)}px) saturate(200%)`,
        WebkitBackdropFilter: `blur(${Math.min(20, glassBlur)}px) saturate(200%)`,
        border: '1px solid rgba(255,255,255,0.42)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.52), 0 10px 28px rgba(4,12,34,0.34)',
      }
    : {
        background: theme.card,
        border: '1px solid rgba(255,255,255,0.08)',
      };

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/[0.12] p-4 sm:p-5 select-none"
      style={{
        background:
          showAmbientGlow || liquidGlass
            ? `linear-gradient(135deg, ${theme.wallpaperBase} 0%, ${theme.wallpaperA} 55%, ${theme.wallpaperB} 100%)`
            : theme.canvas,
      }}
    >
      {/* Fluid sculptural ribbons matching iOS 26 backdrop */}
      {(showAmbientGlow || liquidGlass) && (
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M 270 -20 C 240 80, 320 150, 620 165 L 620 -20 Z"
            fill={theme.wallpaperA}
            opacity="0.9"
          />
          <path
            d="M -20 55 C 140 60, 260 110, 340 200 L -20 200 Z"
            fill={theme.wallpaperB}
            opacity="0.72"
          />
          <path
            d="M -20 55 C 140 60, 260 110, 340 200"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          <circle cx="480" cy="40" r="90" fill={theme.wallpaperC} opacity="0.28" />
        </svg>
      )}

      <div className="relative z-10 flex flex-col gap-3">
        {/* Mini topbar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark presetId={stylePreset ?? 'imbiri'} className="w-8 h-8 shrink-0 drop-shadow" />
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-white leading-tight truncate drop-shadow-sm">
                {activeStyle?.brandLabel ?? 'Imbiri'}
              </p>
              <p className="text-[11px] text-white/75 truncate">
                {liquidGlass
                  ? glassTone === 'crystal'
                    ? 'Кристальное стекло'
                    : 'Тёмное стекло'
                  : activeStyle?.subtitle ?? 'Своё оформление'}
              </p>
            </div>
          </div>

          <div
            className="h-7 px-3 flex items-center gap-1.5 text-[11px] font-semibold shrink-0"
            style={{
              borderRadius: '999px',
              backgroundColor: accent.accent,
              color: accent.onAccent,
              boxShadow: '0 4px 14px rgba(0,0,0,0.28)',
            }}
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Слушать</span>
          </div>
        </div>

        {/* Mini floating dock + widget preview */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-stretch">
          <div
            className="flex items-center gap-3 px-3 py-2.5"
            style={{...glassPaneStyle, borderRadius: dockRadius}}
          >
            <div
              className="w-9 h-9 shrink-0 flex items-center justify-center"
              style={{
                borderRadius: Math.max(4, cardRadius - 6),
                background: `linear-gradient(135deg, ${accent.accent}, ${theme.wallpaperC})`,
              }}
            >
              <BrandMark presetId={stylePreset ?? 'imbiri'} className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[12px] font-semibold text-white truncate leading-none">
                Северный ветер
              </p>
              <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{width: '62%', backgroundColor: accent.sky}}
                />
              </div>
            </div>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{backgroundColor: accent.accent, color: accent.onAccent}}
            >
              <Pause className="w-3.5 h-3.5 fill-current" />
            </div>
          </div>

          <div
            className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5"
            style={{...glassPaneStyle, borderRadius: dockRadius}}
          >
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/70">Стекло</p>
              <p className="font-mono tabular-nums text-[12px] font-semibold text-white">
                {liquidGlass ? `${glassBlur} px` : 'Выкл'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  uiScale,
  onChangeUiScale,
  stylePreset,
  onApplyStylePreset,
  theme,
  onChangeTheme,
  accent,
  onChangeAccent,
  liquidGlass,
  onChangeLiquidGlass,
  glassTone,
  onChangeGlassTone,
  glassBlur,
  onChangeGlassBlur,
  glassOpacity,
  onChangeGlassOpacity,
  showAmbientGlow,
  onChangeShowAmbientGlow,
  borderRadius,
  onChangeBorderRadius,
  uiFont,
  onChangeUiFont,
  onResetAppearance,
  eqPreset,
  onChangeEqPreset,
  autoFetchLyrics,
  onChangeAutoFetchLyrics,
  karaokeAutoScroll,
  onChangeKaraokeAutoScroll,
  compactList,
  onChangeCompactList,
  sleepRemainingSec,
  onSetSleepTimer,
  totalTracks,
  totalPlaylists,
  storageUsedBytes,
  onClearLibrary,
  onClose,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [tab, setTab] = useState<'styles' | 'glass' | 'audio' | 'library'>('styles');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeStyle = getStylePreset(stylePreset);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#041118]/72 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Настройки оформления и звука"
        className="imbiri-glass-modal w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-[#111822] border border-white/[0.1] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark presetId={stylePreset ?? 'imbiri'} className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold text-[#edf1f5] leading-tight truncate">
                Настройки
              </h2>
              <p className="text-[12px] text-[#a6b2be] truncate">
                Стиль: {activeStyle?.label ?? 'Индивидуальный'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onResetAppearance}
              title="Сбросить оформление"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-[12px] font-medium text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Сбросить</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation segmented bar */}
        <div className="shrink-0 px-5 sm:px-6 pt-3.5 pb-2">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.06]">
            {(
              [
                {id: 'styles', label: 'Стили', icon: Palette},
                {id: 'glass', label: 'Стекло', icon: Sparkles},
                {id: 'audio', label: 'Звук', icon: SlidersHorizontal},
                {id: 'library', label: 'Память', icon: HardDrive},
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`h-9 px-2 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1c85e2] text-white shadow-sm'
                      : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-6">
          {tab === 'styles' && (
            <>
              {/* Live visual preview */}
              <LiveStylePreview
                stylePreset={stylePreset}
                themeId={theme}
                accentId={accent}
                liquidGlass={liquidGlass}
                glassTone={glassTone}
                glassBlur={glassBlur}
                glassOpacity={glassOpacity}
                borderRadius={borderRadius}
                showAmbientGlow={showAmbientGlow}
              />

              {/* 9 Style Presets with real changing logos */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#edf1f5]">
                    Готовые стили и логотипы
                  </h3>
                  <span className="text-[11px] text-[#6d7885]">
                    {STYLE_PRESETS.length} пресетов
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {STYLE_PRESETS.map((preset) => {
                    const active = stylePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyStylePreset(preset.id)}
                        className={`group relative flex flex-col gap-2.5 p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] bg-white/[0.09] shadow-lg'
                            : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.16]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <BrandMark presetId={preset.id} className="w-8 h-8 shrink-0" />
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-[#1c85e2] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#edf1f5] truncate">
                            {preset.label}
                          </p>
                          <p className="text-[11px] text-[#a6b2be] truncate mt-0.5">
                            {preset.subtitle}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 pt-0.5">
                          <span
                            className="h-1.5 flex-1 rounded-full"
                            style={{backgroundColor: preset.previewBg}}
                          />
                          <span
                            className="h-1.5 flex-1 rounded-full"
                            style={{backgroundColor: preset.previewSecondary}}
                          />
                          <span
                            className="h-1.5 flex-1 rounded-full"
                            style={{backgroundColor: preset.previewAccent}}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Surfaces */}
              <section className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                <h3 className="text-[13px] font-semibold text-[#edf1f5]">Палитра фона</h3>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = theme === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeTheme(preset.id)}
                        className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] bg-white/[0.1]'
                            : 'border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex gap-0.5 mb-1.5">
                          <span
                            className="h-3.5 flex-1 rounded-sm"
                            style={{backgroundColor: preset.sidebar}}
                          />
                          <span
                            className="h-3.5 flex-1 rounded-sm"
                            style={{backgroundColor: preset.wallpaperA}}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#edf1f5] block truncate">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Accents */}
              <section className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                <h3 className="text-[13px] font-semibold text-[#edf1f5]">Акцентный цвет</h3>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_PRESETS.map((item) => {
                    const active = accent === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeAccent(item.id)}
                        className={`h-8 pl-2 pr-3 inline-flex items-center gap-2 rounded-full border text-[12px] font-medium transition-all cursor-pointer ${
                          active
                            ? 'border-white/55 bg-white/[0.14] text-white'
                            : 'border-white/[0.08] bg-white/[0.03] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.07]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-white/25"
                          style={{backgroundColor: item.accent}}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Typography, Corners, Scale */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/[0.08]">
                <div className="space-y-2">
                  <p className="text-[13px] font-semibold text-[#edf1f5]">Форма углов</p>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/25 border border-white/[0.06]">
                    {RADIUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeBorderRadius(opt.value)}
                        className={`h-8 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                          borderRadius === opt.value
                            ? 'bg-[#1c85e2] text-white'
                            : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[13px] font-semibold text-[#edf1f5]">Шрифт интерфейса</p>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/25 border border-white/[0.06]">
                    {FONT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeUiFont(opt.value)}
                        className={`h-8 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                          uiFont === opt.value
                            ? 'bg-[#1c85e2] text-white'
                            : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="space-y-4 pt-4 border-t border-white/[0.08]">
                <div className="space-y-2">
                  <p className="text-[13px] font-semibold text-[#edf1f5]">Масштаб</p>
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/25 border border-white/[0.06]">
                    {SCALE_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => onChangeUiScale(opt.value)}
                        className={`h-8 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                          uiScale === opt.value
                            ? 'bg-[#1c85e2] text-white'
                            : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">
                      Компактный список треков
                    </p>
                    <p className="text-[12px] text-[#6d7885]">
                      Уменьшает высоту строк, чтобы вмещалось больше песен.
                    </p>
                  </div>
                  <IosSwitch
                    checked={compactList}
                    onChange={onChangeCompactList}
                    label="Компактный список треков"
                  />
                </div>
              </section>
            </>
          )}

          {tab === 'glass' && (
            <div className="space-y-6">
              <LiveStylePreview
                stylePreset={stylePreset}
                themeId={theme}
                accentId={accent}
                liquidGlass={liquidGlass}
                glassTone={glassTone}
                glassBlur={glassBlur}
                glassOpacity={glassOpacity}
                borderRadius={borderRadius}
                showAmbientGlow={showAmbientGlow}
              />

              {/* Main Liquid Glass switch */}
              <section className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-[#edf1f5]">
                    Жидкое стекло (iOS 26)
                  </h3>
                  <p className="text-[12px] text-[#a6b2be] mt-0.5 leading-relaxed">
                    Плавающие скруглённые панели, оптическая светлая кромка и прозрачное размытие поверх объёмного фона.
                  </p>
                </div>
                <IosSwitch
                  checked={liquidGlass}
                  onChange={onChangeLiquidGlass}
                  label="Включить жидкое стекло"
                />
              </section>

              {/* Glass Tone selector */}
              <section className="space-y-2.5">
                <p className="text-[13px] font-semibold text-[#edf1f5]">Оттенок стекла</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeGlassTone('crystal');
                      if (!liquidGlass) onChangeLiquidGlass(true);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      glassTone === 'crystal'
                        ? 'border-[#1c85e2] bg-white/[0.1]'
                        : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div
                      className="h-9 rounded-lg mb-2.5 border border-white/45"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(160,235,255,0.45), rgba(45,98,214,0.45))',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
                      }}
                    />
                    <p className="text-[13px] font-semibold text-[#edf1f5]">Кристалл iOS 26</p>
                    <p className="text-[11px] text-[#a6b2be] mt-0.5">
                      Светлое прозрачное стекло как на референсе
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeGlassTone('dark');
                      if (!liquidGlass) onChangeLiquidGlass(true);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      glassTone === 'dark'
                        ? 'border-[#1c85e2] bg-white/[0.1]'
                        : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div
                      className="h-9 rounded-lg mb-2.5 border border-white/25"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(20,26,36,0.75), rgba(55,68,88,0.42))',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
                      }}
                    />
                    <p className="text-[13px] font-semibold text-[#edf1f5]">Тёмное дымчатое</p>
                    <p className="text-[11px] text-[#a6b2be] mt-0.5">
                      Глубокое стекло для тёмных тем и OLED
                    </p>
                  </button>
                </div>
              </section>

              {/* Optical sliders */}
              <section className="space-y-5 pt-4 border-t border-white/[0.08]">
                <GlassSlider
                  label="Сила размытия"
                  hint="Чем выше значение, тем мягче матовое преломление фона."
                  value={glassBlur}
                  min={6}
                  max={40}
                  suffix=" px"
                  onChange={onChangeGlassBlur}
                />

                <GlassSlider
                  label="Плотность тонировки"
                  hint="Меньше — более прозрачное и лёгкое стекло."
                  value={glassOpacity}
                  min={18}
                  max={82}
                  suffix="%"
                  onChange={onChangeGlassOpacity}
                />
              </section>

              {/* Sculpted wallpaper toggle */}
              <section className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                <div>
                  <p className="text-[13px] font-semibold text-[#edf1f5]">
                    Объёмный переливающийся фон
                  </p>
                  <p className="text-[12px] text-[#a6b2be] mt-0.5">
                    Скульптурные цветные волны позади панелей под цвет выбранного стиля.
                  </p>
                </div>
                <IosSwitch
                  checked={showAmbientGlow}
                  onChange={onChangeShowAmbientGlow}
                  label="Объёмный фон"
                />
              </section>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-6">
              <section className="space-y-2.5">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#edf1f5]">Эквалайзер</h3>
                  <p className="text-[12px] text-[#a6b2be] mt-0.5">
                    Работает для локальных файлов, Audius и Archive.org.
                  </p>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-xl bg-black/25 border border-white/[0.06]">
                  {EQ_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeEqPreset(preset.id)}
                      className={`h-9 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                        eqPreset === preset.id
                          ? 'bg-[#1c85e2] text-white'
                          : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#edf1f5]">Таймер сна</h3>
                  {sleepRemainingSec !== null && sleepRemainingSec > 0 && (
                    <span className="font-mono tabular-nums text-[12px] text-[#7cd9fc]">
                      Осталось {formatTime(sleepRemainingSec)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1.5 p-1 rounded-xl bg-black/25 border border-white/[0.06]">
                  {SLEEP_OPTIONS.map((opt) => {
                    const isActive = opt.minutes === null && sleepRemainingSec === null;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onSetSleepTimer(opt.minutes)}
                        className={`h-9 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-white/[0.14] text-white'
                            : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-white/[0.06]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-4 pt-4 border-t border-white/[0.08]">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">Автопоиск текстов</p>
                    <p className="text-[12px] text-[#a6b2be]">
                      Подгружать и сохранять тексты для треков (если нет — напишет ИИ).
                    </p>
                  </div>
                  <IosSwitch
                    checked={autoFetchLyrics}
                    onChange={onChangeAutoFetchLyrics}
                    label="Автопоиск текстов"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">Автопрокрутка караоке</p>
                    <p className="text-[12px] text-[#a6b2be]">
                      Плавно проматывать обычные тексты без таймкодов.
                    </p>
                  </div>
                  <IosSwitch
                    checked={karaokeAutoScroll}
                    onChange={onChangeKaraokeAutoScroll}
                    label="Автопрокрутка караоке"
                  />
                </div>
              </section>
            </div>
          )}

          {tab === 'library' && (
            <div className="space-y-6">
              <section className="space-y-2">
                <h3 className="text-[14px] font-semibold text-[#edf1f5]">Локальное хранилище</h3>
                <p className="font-mono tabular-nums text-[13px] text-[#7cd9fc]">
                  {formatTrackCount(totalTracks)} · {formatPlaylistCount(totalPlaylists)} ·{' '}
                  {formatBytes(storageUsedBytes)}
                </p>
                <p className="text-[12px] text-[#a6b2be] leading-relaxed">
                  Треки, тексты, таймкоды караоке, плейлисты и пользовательские обложки хранятся прямо на устройстве и доступны без интернета.
                </p>
              </section>

              <section className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                <h3 className="text-[14px] font-semibold text-[#edf1f5]">Горячие клавиши</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-[12px]">
                  {[
                    ['Пауза / пуск', 'Space'],
                    ['Без звука', 'M'],
                    ['Перемотка ±5 с', '← / →'],
                    ['Громкость ±5%', '↑ / ↓'],
                    ['Метка в синхронизации', 'Space'],
                    ['Закрыть окно / караоке', 'Esc'],
                  ].map(([label, key]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between py-1 border-b border-white/[0.05]"
                    >
                      <span className="text-[#a6b2be]">{label}</span>
                      <kbd className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.08] text-[#edf1f5]">
                        {key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
          {!confirmClear ? (
            <button
              type="button"
              disabled={totalTracks === 0 && totalPlaylists === 0}
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3 flex items-center gap-1.5 rounded-lg text-[12px] font-medium text-[#f2a2aa] hover:bg-[#3a1f24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Очистить медиатеку</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearLibrary();
                  setConfirmClear(false);
                  onClose();
                }}
                className="h-9 px-3 rounded-lg bg-[#b33b46] hover:bg-[#c84854] text-white text-[12px] font-semibold cursor-pointer"
              >
                Удалить всё
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-2.5 rounded-lg text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-lg bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
