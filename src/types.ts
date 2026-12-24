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
  | 'ios26'
  | 'spotify'
  | 'yandex'
  | 'soundcloud'
  | 'apple'
  | 'youtube'
  | 'vk'
  | 'tidal';
export type ThemeId =
  | 'midnight'
  | 'ocean'
  | 'graphite'
  | 'oled'
  | 'ios26'
  | 'spotify'
  | 'yandex'
  | 'soundcloud'
  | 'apple'
  | 'youtube'
  | 'vk'
  | 'tidal';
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
  | 'amber'
  | 'rose';
export type GlassTone = 'crystal' | 'dark';
export type BorderRadiusOption = 'sharp' | 'rounded' | 'pill';
export type UiFontOption = 'manrope' | 'system' | 'mono';
export type EqPreset = 'flat' | 'bass' | 'vocal' | 'rock' | 'electronic' | 'night';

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
  liquidGlass?: boolean;
  glassTone?: GlassTone;
  glassBlur?: number; // 6..40 px
  glassOpacity?: number; // 18..82 %
  borderRadius?: BorderRadiusOption;
  uiFont?: UiFontOption;
  showAmbientGlow?: boolean;
  eqPreset?: EqPreset;
  autoFetchLyrics?: boolean;
  karaokeAutoScroll?: boolean;
  compactList?: boolean;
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
}

export interface WaveTasteProfile {
  dislikedIds: string[];
  likedGenres: Record<string, number>;
  likedArtists: Record<string, number>;
  dislikedArtists: Record<string, number>;
}
