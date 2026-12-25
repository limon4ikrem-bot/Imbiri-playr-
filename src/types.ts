export type RepeatMode = 'off' | 'all' | 'one';

export type SortField = 'addedAt' | 'title' | 'artist' | 'duration';
export type SortDirection = 'asc' | 'desc';

export type TrackSource = 'local' | 'stream';
export type StreamProvider =
  | 'audius'
  | 'openverse'
  | 'itunes'
  | 'archive'
  | 'deezer'
  | 'ccmixter'
  | 'radio';

export type NavView =
  | {kind: 'home'}
  | {kind: 'wave'}
  | {kind: 'discover'}
  | {kind: 'all'}
  | {kind: 'favorites'}
  | {kind: 'queue'}
  | {kind: 'playlist'; playlistId: string};

export interface TrackRecord {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  size: number;
  mimeType: string;
  fileName: string;
  addedAt: number;
  favorite: boolean;
  coverPreset: string;
  source?: TrackSource;
  streamProvider?: StreamProvider;
  streamUrl?: string;
  externalCoverUrl?: string | null;
  genre?: string;
  mood?: string;
  tags?: string[];
  language?: string;
  license?: string;
  licenseUrl?: string;
  isPreview?: boolean;
  lyrics?: string;
  syncedLyrics?: string;
  lyricsSource?: 'lrclib' | 'ai' | 'manual';
  lyricsOffsetSec?: number;
  audioBlob?: Blob | null;
  coverBlob?: Blob | null;
}

export interface TrackItem extends Omit<TrackRecord, 'audioBlob' | 'coverBlob'> {
  source: TrackSource;
  hasCustomCover: boolean;
  coverUrl: string | null;
}

export interface PlaylistRecord {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  coverPreset: string;
  coverBlob?: Blob | null;
}

export interface PlaylistItem extends Omit<PlaylistRecord, 'coverBlob'> {
  hasCustomCover: boolean;
  coverUrl: string | null;
}

export type UiScaleOption = 'auto' | 0.9 | 1 | 1.1 | 1.2;

export type StylePresetId =
  | 'imbiri'
  | 'ios-glass'
  | 'ios-matte'
  | 'spotify'
  | 'yandex'
  | 'soundcloud'
  | 'apple'
  | 'youtube'
  | 'vk'
  | 'tidal'
  | 'deezer'
  | 'winamp'
  | 'cyberpunk'
  | 'synthwave'
  | 'forest'
  | 'minimal-light'
  | 'sepia'
  | 'dracula'
  | 'nord'
  | `custom-${string}`;

export type ThemeId =
  | 'midnight'
  | 'ocean'
  | 'graphite'
  | 'oled'
  | 'ios-glass'
  | 'ios-matte'
  | 'spotify'
  | 'yandex'
  | 'soundcloud'
  | 'apple'
  | 'youtube'
  | 'vk'
  | 'tidal'
  | 'deezer'
  | 'winamp'
  | 'cyberpunk'
  | 'synthwave'
  | 'forest'
  | 'minimal-light'
  | 'sepia'
  | 'dracula'
  | 'nord';

export type AccentId =
  | 'blue'
  | 'ice'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'coral'
  | 'red'
  | 'vkblue'
  | 'teal'
  | 'indigo'
  | 'violet'
  | 'lime'
  | 'cyber'
  | 'pink'
  | 'emerald'
  | 'steel'
  | 'terracotta'
  | 'frost'
  | 'amber'
  | 'rose';

export type BorderRadiusOption = 'sharp' | 'rounded' | 'pill';
export type UiFontOption =
  | 'manrope'
  | 'system'
  | 'mono'
  | 'stalinist'
  | 'russo'
  | 'unbounded'
  | 'exo2'
  | 'rubik'
  | 'comic'
  | 'cyberpunk'
  | 'pixel'
  | 'custom';
export type WallpaperId = 'none' | 'ios-wave' | 'aurora' | 'sunset' | 'emerald' | 'carbon' | 'custom';
export type ListDensityOption = 'compact' | 'normal' | 'spacious';
export type CoverShapeOption = 'square' | 'rounded' | 'circle';
export type CardBorderOption = 'none' | 'thin' | 'strong';
export type EqPreset = 'flat' | 'bass' | 'vocal' | 'rock' | 'electronic' | 'night';

export interface CustomStylePreset {
  id: `custom-${string}`;
  name: string;
  theme: ThemeId;
  accent: AccentId;
  customBgHex?: string;
  customAccentHex?: string;
  borderRadius: BorderRadiusOption;
  listDensity: ListDensityOption;
  coverShape: CoverShapeOption;
  cardBorders: CardBorderOption;
  uiFont: UiFontOption;
  fontWeight?: number;
  fontScale?: number;
  liquidGlass?: boolean;
  animationsEnabled: boolean;
  wallpaper?: WallpaperId;
  bgDim?: number;
}

export interface PlayerSettings {
  volume: number; // 0..100
  lastNonZeroVolume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate: number;
  uiScale: UiScaleOption;
  showNowPlayingPanel: boolean;
  stylePreset?: StylePresetId;
  theme?: ThemeId;
  accent?: AccentId;
  customBgHex?: string;
  customAccentHex?: string;
  borderRadius?: BorderRadiusOption;
  uiFont?: UiFontOption;
  fontWeight?: number;
  fontScale?: number;
  liquidGlass?: boolean;
  listDensity?: ListDensityOption;
  coverShape?: CoverShapeOption;
  cardBorders?: CardBorderOption;
  animationsEnabled?: boolean;
  wallpaper?: WallpaperId;
  bgDim?: number;
  customPresets?: CustomStylePreset[];
  eqPreset?: EqPreset;
  autoFetchLyrics?: boolean;
  karaokeAutoScroll?: boolean;
  disableAiGeneration?: boolean;
}

export interface DesktopAudioPayload {
  name: string;
  mimeType: string;
  data: Uint8Array;
}

interface LaunchParamsLike {
  files?: Array<{getFile: () => Promise<File>}>;
}

declare global {
  interface Window {
    imbiriDesktop?: {
      isElectron: boolean;
      platform: string;
      getPendingAudioFiles?: () => Promise<DesktopAudioPayload[]>;
      onOpenAudioFiles?: (callback: (payloads: DesktopAudioPayload[]) => void) => () => void;
    };
    launchQueue?: {
      setConsumer: (consumer: (launchParams: LaunchParamsLike) => void | Promise<void>) => void;
    };
  }
}

export type WaveCharacter = 'any' | 'familiar' | 'discovery' | 'calm' | 'energetic';
export type WaveMood = 'any' | 'happy' | 'chill' | 'sad' | 'energetic';
export type WaveGenre =
  | 'any'
  | 'Electronic'
  | 'Hip-Hop/Rap'
  | 'Rock'
  | 'Pop'
  | 'Ambient'
  | 'R&B/Soul'
  | 'Jazz'
  | 'Lo-Fi';

export interface WaveFilters {
  character: WaveCharacter;
  mood: WaveMood;
  genre: WaveGenre;
  includeFavorites?: boolean;
  onlyRussian?: boolean;
}

export interface WaveTasteProfile {
  dislikedIds: string[];
  likedGenres: Record<string, number>;
  likedArtists: Record<string, number>;
  dislikedArtists: Record<string, number>;
}
