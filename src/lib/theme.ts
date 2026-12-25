import type {
  AccentId,
  BorderRadiusOption,
  CardBorderOption,
  CoverShapeOption,
  EqPreset,
  ListDensityOption,
  PlayerSettings,
  StylePresetId,
  ThemeId,
  UiFontOption,
  WallpaperId,
} from '../types';

export interface ThemePreset {
  id: ThemeId;
  label: string;
  isLight?: boolean;
  sidebar: string;
  dock: string;
  bar: string;
  canvas: string;
  surface: string;
  active: string;
  card: string;
  cardHover: string;
  track: string;
  beak: string;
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
  id: Exclude<StylePresetId, `custom-${string}`>;
  label: string;
  subtitle: string;
  theme: ThemeId;
  accent: AccentId;
  borderRadius: BorderRadiusOption;
  listDensity: ListDensityOption;
  coverShape: CoverShapeOption;
  cardBorders: CardBorderOption;
  wallpaper?: WallpaperId;
  isGlass?: boolean;
  previewBg: string;
  previewCard: string;
  previewAccent: string;
  previewSecondary: string;
}

export interface FontPreset {
  id: UiFontOption;
  label: string;
  sample: string;
  family: string;
}

export interface WallpaperPreset {
  id: Exclude<WallpaperId, 'custom'>;
  label: string;
  background: string;
}

