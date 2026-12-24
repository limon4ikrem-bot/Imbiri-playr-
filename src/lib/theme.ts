import type {
  AccentId,
  BorderRadiusOption,
  EqPreset,
  GlassTone,
  PlayerSettings,
  StylePresetId,
  ThemeId,
  UiFontOption,
} from '../types';

export interface ThemePreset {
  id: ThemeId;
  label: string;
  sidebar: string;
  dock: string;
  bar: string;
  canvas: string;
  surface: string;
  active: string;
  card: string;
  cardHover: string;
  track: string;
  wallpaperA: string;
  wallpaperB: string;
  wallpaperC: string;
  wallpaperBase: string;
}

export interface AccentPreset {
  id: AccentId;
  label: string;
  accent: string;
  hover: string;
  sky: string;
  soft: string;
  onAccent: string;
}

export interface StylePreset {
  id: StylePresetId;
  label: string;
  brandLabel: string;
  subtitle: string;
  theme: ThemeId;
  accent: AccentId;
  borderRadius: BorderRadiusOption;
  compactList: boolean;
  liquidGlass: boolean;
  glassTone: GlassTone;
  glassBlur: number;
  glassOpacity: number;
  showAmbientGlow: boolean;
  previewBg: string;
  previewCard: string;
  previewAccent: string;
  previewSecondary: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'imbiri',
    label: 'Imbiri',
    brandLabel: 'Imbiri',
    subtitle: 'Классика Windows',
    theme: 'midnight',
    accent: 'blue',
    borderRadius: 'rounded',
    compactList: false,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 20,
    glassOpacity: 50,
    showAmbientGlow: false,
    previewBg: '#041118',
    previewCard: '#151d23',
    previewAccent: '#1c85e2',
    previewSecondary: '#7cd9fc',
  },
  {
    id: 'ios26',
    label: 'iOS 26 Glass',
    brandLabel: 'Music',
    subtitle: 'Жидкое стекло',
    theme: 'ios26',
    accent: 'ice',
    borderRadius: 'pill',
    compactList: false,
    liquidGlass: true,
    glassTone: 'crystal',
    glassBlur: 24,
    glassOpacity: 30,
    showAmbientGlow: true,
    previewBg: '#1c3e96',
    previewCard: '#3b88b8',
    previewAccent: '#63d8ff',
    previewSecondary: '#9cf2e6',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    brandLabel: 'Spotify',
    subtitle: 'Уголь и зелёный',
    theme: 'spotify',
    accent: 'green',
    borderRadius: 'pill',
    compactList: false,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 22,
    glassOpacity: 44,
    showAmbientGlow: true,
    previewBg: '#000000',
    previewCard: '#181818',
    previewAccent: '#1db954',
    previewSecondary: '#166534',
  },
  {
    id: 'yandex',
    label: 'Яндекс Музыка',
    brandLabel: 'Яндекс Музыка',
    subtitle: 'Графит и жёлтый',
    theme: 'yandex',
    accent: 'yellow',
    borderRadius: 'rounded',
    compactList: false,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 22,
    glassOpacity: 46,
    showAmbientGlow: true,
    previewBg: '#0b0b0c',
    previewCard: '#1c1c1f',
    previewAccent: '#ffcc00',
    previewSecondary: '#a36b00',
  },
  {
    id: 'soundcloud',
    label: 'SoundCloud',
    brandLabel: 'SoundCloud',
    subtitle: 'Студийный оранж',
    theme: 'soundcloud',
    accent: 'orange',
    borderRadius: 'sharp',
    compactList: true,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 20,
    glassOpacity: 48,
    showAmbientGlow: false,
    previewBg: '#111111',
    previewCard: '#202020',
    previewAccent: '#ff5500',
    previewSecondary: '#b93800',
  },
  {
    id: 'apple',
    label: 'Apple Music',
    brandLabel: 'Music',
    subtitle: 'Коралл и стекло',
    theme: 'apple',
    accent: 'coral',
    borderRadius: 'pill',
    compactList: false,
    liquidGlass: true,
    glassTone: 'dark',
    glassBlur: 26,
    glassOpacity: 40,
    showAmbientGlow: true,
    previewBg: '#16090e',
    previewCard: '#28131b',
    previewAccent: '#fa2d48',
    previewSecondary: '#ff7096',
  },
  {
    id: 'youtube',
    label: 'YouTube Music',
    brandLabel: 'Music',
    subtitle: 'Чёрный и алый',
    theme: 'youtube',
    accent: 'red',
    borderRadius: 'rounded',
    compactList: false,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 22,
    glassOpacity: 46,
    showAmbientGlow: true,
    previewBg: '#030303',
    previewCard: '#1a1a1a',
    previewAccent: '#ff0033',
    previewSecondary: '#7a0a1f',
  },
  {
    id: 'vk',
    label: 'VK Музыка',
    brandLabel: 'VK Музыка',
    subtitle: 'Сланец и синий',
    theme: 'vk',
    accent: 'vkblue',
    borderRadius: 'rounded',
    compactList: false,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 22,
    glassOpacity: 42,
    showAmbientGlow: true,
    previewBg: '#0b1422',
    previewCard: '#16243b',
    previewAccent: '#2787f5',
    previewSecondary: '#66b2ff',
  },
  {
    id: 'tidal',
    label: 'TIDAL',
    brandLabel: 'TIDAL',
    subtitle: 'OLED и бирюза',
    theme: 'tidal',
    accent: 'teal',
    borderRadius: 'sharp',
    compactList: true,
    liquidGlass: false,
    glassTone: 'dark',
    glassBlur: 20,
    glassOpacity: 42,
    showAmbientGlow: false,
    previewBg: '#000000',
    previewCard: '#121518',
    previewAccent: '#32f5e6',
    previewSecondary: '#139e90',
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'midnight',
    label: 'Ночной',
    sidebar: '#041118',
    dock: '#07101b',
    bar: '#131a24',
    canvas: '#151d23',
    surface: '#1a222c',
    active: '#1d2530',
    card: '#20262d',
    cardHover: '#262d36',
    track: '#2e333a',
    wallpaperBase: '#0d2042',
    wallpaperA: '#2458c9',
    wallpaperB: '#3b9eb5',
    wallpaperC: '#78d2e8',
  },
  {
    id: 'ios26',
    label: 'iOS 26',
    sidebar: '#132d63',
    dock: '#102755',
    bar: '#1a3f7d',
    canvas: '#153670',
    surface: '#1e4a8c',
    active: '#255aa3',
    card: '#1f4987',
    cardHover: '#2a5da6',
    track: '#3c6db5',
    wallpaperBase: '#183f7f',
    wallpaperA: '#2952d6',
    wallpaperB: '#53b8b2',
    wallpaperC: '#7dc9ff',
  },
  {
    id: 'ocean',
    label: 'Океан',
    sidebar: '#020b12',
    dock: '#06131f',
    bar: '#0c1b29',
    canvas: '#0e202e',
    surface: '#14293a',
    active: '#193245',
    card: '#182c3b',
    cardHover: '#1e3647',
    track: '#273e50',
    wallpaperBase: '#072235',
    wallpaperA: '#0f6a91',
    wallpaperB: '#2cb3a6',
    wallpaperC: '#6ed4ef',
  },
  {
    id: 'graphite',
    label: 'Графит',
    sidebar: '#0d0e11',
    dock: '#121418',
    bar: '#181b20',
    canvas: '#1b1e24',
    surface: '#22252c',
    active: '#282c35',
    card: '#23262e',
    cardHover: '#2b2f39',
    track: '#373c46',
    wallpaperBase: '#161a22',
    wallpaperA: '#3d4c6b',
    wallpaperB: '#5e768f',
    wallpaperC: '#9ab0c7',
  },
  {
    id: 'oled',
    label: 'OLED',
    sidebar: '#000000',
    dock: '#05070a',
    bar: '#0b0e13',
    canvas: '#080a0e',
    surface: '#11151b',
    active: '#171c24',
    card: '#12161d',
    cardHover: '#1a2029',
    track: '#262c36',
    wallpaperBase: '#060a14',
    wallpaperA: '#1d3c8a',
    wallpaperB: '#165a72',
    wallpaperC: '#4da3e8',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    sidebar: '#000000',
    dock: '#000000',
    bar: '#121212',
    canvas: '#121212',
    surface: '#181818',
    active: '#242424',
    card: '#1a1a1a',
    cardHover: '#282828',
    track: '#3e3e3e',
    wallpaperBase: '#061a0e',
    wallpaperA: '#1db954',
    wallpaperB: '#0c7046',
    wallpaperC: '#4ade80',
  },
  {
    id: 'yandex',
    label: 'Яндекс',
    sidebar: '#0a0a0b',
    dock: '#0f0f11',
    bar: '#141416',
    canvas: '#161619',
    surface: '#1d1d21',
    active: '#26262b',
    card: '#1e1e22',
    cardHover: '#2a2a30',
    track: '#383840',
    wallpaperBase: '#1d1504',
    wallpaperA: '#c98800',
    wallpaperB: '#944a00',
    wallpaperC: '#ffd12e',
  },
  {
    id: 'soundcloud',
    label: 'SoundCloud',
    sidebar: '#0e0e0e',
    dock: '#121212',
    bar: '#171717',
    canvas: '#141414',
    surface: '#1e1e1e',
    active: '#282828',
    card: '#1f1f1f',
    cardHover: '#2c2c2c',
    track: '#3a3a3a',
    wallpaperBase: '#1c0d06',
    wallpaperA: '#cc4400',
    wallpaperB: '#852d14',
    wallpaperC: '#ff8a4c',
  },
  {
    id: 'apple',
    label: 'Apple Music',
    sidebar: '#13070b',
    dock: '#1a0a10',
    bar: '#221017',
    canvas: '#1b0c12',
    surface: '#29141d',
    active: '#361b26',
    card: '#2c151f',
    cardHover: '#3a1d2a',
    track: '#4d2738',
    wallpaperBase: '#240814',
    wallpaperA: '#d91f48',
    wallpaperB: '#6a2fb8',
    wallpaperC: '#ff7da0',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    sidebar: '#030303',
    dock: '#080808',
    bar: '#141414',
    canvas: '#0b0b0b',
    surface: '#181818',
    active: '#252525',
    card: '#1a1a1a',
    cardHover: '#262626',
    track: '#3a3a3a',
    wallpaperBase: '#180408',
    wallpaperA: '#b80024',
    wallpaperB: '#4d1328',
    wallpaperC: '#ff526d',
  },
  {
    id: 'vk',
    label: 'VK Музыка',
    sidebar: '#08111f',
    dock: '#0b1628',
    bar: '#122138',
    canvas: '#0d192c',
    surface: '#152742',
    active: '#1c3354',
    card: '#162844',
    cardHover: '#1f375b',
    track: '#2c4870',
    wallpaperBase: '#0b1c3c',
    wallpaperA: '#1d69db',
    wallpaperB: '#189ab4',
    wallpaperC: '#77c2ff',
  },
  {
    id: 'tidal',
    label: 'TIDAL',
    sidebar: '#000000',
    dock: '#040608',
    bar: '#0b0e11',
    canvas: '#050709',
    surface: '#101418',
    active: '#192026',
    card: '#11161b',
    cardHover: '#1a2128',
    track: '#29323b',
    wallpaperBase: '#041214',
    wallpaperA: '#136e73',
    wallpaperB: '#0c3b54',
    wallpaperC: '#38f2e6',
  },
];

