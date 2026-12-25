import {
  BookmarkPlus,
  Check,
  HardDrive,
  ImagePlus,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {type CSSProperties, useEffect, useRef, useState} from 'react';
import {formatBytes, formatPlaylistCount, formatTime, formatTrackCount} from '../lib/format';
import {
  ACCENT_PRESETS,
  EQ_PRESETS,
  FONT_PRESETS,
  STYLE_PRESETS,
  THEME_PRESETS,
  WALLPAPER_PRESETS,
  getAccentPreset,
  getStylePreset,
  getThemePreset,
  isValidHex,
} from '../lib/theme';
import type {
  AccentId,
  BorderRadiusOption,
  CardBorderOption,
  CoverShapeOption,
  CustomStylePreset,
  EqPreset,
  ListDensityOption,
  StylePresetId,
  ThemeId,
  UiFontOption,
  UiScaleOption,
  WallpaperId,
} from '../types';
import {GooseLogo} from './GooseLogo';

interface SettingsModalProps {
  uiScale: UiScaleOption;
  onChangeUiScale: (scale: UiScaleOption) => void;
  stylePreset?: StylePresetId;
  onApplyStylePreset: (presetId: StylePresetId) => void;
  customPresets: CustomStylePreset[];
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: CustomStylePreset['id']) => void;
  onApplyCustomPreset: (preset: CustomStylePreset) => void;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  accent: AccentId;
  onChangeAccent: (accent: AccentId) => void;
  customBgHex?: string;
  onChangeCustomBgHex: (hex?: string) => void;
  customAccentHex?: string;
  onChangeCustomAccentHex: (hex?: string) => void;
  borderRadius: BorderRadiusOption;
  onChangeBorderRadius: (val: BorderRadiusOption) => void;
  listDensity: ListDensityOption;
  onChangeListDensity: (val: ListDensityOption) => void;
  coverShape: CoverShapeOption;
  onChangeCoverShape: (val: CoverShapeOption) => void;
  cardBorders: CardBorderOption;
  onChangeCardBorders: (val: CardBorderOption) => void;
  uiFont: UiFontOption;
  onChangeUiFont: (val: UiFontOption) => void;
  customFontName: string | null;
  onUploadFont: (file: File) => void;
  onClearFont: () => void;
  fontWeight?: number;
  onChangeFontWeight: (val: number | undefined) => void;
  fontScale: number;
  onChangeFontScale: (val: number) => void;
  liquidGlass: boolean;
  onChangeLiquidGlass: (val: boolean) => void;
  animationsEnabled: boolean;
  onChangeAnimationsEnabled: (val: boolean) => void;
  wallpaper: WallpaperId;
  onChangeWallpaper: (val: WallpaperId) => void;
  bgDim: number;
  onChangeBgDim: (val: number) => void;
  customBgDataUrl: string | null;
  onUploadWallpaper: (file: File) => void;
  onClearWallpaper: () => void;
  onResetAppearance: () => void;
  eqPreset: EqPreset;
  onChangeEqPreset: (preset: EqPreset) => void;
  autoFetchLyrics: boolean;
  onChangeAutoFetchLyrics: (val: boolean) => void;
  karaokeAutoScroll: boolean;
  onChangeKaraokeAutoScroll: (val: boolean) => void;
  disableAiGeneration: boolean;
  onChangeDisableAiGeneration: (val: boolean) => void;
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

const DENSITY_OPTIONS: {value: ListDensityOption; label: string}[] = [
  {value: 'compact', label: 'Компактная'},
  {value: 'normal', label: 'Обычная'},
  {value: 'spacious', label: 'Просторная'},
];

const COVER_OPTIONS: {value: CoverShapeOption; label: string}[] = [
  {value: 'square', label: 'Квадрат'},
  {value: 'rounded', label: 'Скругление'},
  {value: 'circle', label: 'Круг'},
];

const BORDER_OPTIONS: {value: CardBorderOption; label: string}[] = [
  {value: 'none', label: 'Нет'},
  {value: 'thin', label: 'Тонкие'},
  {value: 'strong', label: 'Выраженные'},
];

const SLEEP_OPTIONS: {minutes: number | null; label: string}[] = [
  {minutes: null, label: 'Выкл'},
  {minutes: 15, label: '15 м'},
  {minutes: 30, label: '30 м'},
  {minutes: 45, label: '45 м'},
  {minutes: 60, label: '60 м'},
];

function ToggleSwitch({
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
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2] ${
        checked ? 'bg-[#1c85e2]' : 'bg-[#2e333a]'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: {value: T; label: string}[];
  onChange: (val: T) => void;
}) {
  return (
    <div
      className="grid gap-1 p-1 rounded-lg bg-[#07101b] border border-white/[0.06]"
      style={{gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`}}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`h-8 px-1.5 rounded-md text-[11px] sm:text-[12px] font-medium transition-colors cursor-pointer truncate ${
              active
                ? 'bg-[#1c85e2] text-white'
                : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsModal({
  uiScale,
  onChangeUiScale,
  stylePreset,
  onApplyStylePreset,
  customPresets,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onApplyCustomPreset,
  theme,
  onChangeTheme,
  accent,
  onChangeAccent,
  customBgHex,
  onChangeCustomBgHex,
  customAccentHex,
  onChangeCustomAccentHex,
  borderRadius,
  onChangeBorderRadius,
  listDensity,
  onChangeListDensity,
  coverShape,
  onChangeCoverShape,
  cardBorders,
  onChangeCardBorders,
  uiFont,
  onChangeUiFont,
  customFontName,
  onUploadFont,
  onClearFont,
  fontWeight,
  onChangeFontWeight,
  fontScale,
  onChangeFontScale,
  liquidGlass,
  onChangeLiquidGlass,
  animationsEnabled,
  onChangeAnimationsEnabled,
  wallpaper,
  onChangeWallpaper,
  bgDim,
  onChangeBgDim,
  customBgDataUrl,
  onUploadWallpaper,
  onClearWallpaper,
  onResetAppearance,
  eqPreset,
  onChangeEqPreset,
  autoFetchLyrics,
  onChangeAutoFetchLyrics,
  karaokeAutoScroll,
  onChangeKaraokeAutoScroll,
  disableAiGeneration,
  onChangeDisableAiGeneration,
  sleepRemainingSec,
  onSetSleepTimer,
  totalTracks,
  totalPlaylists,
  storageUsedBytes,
  onClearLibrary,
  onClose,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [tab, setTab] = useState<'styles' | 'audio' | 'library'>('styles');
  const [presetName, setPresetName] = useState('');
  const [bgInput, setBgInput] = useState(customBgHex ?? '');
  const [accentInput, setAccentInput] = useState(customAccentHex ?? '');
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBgInput(customBgHex ?? '');
  }, [customBgHex]);

  useEffect(() => {
    setAccentInput(customAccentHex ?? '');
  }, [customAccentHex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeTheme = getThemePreset(theme);
  const activeAccent = getAccentPreset(accent);
  const activeStyle = getStylePreset(stylePreset);
  const activeCustom = customPresets.find((c) => c.id === stylePreset);

  const previewBg = isValidHex(customBgHex) ? customBgHex : activeTheme.canvas;
  const previewCard = activeTheme.card;
  const previewAccent = isValidHex(customAccentHex) ? customAccentHex : activeAccent.accent;
  const previewCoverRadius =
    coverShape === 'square' ? '2px' : coverShape === 'circle' ? '9999px' : '8px';

  const handleSavePreset = () => {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#041118]/85"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Настройки Imbiri"
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-xl bg-[#131a24] border border-white/[0.1] shadow-2xl overflow-hidden"
      >
        {/* Fixed Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.06] bg-[#131a24]">
          <div className="flex items-center gap-3 min-w-0">
            <GooseLogo className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-[#edf1f5] leading-tight truncate">
                Настройки Imbiri
              </h2>
              <p className="text-[12px] text-[#a6b2be] truncate">
                {activeCustom?.name ?? activeStyle?.label ?? 'Индивидуальный стиль'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fixed Tabs Bar */}
        <div className="shrink-0 px-5 py-2.5 border-b border-white/[0.06] bg-[#131a24]">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#07101b] border border-white/[0.06]">
            {(
              [
                {id: 'styles', label: 'Стили', icon: Palette},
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
                  className={`h-8 px-2 rounded-md flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1c85e2] text-white'
                      : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {tab === 'styles' && (
            <>
              {/* Matte Live Preview */}
              <div
                className="imbiri-card-frame rounded-xl border p-4 space-y-3"
                style={{backgroundColor: previewBg, borderColor: 'var(--imbiri-border)'}}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <GooseLogo className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-[#edf1f5] truncate">Imbiri</p>
                      <p className="text-[11px] text-[#a6b2be] truncate">
                        {activeCustom?.name ?? activeStyle?.subtitle ?? 'Пользовательский пресет'}
                      </p>
                    </div>
                  </div>
                  <span
                    className="h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0"
                    style={{
                      backgroundColor: previewAccent,
                      color: 'var(--imbiri-on-accent)',
                    }}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Слушать
                  </span>
                </div>

                <div
                  className="imbiri-card-frame flex items-center gap-3 px-3 py-2.5 rounded-lg border"
                  style={{
                    backgroundColor: previewCard,
                    borderColor:
                      cardBorders === 'none'
                        ? 'transparent'
                        : cardBorders === 'strong'
                          ? 'var(--imbiri-border-strong)'
                          : 'var(--imbiri-border)',
                  }}
                >
                  <div
                    className="w-9 h-9 shrink-0 flex items-center justify-center"
                    style={{
                      borderRadius: previewCoverRadius,
                      background: `linear-gradient(135deg, ${previewAccent}, ${activeAccent.sky})`,
                    }}
                  >
                    <GooseLogo className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-[12px] font-semibold text-[#edf1f5] truncate leading-none">
                      Ночной проспект
                    </p>
                    <div className="h-1 w-full rounded-full bg-[#2e333a] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{width: '64%', backgroundColor: previewAccent}}
                      />
                    </div>
                  </div>
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{backgroundColor: previewAccent, color: 'var(--imbiri-on-accent)'}}
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  </div>
                </div>
              </div>

              {/* Save Custom Preset */}
              <section className="space-y-2.5">
                <p className="text-[13px] font-semibold text-[#edf1f5]">Сохранить свой пресет</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={32}
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSavePreset();
                    }}
                    placeholder="Название пресета (например, Моя тема)"
                    className="flex-1 h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!presetName.trim()}
                    onClick={handleSavePreset}
                    className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-white text-[12px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Сохранить</span>
                  </button>
                </div>

                {customPresets.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {customPresets.map((cp) => {
                      const active = stylePreset === cp.id;
                      const cpTheme = getThemePreset(cp.theme);
                      const cpAccent = getAccentPreset(cp.accent);
                      const bgHex = isValidHex(cp.customBgHex) ? cp.customBgHex : cpTheme.canvas;
                      const accHex = isValidHex(cp.customAccentHex)
                        ? cp.customAccentHex
                        : cpAccent.accent;
                      return (
                        <div
                          key={cp.id}
                          className={`flex items-center gap-2.5 p-2 rounded-lg border ${
                            active
                              ? 'border-[#1c85e2] bg-[#1d2530]'
                              : 'border-white/[0.08] bg-[#1a222c]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onApplyCustomPreset(cp)}
                            className="flex-1 flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                          >
                            <GooseLogo
                              className="w-7 h-7 shrink-0"
                              bgColor={bgHex}
                              accentColor={accHex}
                              skyColor={accHex}
                              beakColor={cpTheme.beak}
                            />
                            <span className="text-[12px] font-semibold text-[#edf1f5] truncate">
                              {cp.name}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomPreset(cp.id)}
                            aria-label={`Удалить пресет ${cp.name}`}
                            className="w-7 h-7 flex items-center justify-center rounded text-[#6d7885] hover:text-[#e3a1a8] hover:bg-[#3a1f24] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Universal Liquid Glass Toggle for ANY theme */}
              <section className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
                <div>
                  <p className="text-[13px] font-semibold text-[#edf1f5]">Жидкое стекло</p>
                  <p className="text-[11px] text-[#6d7885]">
                    Парящие панели и полупрозрачные кнопки поверх фона — работает с любой темой.
                  </p>
                </div>
                <ToggleSwitch
                  checked={liquidGlass}
                  onChange={onChangeLiquidGlass}
                  label="Жидкое стекло"
                />
              </section>

              {/* Built-in Style Presets */}
              <section className="space-y-3 pt-4 border-t border-white/[0.06]">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-[#edf1f5]">Готовые темы</h3>
                  <span className="font-mono tabular-nums text-[11px] text-[#6d7885]">
                    {STYLE_PRESETS.length} тем
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STYLE_PRESETS.map((preset) => {
                    const active = stylePreset === preset.id;
                    const pTheme = getThemePreset(preset.theme);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyStylePreset(preset.id)}
                        className={`flex flex-col gap-2 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] bg-[#1d2530]'
                            : 'border-white/[0.08] bg-[#1a222c] hover:bg-[#20262d]'
                        }`}
                        style={
                          preset.isGlass
                            ? {
                                background:
                                  'linear-gradient(135deg, rgba(56,152,255,0.28) 0%, rgba(124,217,252,0.16) 55%, rgba(99,102,241,0.28) 100%)',
                                borderColor: active ? '#7cd9fc' : 'rgba(255,255,255,0.32)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <GooseLogo
                            className="w-7 h-7 shrink-0"
                            bgColor={pTheme.isLight ? '#18222e' : preset.previewBg}
                            accentColor={preset.previewAccent}
                            skyColor={preset.previewSecondary}
                            beakColor={pTheme.beak}
                          />
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-[#1c85e2] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-[#edf1f5] truncate">
                            {preset.label}
                          </p>
                          <p className="text-[11px] text-[#6d7885] truncate">{preset.subtitle}</p>
                        </div>
                        <div className="flex gap-1">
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

              {/* Custom HEX Colors */}
              <section className="space-y-3 pt-4 border-t border-white/[0.06]">
                <h3 className="text-[13px] font-semibold text-[#edf1f5]">Свои HEX-цвета</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] text-[#a6b2be]">Фон</label>
                      {customBgHex && (
                        <button
                          type="button"
                          onClick={() => onChangeCustomBgHex(undefined)}
                          className="text-[11px] text-[#7cd9fc] hover:underline cursor-pointer"
                        >
                          Сбросить
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={isValidHex(bgInput) ? bgInput : activeTheme.canvas}
                        onChange={(e) => {
                          setBgInput(e.target.value);
                          onChangeCustomBgHex(e.target.value);
                        }}
                        aria-label="Выбрать цвет фона"
                        className="w-9 h-9 rounded-md border border-white/[0.1] bg-transparent cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={bgInput}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          setBgInput(v);
                          if (v === '') onChangeCustomBgHex(undefined);
                          else if (isValidHex(v)) onChangeCustomBgHex(v);
                        }}
                        placeholder={activeTheme.canvas}
                        className="flex-1 h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] font-mono text-[12px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] text-[#a6b2be]">Акцент и гусь</label>
                      {customAccentHex && (
                        <button
                          type="button"
                          onClick={() => onChangeCustomAccentHex(undefined)}
                          className="text-[11px] text-[#7cd9fc] hover:underline cursor-pointer"
                        >
                          Сбросить
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={isValidHex(accentInput) ? accentInput : activeAccent.accent}
                        onChange={(e) => {
                          setAccentInput(e.target.value);
                          onChangeCustomAccentHex(e.target.value);
                        }}
                        aria-label="Выбрать акцентный цвет"
                        className="w-9 h-9 rounded-md border border-white/[0.1] bg-transparent cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        maxLength={7}
                        value={accentInput}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          setAccentInput(v);
                          if (v === '') onChangeCustomAccentHex(undefined);
                          else if (isValidHex(v)) onChangeCustomAccentHex(v);
                        }}
                        placeholder={activeAccent.accent}
                        className="flex-1 h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] font-mono text-[12px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Base Surfaces & Accents */}
              <section className="space-y-2.5 pt-4 border-t border-white/[0.06]">
                <h3 className="text-[13px] font-semibold text-[#edf1f5]">Палитра фона</h3>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5">
                  {THEME_PRESETS.map((preset) => {
                    const active = !customBgHex && theme === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onChangeCustomBgHex(undefined);
                          onChangeTheme(preset.id);
                        }}
                        className={`p-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] bg-[#1d2530]'
                            : 'border-white/[0.07] bg-[#1a222c] hover:bg-[#20262d]'
                        }`}
                      >
                        <div className="flex gap-0.5 mb-1">
                          <span
                            className="h-3 flex-1 rounded-sm"
                            style={{backgroundColor: preset.sidebar}}
                          />
                          <span
                            className="h-3 flex-1 rounded-sm"
                            style={{backgroundColor: preset.canvas}}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-[#edf1f5] block truncate">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5 pt-4 border-t border-white/[0.06]">
                <h3 className="text-[13px] font-semibold text-[#edf1f5]">Акцентный цвет</h3>
                <div className="flex flex-wrap gap-1.5">
                  {ACCENT_PRESETS.map((item) => {
                    const active = !customAccentHex && accent === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onChangeCustomAccentHex(undefined);
                          onChangeAccent(item.id);
                        }}
                        className={`h-7 pl-1.5 pr-2.5 inline-flex items-center gap-1.5 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] bg-[#1d2530] text-[#edf1f5]'
                            : 'border-white/[0.08] bg-[#1a222c] text-[#a6b2be] hover:text-[#edf1f5]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{backgroundColor: item.accent}}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* App Background / Wallpaper */}
              <section className="space-y-3 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-[#edf1f5]">Фон приложения</h3>
                    <p className="text-[11px] text-[#6d7885]">
                      Выберите встроенный фон или загрузите свою картинку.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={wallpaperInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadWallpaper(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => wallpaperInputRef.current?.click()}
                      className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md bg-[#1a222c] hover:bg-[#20262d] border border-white/[0.1] text-[11px] font-medium text-[#edf1f5] cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#7cd9fc]" />
                      <span>Своё фото</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {WALLPAPER_PRESETS.map((wp) => {
                    const active = wallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onChangeWallpaper(wp.id)}
                        className={`relative h-14 rounded-lg overflow-hidden border text-left p-2 flex items-end transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1c85e2] ring-1 ring-[#1c85e2]'
                            : 'border-white/[0.1] hover:border-white/[0.28]'
                        }`}
                        style={{background: wp.background}}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                        <span className="relative z-10 text-[11px] font-semibold text-white drop-shadow truncate">
                          {wp.label}
                        </span>
                        {active && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#1c85e2] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {customBgDataUrl && (
                    <div
                      className={`relative h-14 rounded-lg overflow-hidden border ${
                        wallpaper === 'custom'
                          ? 'border-[#1c85e2] ring-1 ring-[#1c85e2]'
                          : 'border-white/[0.1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onChangeWallpaper('custom')}
                        className="absolute inset-0 w-full h-full cursor-pointer text-left p-2 flex items-end"
                      >
                        <img
                          src={customBgDataUrl}
                          alt="Свой фон"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                        <span className="relative z-10 text-[11px] font-semibold text-white drop-shadow">
                          Своё фото
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={onClearWallpaper}
                        aria-label="Удалить свой фон"
                        title="Удалить свой фон"
                        className="absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full bg-black/65 hover:bg-[#b33b46] text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {wallpaper !== 'none' && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[#a6b2be]">Затемнение фона</span>
                      <span className="font-mono tabular-nums text-[#7cd9fc]">{bgDim}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={bgDim}
                      onChange={(e) => onChangeBgDim(Number(e.target.value))}
                      aria-label="Затемнение фона"
                      className="w-full accent-[#1c85e2] cursor-pointer"
                    />
                  </div>
                )}
              </section>

              {/* Font Picker Grid (each card previews its own font) */}
              <section className="space-y-2.5 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-[13px] font-semibold text-[#edf1f5]">Шрифт интерфейса</h3>
                    <span className="font-mono tabular-nums text-[11px] text-[#6d7885]">
                      {FONT_PRESETS.length + (customFontName ? 1 : 0)} шрифтов
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fontInputRef}
                      type="file"
                      accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) onUploadFont(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fontInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/[0.12] bg-[#1a222c] hover:bg-[#20262d] text-[11px] font-medium text-[#edf1f5] transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#7cd9fc]" />
                      Свой шрифт
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FONT_PRESETS.map((fp) => {
                    const active = uiFont === fp.id;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => onChangeUiFont(fp.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1 min-w-0 ${
                          active
                            ? 'border-[#1c85e2] bg-[#1d2530]'
                            : 'border-white/[0.08] bg-[#1a222c] hover:bg-[#20262d]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-[#a6b2be] truncate">
                            {fp.label}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#7cd9fc] shrink-0" />
                          )}
                        </div>
                        <p
                          className={`imbiri-font-sample text-[#edf1f5] truncate ${
                            fp.id === 'stalinist'
                              ? 'text-[9px]'
                              : fp.id === 'pixel'
                                ? 'text-[9px]'
                                : 'text-[12px]'
                          }`}
                          style={
                            {
                              '--sample-font': fp.family,
                            } as CSSProperties
                          }
                        >
                          {fp.sample}
                        </p>
                      </button>
                    );
                  })}

                  {customFontName && (
                    <div
                      className={`relative p-2.5 rounded-lg border text-left transition-colors min-w-0 ${
                        uiFont === 'custom'
                          ? 'border-[#1c85e2] bg-[#1d2530]'
                          : 'border-white/[0.08] bg-[#1a222c] hover:bg-[#20262d]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onChangeUiFont('custom')}
                        className="w-full text-left space-y-1 cursor-pointer min-w-0 pr-5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-[#a6b2be] truncate">
                            {customFontName}
                          </span>
                          {uiFont === 'custom' && (
                            <Check className="w-3.5 h-3.5 text-[#7cd9fc] shrink-0" />
                          )}
                        </div>
                        <p
                          className="imbiri-font-sample text-[12px] text-[#edf1f5] truncate"
                          style={
                            {
                              '--sample-font': '"ImbiriCustomFont", "Manrope", sans-serif',
                            } as CSSProperties
                          }
                        >
                          КИБЕРПАНК 123
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={onClearFont}
                        aria-label="Удалить свой шрифт"
                        title="Удалить свой шрифт"
                        className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-black/55 hover:bg-[#b33b46] text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Font Weight Slider */}
                <div className="space-y-2 pt-3">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#edf1f5] font-medium">Толщина шрифта</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-[#7cd9fc]">
                        {fontWeight === undefined
                          ? 'Авто'
                          : `${fontWeight} · ${
                              fontWeight <= 300
                                ? 'Тонкий'
                                : fontWeight <= 400
                                  ? 'Обычный'
                                  : fontWeight <= 500
                                    ? 'Средний'
                                    : fontWeight <= 600
                                      ? 'Полужирный'
                                      : fontWeight <= 700
                                        ? 'Жирный'
                                        : 'Сверхжирный'
                            }`}
                      </span>
                      {fontWeight !== undefined && (
                        <button
                          type="button"
                          onClick={() => onChangeFontWeight(undefined)}
                          className="text-[11px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                        >
                          Сброс
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={800}
                    step={100}
                    value={fontWeight ?? 500}
                    onChange={(e) => onChangeFontWeight(Number(e.target.value))}
                    aria-label="Толщина шрифта"
                    className="w-full accent-[#1c85e2] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[#6d7885]">
                    <span>300</span>
                    <span>400</span>
                    <span>500</span>
                    <span>600</span>
                    <span>700</span>
                    <span>800</span>
                  </div>
                </div>

                {/* Font Size Slider */}
                <div className="space-y-2 pt-3 border-t border-white/[0.05]">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#edf1f5] font-medium">Размер шрифта</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-[#7cd9fc]">
                        {Math.round(fontScale * 100)}%
                      </span>
                      {Math.abs(fontScale - 1) > 0.001 && (
                        <button
                          type="button"
                          onClick={() => onChangeFontScale(1)}
                          className="text-[11px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                        >
                          Сброс
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.4}
                    step={0.05}
                    value={fontScale}
                    onChange={(e) => onChangeFontScale(Number(e.target.value))}
                    aria-label="Размер шрифта"
                    className="w-full accent-[#1c85e2] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[#6d7885]">
                    <span>75%</span>
                    <span>100%</span>
                    <span>120%</span>
                    <span>140%</span>
                  </div>
                </div>
              </section>

              {/* Density, Cover Shape, Card Borders */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/[0.06]">
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#edf1f5]">Плотность списков</p>
                  <Segmented
                    value={listDensity}
                    options={DENSITY_OPTIONS}
                    onChange={onChangeListDensity}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#edf1f5]">Форма обложек</p>
                  <Segmented
                    value={coverShape}
                    options={COVER_OPTIONS}
                    onChange={onChangeCoverShape}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#edf1f5]">Рамки карточек</p>
                  <Segmented
                    value={cardBorders}
                    options={BORDER_OPTIONS}
                    onChange={onChangeCardBorders}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#edf1f5]">Форма углов</p>
                  <Segmented
                    value={borderRadius}
                    options={RADIUS_OPTIONS}
                    onChange={onChangeBorderRadius}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <p className="text-[12px] font-semibold text-[#edf1f5]">Масштаб интерфейса</p>
                  <Segmented value={uiScale} options={SCALE_OPTIONS} onChange={onChangeUiScale} />
                </div>
              </section>

              {/* Animations toggle */}
              <section className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
                <div>
                  <p className="text-[13px] font-medium text-[#edf1f5]">Анимации интерфейса</p>
                  <p className="text-[12px] text-[#6d7885]">
                    Плавные переходы при наведении и переключении вкладок.
                  </p>
                </div>
                <ToggleSwitch
                  checked={animationsEnabled}
                  onChange={onChangeAnimationsEnabled}
                  label="Анимации интерфейса"
                />
              </section>
            </>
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
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-lg bg-[#07101b] border border-white/[0.06]">
                  {EQ_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeEqPreset(preset.id)}
                      className={`h-8 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                        eqPreset === preset.id
                          ? 'bg-[#1c85e2] text-white'
                          : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2.5 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-[#edf1f5]">Таймер сна</h3>
                  {sleepRemainingSec !== null && sleepRemainingSec > 0 && (
                    <span className="font-mono tabular-nums text-[12px] text-[#7cd9fc]">
                      Осталось {formatTime(sleepRemainingSec)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[#07101b] border border-white/[0.06]">
                  {SLEEP_OPTIONS.map((opt) => {
                    const isActive = opt.minutes === null && sleepRemainingSec === null;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onSetSleepTimer(opt.minutes)}
                        className={`h-8 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1d2530] text-[#edf1f5]'
                            : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-4 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">Автопоиск текстов</p>
                    <p className="text-[12px] text-[#6d7885]">
                      {disableAiGeneration
                        ? 'Подгружать и сохранять тексты из базы LRCLIB.'
                        : 'Подгружать и сохранять тексты (если нет — напишет ИИ).'}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={autoFetchLyrics}
                    onChange={onChangeAutoFetchLyrics}
                    label="Автопоиск текстов"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">Автопрокрутка караоке</p>
                    <p className="text-[12px] text-[#6d7885]">
                      Плавно проматывать обычные тексты без таймкодов.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={karaokeAutoScroll}
                    onChange={onChangeKaraokeAutoScroll}
                    label="Автопрокрутка караоке"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.06]">
                  <div>
                    <p className="text-[13px] font-medium text-[#edf1f5]">Убрать генерацию треков AI</p>
                    <p className="text-[12px] text-[#6d7885]">
                      Отключает все AI-запросы и скрывает AI-кнопки. «Моя волна» использует только реальные треки из каталогов и медиатеки.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={disableAiGeneration}
                    onChange={onChangeDisableAiGeneration}
                    label="Убрать генерацию треков AI"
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
                  Треки, тексты, таймкоды караоке, плейлисты и пользовательские обложки хранятся локально на устройстве и доступны без интернета.
                </p>
              </section>

              <section className="space-y-2.5 pt-4 border-t border-white/[0.06]">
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
                      <kbd className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#1a222c] text-[#edf1f5]">
                        {key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </section>

              {/* Moved "Очистить медиатеку" into Memory tab */}
              <section className="pt-4 border-t border-white/[0.06] space-y-2.5">
                <h3 className="text-[14px] font-semibold text-[#edf1f5]">Очистка данных</h3>
                <p className="text-[12px] text-[#a6b2be]">
                  Удаляет все локально сохранённые треки, плейлисты и обложки.
                </p>
                {!confirmClear ? (
                  <button
                    type="button"
                    disabled={totalTracks === 0 && totalPlaylists === 0}
                    onClick={() => setConfirmClear(true)}
                    className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-md border border-[#e3a1a8]/30 text-[12px] font-medium text-[#e3a1a8] hover:bg-[#3a1f24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                      className="h-9 px-3.5 rounded-md bg-[#b33b46] hover:bg-[#c84854] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Удалить всё
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="h-9 px-3 rounded-md text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Fixed Footer: Reset + Done */}
        <div className="shrink-0 px-5 py-3 border-t border-white/[0.06] bg-[#131a24] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetAppearance}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#1a222c] hover:bg-[#1d2530] text-[12px] font-medium text-[#a6b2be] hover:text-[#edf1f5] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Сбросить</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