export const FONT_PRESETS: FontPreset[] = [
  {id: 'manrope', label: 'Manrope', sample: 'Привет 123', family: '"Manrope", "Segoe UI", system-ui, sans-serif'},
  {id: 'stalinist', label: 'Stalinist One', sample: 'КИБЕРПАНК 12', family: '"Stalinist One", "Manrope", sans-serif'},
  {id: 'russo', label: 'Russo One', sample: 'МУЗЫКА 2025', family: '"Russo One", "Manrope", sans-serif'},
  {id: 'unbounded', label: 'Unbounded', sample: 'Звук и стиль', family: '"Unbounded", "Manrope", sans-serif'},
  {id: 'exo2', label: 'Exo 2', sample: 'Плейлист 123', family: '"Exo 2", "Manrope", sans-serif'},
  {id: 'rubik', label: 'Rubik', sample: 'Моя волна', family: '"Rubik", "Manrope", sans-serif'},
  {id: 'comic', label: 'Comic Sans', sample: 'Весёлый звук 123', family: '"Comic Sans MS", "Comic Sans", "Pangolin", cursive, sans-serif'},
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    sample: 'КИБЕРПАНК 2077',
    family: '"Cyberpunk(RUS BY LYAJKA)", "Cyberpunk RUS", "Cyberpunk", "Tektur", "Russo One", sans-serif',
  },
  {id: 'pixel', label: 'Press Start 2P', sample: 'PLAY 8-BIT', family: '"Press Start 2P", monospace'},
  {id: 'mono', label: 'JetBrains Mono', sample: '03:42 // MP3', family: '"JetBrains Mono", ui-monospace, monospace'},
  {id: 'system', label: 'Системный', sample: 'Стандарт ОС', family: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", system-ui, sans-serif'},
];

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {id: 'none', label: 'Без фона', background: 'linear-gradient(135deg, #10161e 0%, #1d2633 100%)'},
  {
    id: 'ios-wave',
    label: 'Волна iOS',
    background:
      'radial-gradient(circle at 22% 88%, #38bdf8 0%, #2563eb 42%, transparent 72%), radial-gradient(circle at 78% 18%, #6366f1 0%, #3b59c8 45%, #1d4ed8 100%)',
  },
  {
    id: 'aurora',
    label: 'Северное сияние',
    background: 'linear-gradient(135deg, #0b1026 0%, #2d1b69 40%, #0f766e 78%, #10b981 100%)',
  },
  {
    id: 'sunset',
    label: 'Закат',
    background: 'linear-gradient(135deg, #1f1024 0%, #7c2d4d 38%, #c2410c 72%, #f59e0b 100%)',
  },
  {
    id: 'emerald',
    label: 'Изумруд',
    background: 'linear-gradient(135deg, #051614 0%, #0d3b3e 45%, #146356 80%, #34d399 100%)',
  },
  {
    id: 'carbon',
    label: 'Карбон',
    background: 'repeating-linear-gradient(135deg, #11151d 0px, #11151d 8px, #181e29 8px, #181e29 16px)',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'imbiri',
    label: 'Imbiri',
    subtitle: 'Матовый синий',
    theme: 'midnight',
    accent: 'blue',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#041118',
    previewCard: '#151d23',
    previewAccent: '#1c85e2',
    previewSecondary: '#7cd9fc',
  },
  {
    id: 'ios-glass',
    label: 'Стекло iOS',
    subtitle: 'Жидкое стекло и волна',
    theme: 'ios-glass',
    accent: 'ice',
    borderRadius: 'pill',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    wallpaper: 'ios-wave',
    isGlass: true,
    previewBg: '#2b57b8',
    previewCard: 'rgba(255,255,255,0.22)',
    previewAccent: '#2ea8ff',
    previewSecondary: '#7ee0ff',
  },
  {
    id: 'ios-matte',
    label: 'Cobalt Matte',
    subtitle: 'Плотный кобальт',
    theme: 'ios-matte',
    accent: 'ice',
    borderRadius: 'pill',
    listDensity: 'spacious',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#0e2247',
    previewCard: '#1a3870',
    previewAccent: '#47b8ff',
    previewSecondary: '#9ee8ff',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    subtitle: 'Уголь и зелёный',
    theme: 'spotify',
    accent: 'green',
    borderRadius: 'pill',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'none',
    previewBg: '#000000',
    previewCard: '#181818',
    previewAccent: '#1db954',
    previewSecondary: '#166534',
  },
  {
    id: 'yandex',
    label: 'Яндекс Музыка',
    subtitle: 'Графит и жёлтый',
    theme: 'yandex',
    accent: 'yellow',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#0b0b0c',
    previewCard: '#1c1c1f',
    previewAccent: '#ffcc00',
    previewSecondary: '#a36b00',
  },
  {
    id: 'soundcloud',
    label: 'SoundCloud',
    subtitle: 'Студийный оранж',
    theme: 'soundcloud',
    accent: 'orange',
    borderRadius: 'sharp',
    listDensity: 'compact',
    coverShape: 'square',
    cardBorders: 'thin',
    previewBg: '#111111',
    previewCard: '#202020',
    previewAccent: '#ff5500',
    previewSecondary: '#b93800',
  },
  {
    id: 'apple',
    label: 'Apple Music',
    subtitle: 'Коралл и обсидиан',
    theme: 'apple',
    accent: 'coral',
    borderRadius: 'pill',
    listDensity: 'spacious',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#14080d',
    previewCard: '#241219',
    previewAccent: '#fa2d48',
    previewSecondary: '#ff7096',
  },
  {
    id: 'youtube',
    label: 'YouTube Music',
    subtitle: 'Чёрный и алый',
    theme: 'youtube',
    accent: 'red',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'square',
    cardBorders: 'thin',
    previewBg: '#030303',
    previewCard: '#1a1a1a',
    previewAccent: '#ff0033',
    previewSecondary: '#7a0a1f',
  },
  {
    id: 'vk',
    label: 'VK Музыка',
    subtitle: 'Сланец и синий',
    theme: 'vk',
    accent: 'vkblue',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#0b1422',
    previewCard: '#16243b',
    previewAccent: '#2787f5',
    previewSecondary: '#66b2ff',
  },
  {
    id: 'tidal',
    label: 'TIDAL',
    subtitle: 'OLED и бирюза',
    theme: 'tidal',
    accent: 'teal',
    borderRadius: 'sharp',
    listDensity: 'compact',
    coverShape: 'square',
    cardBorders: 'thin',
    previewBg: '#000000',
    previewCard: '#121518',
    previewAccent: '#32f5e6',
    previewSecondary: '#139e90',
  },
  {
    id: 'deezer',
    label: 'Deezer',
    subtitle: 'Слива и фиолет',
    theme: 'deezer',
    accent: 'violet',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#0f0916',
    previewCard: '#20152e',
    previewAccent: '#a238ff',
    previewSecondary: '#d09cff',
  },
  {
    id: 'winamp',
    label: 'Winamp Classic',
    subtitle: 'Ретро и лайм',
    theme: 'winamp',
    accent: 'lime',
    borderRadius: 'sharp',
    listDensity: 'compact',
    coverShape: 'square',
    cardBorders: 'strong',
    previewBg: '#191c24',
    previewCard: '#252936',
    previewAccent: '#39e75f',
    previewSecondary: '#c0a23f',
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    subtitle: 'Неон и жёлтый',
    theme: 'cyberpunk',
    accent: 'cyber',
    borderRadius: 'sharp',
    listDensity: 'normal',
    coverShape: 'square',
    cardBorders: 'strong',
    previewBg: '#0b0a17',
    previewCard: '#1a1730',
    previewAccent: '#fcee0a',
    previewSecondary: '#00f0ff',
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    subtitle: 'Сумерки и неон',
    theme: 'synthwave',
    accent: 'pink',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#160d26',
    previewCard: '#271740',
    previewAccent: '#ff2e97',
    previewSecondary: '#4ce8ff',
  },
  {
    id: 'forest',
    label: 'Forest Matte',
    subtitle: 'Хвоя и изумруд',
    theme: 'forest',
    accent: 'emerald',
    borderRadius: 'rounded',
    listDensity: 'spacious',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#0a1410',
    previewCard: '#16261f',
    previewAccent: '#48b882',
    previewSecondary: '#98e0bc',
  },
  {
    id: 'minimal-light',
    label: 'Minimal Light',
    subtitle: 'Светлый матовый',
    theme: 'minimal-light',
    accent: 'steel',
    borderRadius: 'rounded',
    listDensity: 'spacious',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#e8edf2',
    previewCard: '#ffffff',
    previewAccent: '#1d6fe2',
    previewSecondary: '#7daef2',
  },
  {
    id: 'sepia',
    label: 'Sepia',
    subtitle: 'Тёплый пергамент',
    theme: 'sepia',
    accent: 'terracotta',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#e4d8c2',
    previewCard: '#f7f1e5',
    previewAccent: '#a45a28',
    previewSecondary: '#d89b66',
  },
  {
    id: 'dracula',
    label: 'Dracula',
    subtitle: 'Лаванда и сланец',
    theme: 'dracula',
    accent: 'indigo',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#1e1f29',
    previewCard: '#313444',
    previewAccent: '#bd93f9',
    previewSecondary: '#ff79c6',
  },
  {
    id: 'nord',
    label: 'Nord',
    subtitle: 'Арктический лёд',
    theme: 'nord',
    accent: 'frost',
    borderRadius: 'rounded',
    listDensity: 'normal',
    coverShape: 'rounded',
    cardBorders: 'thin',
    previewBg: '#242933',
    previewCard: '#3b4252',
    previewAccent: '#88c0d0',
    previewSecondary: '#81a1c1',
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
    beak: '#ff9624',
  },
  {
    id: 'ios-glass',
    label: 'Стекло iOS',
    sidebar: '#1d3f8a',
    dock: '#204596',
    bar: '#2852ad',
    canvas: '#1b3d85',
    surface: '#2b58b8',
    active: '#396cd4',
    card: '#2c5ab8',
    cardHover: '#3b6cd1',
    track: '#4e7fe0',
    beak: '#ffa233',
  },
  {
    id: 'ios-matte',
    label: 'Кобальт',
    sidebar: '#0c1d3e',
    dock: '#102650',
    bar: '#153166',
    canvas: '#122a58',
    surface: '#193770',
    active: '#21458a',
    card: '#1a3870',
    cardHover: '#224587',
    track: '#3159a3',
    beak: '#ff9f2e',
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
    beak: '#ff9a2e',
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
    beak: '#f59e0b',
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
    beak: '#ff9824',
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
    beak: '#ffd166',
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
    beak: '#ff6624',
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
    beak: '#ffc44d',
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
    beak: '#ffb366',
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
    beak: '#ffbe3d',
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
    beak: '#ff9c29',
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
    beak: '#ffc145',
  },
  {
    id: 'deezer',
    label: 'Deezer',
    sidebar: '#0f0916',
    dock: '#150d1f',
    bar: '#1c1229',
    canvas: '#180f24',
    surface: '#231733',
    active: '#2e1f42',
    card: '#241835',
    cardHover: '#312147',
    track: '#43305e',
    beak: '#ffae3d',
  },
  {
    id: 'winamp',
    label: 'Winamp',
    sidebar: '#14171f',
    dock: '#181b24',
    bar: '#222633',
    canvas: '#1c1f29',
    surface: '#262b38',
    active: '#313747',
    card: '#282d3b',
    cardHover: '#33394a',
    track: '#434a5e',
    beak: '#f2c94c',
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    sidebar: '#090814',
    dock: '#0e0c1f',
    bar: '#16132b',
    canvas: '#110e24',
    surface: '#1c1836',
    active: '#28224a',
    card: '#1d1938',
    cardHover: '#28234a',
    track: '#383066',
    beak: '#00f0ff',
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    sidebar: '#120a21',
    dock: '#180e2b',
    bar: '#22143a',
    canvas: '#1b0f30',
    surface: '#281842',
    active: '#341f54',
    card: '#291944',
    cardHover: '#372159',
    track: '#4d3078',
    beak: '#ffba42',
  },
  {
    id: 'forest',
    label: 'Forest Matte',
    sidebar: '#08120e',
    dock: '#0c1a14',
    bar: '#13241c',
    canvas: '#101f18',
    surface: '#182b22',
    active: '#20382d',
    card: '#192d24',
    cardHover: '#223b30',
    track: '#2f4f40',
    beak: '#f2b144',
  },
  {
    id: 'minimal-light',
    label: 'Light',
    isLight: true,
    sidebar: '#e8edf2',
    dock: '#f0f3f7',
    bar: '#ffffff',
    canvas: '#f4f6f9',
    surface: '#eaeff5',
    active: '#dfe7f1',
    card: '#ffffff',
    cardHover: '#edf2f7',
    track: '#d3dce6',
    beak: '#f0821f',
  },
  {
    id: 'sepia',
    label: 'Sepia',
    isLight: true,
    sidebar: '#e3d6be',
    dock: '#eadfc9',
    bar: '#f5efe2',
    canvas: '#efe6d5',
    surface: '#e8dcc7',
    active: '#decfb4',
    card: '#f8f2e7',
    cardHover: '#efe4d0',
    track: '#d1c0a3',
    beak: '#d96b27',
  },
  {
    id: 'dracula',
    label: 'Dracula',
    sidebar: '#1d1e27',
    dock: '#21222c',
    bar: '#282a36',
    canvas: '#242632',
    surface: '#2f3241',
    active: '#393d4f',
    card: '#313444',
    cardHover: '#3d4155',
    track: '#4f546d',
    beak: '#ffb86c',
  },
  {
    id: 'nord',
    label: 'Nord',
    sidebar: '#232831',
    dock: '#292f3a',
    bar: '#2e3440',
    canvas: '#2b303c',
    surface: '#353c4a',
    active: '#404859',
    card: '#3b4252',
    cardHover: '#434c5e',
    track: '#4c566a',
    beak: '#ebcb8b',
  },
];