export const ACCENT_PRESETS: AccentPreset[] = [
  {id: 'blue', label: 'Синий', accent: '#1c85e2', hover: '#2b94f0', sky: '#7cd9fc', soft: '#12283e', onAccent: '#ffffff'},
  {id: 'ice', label: 'Аква', accent: '#259cf5', hover: '#42afff', sky: '#9ee8ff', soft: '#123866', onAccent: '#ffffff'},
  {id: 'green', label: 'Spotify', accent: '#1db954', hover: '#1ed760', sky: '#72f0a0', soft: '#0d2616', onAccent: '#09120c'},
  {id: 'yellow', label: 'Яндекс', accent: '#ffcc00', hover: '#ffd633', sky: '#ffe470', soft: '#2b2406', onAccent: '#111111'},
  {id: 'orange', label: 'Оранж', accent: '#ff5500', hover: '#ff6e26', sky: '#ff9e6b', soft: '#331507', onAccent: '#ffffff'},
  {id: 'coral', label: 'Коралл', accent: '#fa2d48', hover: '#ff4760', sky: '#ff8da0', soft: '#38121c', onAccent: '#ffffff'},
  {id: 'red', label: 'Алый', accent: '#ff0033', hover: '#ff2954', sky: '#ff7d97', soft: '#360a13', onAccent: '#ffffff'},
  {id: 'vkblue', label: 'VK Синий', accent: '#2787f5', hover: '#4298ff', sky: '#8fc5ff', soft: '#10294a', onAccent: '#ffffff'},
  {id: 'teal', label: 'Бирюза', accent: '#139e90', hover: '#1bb5a6', sky: '#7ce0cf', soft: '#0f2e2c', onAccent: '#ffffff'},
  {id: 'indigo', label: 'Индиго', accent: '#5b6ce0', hover: '#7080ee', sky: '#aeb9ff', soft: '#171d3d', onAccent: '#ffffff'},
  {id: 'violet', label: 'Фиалка', accent: '#8e55d6', hover: '#a16be6', sky: '#cfa8ff', soft: '#241738', onAccent: '#ffffff'},
  {id: 'amber', label: 'Янтарь', accent: '#c97b18', hover: '#de8c22', sky: '#f7c986', soft: '#302210', onAccent: '#111111'},
  {id: 'rose', label: 'Роза', accent: '#c95374', hover: '#dc6687', sky: '#f3a6bc', soft: '#341722', onAccent: '#ffffff'},
];

export const EQ_PRESETS: {id: EqPreset; label: string; bass: number; mid: number; treble: number}[] = [
  {id: 'flat', label: 'Выкл', bass: 0, mid: 0, treble: 0},
  {id: 'bass', label: 'Бас', bass: 7, mid: -1, treble: 1},
  {id: 'vocal', label: 'Вокал', bass: -2, mid: 5, treble: 2},
  {id: 'rock', label: 'Рок', bass: 5, mid: -1, treble: 5},
  {id: 'electronic', label: 'Электро', bass: 6, mid: -2, treble: 6},
  {id: 'night', label: 'Ночь', bass: -3, mid: 2, treble: -4},
];

export function getStylePreset(id?: StylePresetId): StylePreset | undefined {
  return STYLE_PRESETS.find((p) => p.id === id);
}

export function getThemePreset(id?: ThemeId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

export function getAccentPreset(id?: AccentId): AccentPreset {
  return ACCENT_PRESETS.find((a) => a.id === id) ?? ACCENT_PRESETS[0];
}

export function getEqGains(id?: EqPreset): {bass: number; mid: number; treble: number} {
  const found = EQ_PRESETS.find((e) => e.id === id) ?? EQ_PRESETS[0];
  return {bass: found.bass, mid: found.mid, treble: found.treble};
}

export function applyThemeToDocument(
  themeId?: ThemeId,
  accentId?: AccentId,
  options?: Pick<
    PlayerSettings,
    | 'liquidGlass'
    | 'glassTone'
    | 'glassBlur'
    | 'glassOpacity'
    | 'borderRadius'
    | 'uiFont'
    | 'showAmbientGlow'
  >,
): void {
  const root = document.documentElement;
  const theme = getThemePreset(themeId);
  const accent = getAccentPreset(accentId);
  const liquidGlass = Boolean(options?.liquidGlass);
  const glassTone: GlassTone = options?.glassTone ?? (theme.id === 'ios26' ? 'crystal' : 'dark');
  const glassBlur = Math.max(6, Math.min(40, Math.round(options?.glassBlur ?? 24)));
  const glassOpacity = Math.max(18, Math.min(82, Math.round(options?.glassOpacity ?? 34)));
  const borderRadius: BorderRadiusOption = options?.borderRadius ?? 'rounded';
  const uiFont: UiFontOption = options?.uiFont ?? 'manrope';
  const ambientGlow = options?.showAmbientGlow ?? liquidGlass;

  root.dataset.theme = theme.id;
  root.dataset.accent = accent.id;
  root.dataset.glass = liquidGlass ? 'on' : 'off';
  root.dataset.glassTone = glassTone;
  root.dataset.radius = borderRadius;
  root.dataset.font = uiFont;
  root.dataset.ambient = ambientGlow ? 'on' : 'off';

  root.style.setProperty('--imbiri-sidebar', theme.sidebar);
  root.style.setProperty('--imbiri-dock', theme.dock);
  root.style.setProperty('--imbiri-bar', theme.bar);
  root.style.setProperty('--imbiri-canvas', theme.canvas);
  root.style.setProperty('--imbiri-surface', theme.surface);
  root.style.setProperty('--imbiri-active', theme.active);
  root.style.setProperty('--imbiri-card', theme.card);
  root.style.setProperty('--imbiri-card-hover', theme.cardHover);
  root.style.setProperty('--imbiri-track', theme.track);

  root.style.setProperty('--imbiri-wp-base', theme.wallpaperBase);
  root.style.setProperty('--imbiri-wp-a', theme.wallpaperA);
  root.style.setProperty('--imbiri-wp-b', theme.wallpaperB);
  root.style.setProperty('--imbiri-wp-c', theme.wallpaperC);

  root.style.setProperty('--imbiri-accent', accent.accent);
  root.style.setProperty('--imbiri-accent-hover', accent.hover);
  root.style.setProperty('--imbiri-sky', accent.sky);
  root.style.setProperty('--imbiri-accent-soft', accent.soft);
  root.style.setProperty('--imbiri-on-accent', accent.onAccent);

  root.style.setProperty('--imbiri-glass-blur', `${glassBlur}px`);
  root.style.setProperty('--imbiri-glass-alpha', `${glassOpacity}%`);
}