export const ACCENT_PRESETS: AccentPreset[] = [
  {id: 'blue', label: 'Синий', accent: '#1c85e2', hover: '#2b94f0', sky: '#7cd9fc', soft: '#12283e', onAccent: '#ffffff'},
  {id: 'ice', label: 'Кобальт', accent: '#3ba6ff', hover: '#57b5ff', sky: '#9ee8ff', soft: '#14335e', onAccent: '#071526'},
  {id: 'green', label: 'Spotify', accent: '#1db954', hover: '#1ed760', sky: '#72f0a0', soft: '#0d2616', onAccent: '#09120c'},
  {id: 'yellow', label: 'Яндекс', accent: '#ffcc00', hover: '#ffd633', sky: '#ffe470', soft: '#2b2406', onAccent: '#111111'},
  {id: 'orange', label: 'Оранж', accent: '#ff5500', hover: '#ff6e26', sky: '#ff9e6b', soft: '#331507', onAccent: '#ffffff'},
  {id: 'coral', label: 'Коралл', accent: '#fa2d48', hover: '#ff4760', sky: '#ff8da0', soft: '#38121c', onAccent: '#ffffff'},
  {id: 'red', label: 'Алый', accent: '#ff0033', hover: '#ff2954', sky: '#ff7d97', soft: '#360a13', onAccent: '#ffffff'},
  {id: 'vkblue', label: 'VK Синий', accent: '#2787f5', hover: '#4298ff', sky: '#8fc5ff', soft: '#10294a', onAccent: '#ffffff'},
  {id: 'teal', label: 'Бирюза', accent: '#139e90', hover: '#1bb5a6', sky: '#7ce0cf', soft: '#0f2e2c', onAccent: '#ffffff'},
  {id: 'violet', label: 'Deezer', accent: '#a238ff', hover: '#b35eff', sky: '#d7a8ff', soft: '#291242', onAccent: '#ffffff'},
  {id: 'lime', label: 'Winamp', accent: '#39e75f', hover: '#58f078', sky: '#9ffab3', soft: '#102c18', onAccent: '#08140b'},
  {id: 'cyber', label: 'Cyber', accent: '#fcee0a', hover: '#fff34d', sky: '#00f0ff', soft: '#333006', onAccent: '#0b0a17'},
  {id: 'pink', label: 'Synth', accent: '#ff2e97', hover: '#ff52aa', sky: '#ff95cb', soft: '#381028', onAccent: '#ffffff'},
  {id: 'emerald', label: 'Лес', accent: '#48b882', hover: '#5ec996', sky: '#98e0bc', soft: '#122e22', onAccent: '#07140e'},
  {id: 'steel', label: 'Сталь', accent: '#1d6fe2', hover: '#3080f0', sky: '#5c9df2', soft: '#d8e6f8', onAccent: '#ffffff'},
  {id: 'terracotta', label: 'Сепия', accent: '#a45a28', hover: '#b86832', sky: '#d48a54', soft: '#e5cfba', onAccent: '#ffffff'},
  {id: 'indigo', label: 'Dracula', accent: '#bd93f9', hover: '#cda9ff', sky: '#e2ccff', soft: '#2c2542', onAccent: '#181421'},
  {id: 'frost', label: 'Nord', accent: '#88c0d0', hover: '#9bcdd9', sky: '#b5dce6', soft: '#2d3f4a', onAccent: '#1b2229'},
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

export function isValidHex(value?: string): value is string {
  return Boolean(value && /^#[0-9a-fA-F]{6}$/.test(value.trim()));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function mixHex(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    ar + (br - ar) * weightB,
    ag + (bg - ag) * weightB,
    ab + (bb - ab) * weightB,
  );
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getStylePreset(id?: StylePresetId): StylePreset | undefined {
  if (!id || id.startsWith('custom-')) return undefined;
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
    | 'customBgHex'
    | 'customAccentHex'
    | 'borderRadius'
    | 'uiFont'
    | 'fontWeight'
    | 'fontScale'
    | 'liquidGlass'
    | 'listDensity'
    | 'coverShape'
    | 'cardBorders'
    | 'animationsEnabled'
    | 'wallpaper'
    | 'bgDim'
  >,
): void {
  const root = document.documentElement;
  const baseTheme = getThemePreset(themeId);
  const baseAccent = getAccentPreset(accentId);

  const hasCustomBg = isValidHex(options?.customBgHex);
  const hasCustomAccent = isValidHex(options?.customAccentHex);

  let sidebar = baseTheme.sidebar;
  let dock = baseTheme.dock;
  let bar = baseTheme.bar;
  let canvas = baseTheme.canvas;
  let surface = baseTheme.surface;
  let active = baseTheme.active;
  let card = baseTheme.card;
  let cardHover = baseTheme.cardHover;
  let track = baseTheme.track;
  let isLight = Boolean(baseTheme.isLight);

  if (hasCustomBg && options?.customBgHex) {
    const hex = options.customBgHex.trim();
    isLight = relativeLuminance(hex) > 0.45;
    if (isLight) {
      canvas = hex;
      sidebar = mixHex(hex, '#000000', 0.06);
      dock = mixHex(hex, '#000000', 0.04);
      bar = mixHex(hex, '#ffffff', 0.55);
      surface = mixHex(hex, '#000000', 0.05);
      active = mixHex(hex, '#000000', 0.1);
      card = mixHex(hex, '#ffffff', 0.65);
      cardHover = mixHex(hex, '#000000', 0.04);
      track = mixHex(hex, '#000000', 0.14);
    } else {
      canvas = hex;
      sidebar = mixHex(hex, '#000000', 0.36);
      dock = mixHex(hex, '#000000', 0.24);
      bar = mixHex(hex, '#ffffff', 0.04);
      surface = mixHex(hex, '#ffffff', 0.06);
      active = mixHex(hex, '#ffffff', 0.11);
      card = mixHex(hex, '#ffffff', 0.08);
      cardHover = mixHex(hex, '#ffffff', 0.13);
      track = mixHex(hex, '#ffffff', 0.18);
    }
  }

  let accent = baseAccent.accent;
  let accentHover = baseAccent.hover;
  let sky = baseAccent.sky;
  let soft = baseAccent.soft;
  let onAccent = baseAccent.onAccent;

  if (hasCustomAccent && options?.customAccentHex) {
    accent = options.customAccentHex.trim();
    accentHover = mixHex(accent, '#ffffff', 0.14);
    sky = isLight ? mixHex(accent, '#000000', 0.18) : mixHex(accent, '#ffffff', 0.38);
    soft = isLight ? mixHex(accent, '#ffffff', 0.82) : mixHex(accent, canvas, 0.78);
    onAccent = relativeLuminance(accent) > 0.44 ? '#111111' : '#ffffff';
  } else if (isLight) {
    // Keep soft highlight readable on light themes when using a dark accent preset
    soft = mixHex(accent, '#ffffff', 0.82);
    sky = mixHex(accent, '#000000', 0.18);
  }

  const borderRadius: BorderRadiusOption = options?.borderRadius ?? 'rounded';
  const uiFont: UiFontOption = options?.uiFont ?? 'manrope';
  const listDensity: ListDensityOption = options?.listDensity ?? 'normal';
  const coverShape: CoverShapeOption = options?.coverShape ?? 'rounded';
  const cardBorders: CardBorderOption = options?.cardBorders ?? 'thin';
  const animationsEnabled = options?.animationsEnabled !== false;
  const liquidGlass =
    typeof options?.liquidGlass === 'boolean' ? options.liquidGlass : baseTheme.id === 'ios-glass';
  const wallpaper: WallpaperId =
    options?.wallpaper ?? (baseTheme.id === 'ios-glass' ? 'ios-wave' : 'none');
  const rawDim =
    typeof options?.bgDim === 'number' && Number.isFinite(options.bgDim)
      ? options.bgDim
      : baseTheme.id === 'ios-glass'
        ? 8
        : 35;
  const bgDim = Math.max(0, Math.min(80, rawDim));

  const validFontWeight =
    typeof options?.fontWeight === 'number' && Number.isFinite(options.fontWeight)
      ? Math.max(300, Math.min(800, Math.round(options.fontWeight / 100) * 100))
      : null;

  const validFontScale =
    typeof options?.fontScale === 'number' && Number.isFinite(options.fontScale)
      ? Math.max(0.75, Math.min(1.4, Math.round(options.fontScale * 20) / 20))
      : 1;

  root.dataset.theme = hasCustomBg ? (baseTheme.id === 'ios-glass' ? 'ios-glass' : 'custom') : baseTheme.id;
  root.dataset.accent = hasCustomAccent ? 'custom' : baseAccent.id;
  root.dataset.scheme = isLight && baseTheme.id !== 'ios-glass' ? 'light' : 'dark';
  root.dataset.glass = liquidGlass ? 'on' : 'off';
  root.dataset.radius = borderRadius;
  root.dataset.font = uiFont;
  if (validFontWeight !== null) {
    root.dataset.fontWeight = String(validFontWeight);
    root.style.setProperty('--imbiri-font-weight', String(validFontWeight));
    root.style.setProperty(
      '--imbiri-font-weight-strong',
      String(Math.min(800, validFontWeight + 100)),
    );
  } else {
    delete root.dataset.fontWeight;
    root.style.removeProperty('--imbiri-font-weight');
    root.style.removeProperty('--imbiri-font-weight-strong');
  }
  root.style.setProperty('--imbiri-font-scale', String(validFontScale));
  if (Math.abs(validFontScale - 1) > 0.001) {
    root.dataset.fontScale = 'custom';
  } else {
    delete root.dataset.fontScale;
  }
  root.dataset.density = listDensity;
  root.dataset.covers = coverShape;
  root.dataset.borders = cardBorders;
  root.dataset.animations = animationsEnabled ? 'on' : 'off';
  root.dataset.wallpaper = wallpaper;
  root.style.setProperty('--imbiri-bg-dim', `${(bgDim / 100).toFixed(2)}`);

  root.style.setProperty('--imbiri-sidebar', sidebar);
  root.style.setProperty('--imbiri-dock', dock);
  root.style.setProperty('--imbiri-bar', bar);
  root.style.setProperty('--imbiri-canvas', canvas);
  root.style.setProperty('--imbiri-surface', surface);
  root.style.setProperty('--imbiri-active', active);
  root.style.setProperty('--imbiri-card', card);
  root.style.setProperty('--imbiri-card-hover', cardHover);
  root.style.setProperty('--imbiri-track', track);

  root.style.setProperty('--imbiri-accent', accent);
  root.style.setProperty('--imbiri-accent-hover', accentHover);
  root.style.setProperty('--imbiri-sky', sky);
  root.style.setProperty('--imbiri-accent-soft', soft);
  root.style.setProperty('--imbiri-on-accent', onAccent);

  // Goose logo dynamic variables
  root.style.setProperty('--imbiri-goose-bg', isLight ? '#18222e' : sidebar);
  root.style.setProperty('--imbiri-goose-beak', baseTheme.beak);

  // Ink & border variables for light / sepia vs dark themes
  if (isLight) {
    root.style.setProperty('--imbiri-ink', '#181c22');
    root.style.setProperty('--imbiri-ink-2', '#444c58');
    root.style.setProperty('--imbiri-ink-muted', '#6a7280');
    root.style.setProperty('--imbiri-border', 'rgba(20, 26, 36, 0.12)');
    root.style.setProperty('--imbiri-border-strong', 'rgba(20, 26, 36, 0.28)');
  } else {
    root.style.setProperty('--imbiri-ink', '#edf1f5');
    root.style.setProperty('--imbiri-ink-2', '#a6b2be');
    root.style.setProperty('--imbiri-ink-muted', '#6d7885');
    root.style.setProperty('--imbiri-border', 'rgba(255, 255, 255, 0.08)');
    root.style.setProperty('--imbiri-border-strong', 'rgba(255, 255, 255, 0.2)');
  }
}
