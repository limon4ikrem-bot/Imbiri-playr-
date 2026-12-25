import {
  ChevronRight,
  Heart,
  ImagePlus,
  Loader2,
  Menu,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  Search,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AppWallpaper} from './components/AppWallpaper';
import {CoverArt} from './components/CoverArt';
import {GooseLogo} from './components/GooseLogo';
import {
  CoverEditorModal,
  PlaylistModal,
  TrackEditModal,
} from './components/Modals';
import {SettingsModal} from './components/SettingsModal';
import {KaraokeOverlay} from './components/KaraokeOverlay';
import {LyricsSyncModal} from './components/LyricsSyncModal';
import {NowPlayingPanel} from './components/NowPlayingPanel';
import {OnlineSearchView} from './components/OnlineSearchView';
import {PlayerBar} from './components/PlayerBar';
import {Sidebar} from './components/Sidebar';
import {TrackList} from './components/TrackList';
import {WaveView} from './components/WaveView';
import {usePWAInstall} from './hooks/usePWAInstall';
import {pickPresetForSeed} from './lib/covers';
import {
  clearAllLibrary,
  deletePlaylistRecord,
  deleteTrackRecord,
  getAllPlaylists,
  getAllTracks,
  getTrackById,
  patchPlaylist,
  patchTrack,
  savePlaylist,
  saveTrack,
} from './lib/db';
import {formatTotalDuration, formatTrackCount} from './lib/format';
import {extractAudioMetadata} from './lib/id3';
import {fetchLyrics, generateAiLyrics} from './lib/lyricsApi';
import {fetchWaveBatch, isEligibleWaveTrack, isRussianTrack} from './lib/musicApi';
import {applyThemeToDocument, getEqGains, getStylePreset} from './lib/theme';
import type {
  CustomStylePreset,
  NavView,
  PlayerSettings,
  PlaylistItem,
  PlaylistRecord,
  RepeatMode,
  SortDirection,
  SortField,
  TrackItem,
  TrackRecord,
  UiScaleOption,
  WallpaperId,
  WaveFilters,
  WaveTasteProfile,
} from './types';

const SETTINGS_KEY = 'imbiri-settings-v1';
const CUSTOM_BG_KEY = 'imbiri-custom-bg-v1';
const CUSTOM_FONT_KEY = 'imbiri-custom-font-v1';
const LAST_TRACK_KEY = 'imbiri-last-track-v1';
const WAVE_FILTERS_KEY = 'imbiri-wave-filters-v1';
const WAVE_TASTE_KEY = 'imbiri-wave-taste-v1';
const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

const DEFAULT_WAVE_FILTERS: WaveFilters = {
  character: 'any',
  mood: 'any',
  genre: 'any',
  includeFavorites: true,
  onlyRussian: false,
};

const DEFAULT_WAVE_TASTE: WaveTasteProfile = {
  dislikedIds: [],
  likedGenres: {},
  likedArtists: {},
  dislikedArtists: {},
};

function loadWaveFilters(): WaveFilters {
  try {
    const raw = localStorage.getItem(WAVE_FILTERS_KEY);
    if (!raw) return DEFAULT_WAVE_FILTERS;
    return {...DEFAULT_WAVE_FILTERS, ...(JSON.parse(raw) as Partial<WaveFilters>)};
  } catch {
    return DEFAULT_WAVE_FILTERS;
  }
}

function loadWaveTaste(): WaveTasteProfile {
  try {
    const raw = localStorage.getItem(WAVE_TASTE_KEY);
    if (!raw) return DEFAULT_WAVE_TASTE;
    const parsed = JSON.parse(raw) as Partial<WaveTasteProfile>;
    return {
      dislikedIds: Array.isArray(parsed.dislikedIds) ? parsed.dislikedIds : [],
      likedGenres: parsed.likedGenres ?? {},
      likedArtists: parsed.likedArtists ?? {},
      dislikedArtists: parsed.dislikedArtists ?? {},
    };
  } catch {
    return DEFAULT_WAVE_TASTE;
  }
}

const DEFAULT_SETTINGS: PlayerSettings = {
  volume: 70,
  lastNonZeroVolume: 70,
  muted: false,
  shuffle: false,
  repeat: 'all',
  playbackRate: 1,
  uiScale: 'auto',
  showNowPlayingPanel: false,
  stylePreset: 'imbiri',
  theme: 'midnight',
  accent: 'blue',
  borderRadius: 'rounded',
  uiFont: 'manrope',
  listDensity: 'normal',
  coverShape: 'rounded',
  cardBorders: 'thin',
  animationsEnabled: true,
  wallpaper: 'none',
  bgDim: 30,
  customPresets: [],
  eqPreset: 'flat',
  autoFetchLyrics: true,
  karaokeAutoScroll: true,
  disableAiGeneration: false,
};

function loadCustomBg(): string | null {
  try {
    return localStorage.getItem(CUSTOM_BG_KEY);
  } catch {
    return null;
  }
}

interface StoredCustomFont {
  name: string;
  dataUrl: string;
}

function loadCustomFont(): StoredCustomFont | null {
  try {
    const raw = localStorage.getItem(CUSTOM_FONT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCustomFont>;
    if (typeof parsed.name === 'string' && typeof parsed.dataUrl === 'string' && parsed.dataUrl) {
      return {name: parsed.name, dataUrl: parsed.dataUrl};
    }
    return null;
  } catch {
    return null;
  }
}

async function registerCustomFont(dataUrl: string): Promise<void> {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  const font = new FontFace('ImbiriCustomFont', `url(${dataUrl})`);
  await font.load();
  for (const existing of Array.from(document.fonts)) {
    if (existing.family.replace(/['"]/g, '') === 'ImbiriCustomFont') {
      document.fonts.delete(existing);
    }
  }
  document.fonts.add(font);
}

function readFontFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Не удалось прочитать файл шрифта'));
      }
    };
    reader.onerror = () => reject(new Error('Не удалось прочитать файл шрифта'));
    reader.readAsDataURL(file);
  });
}

async function compressWallpaperFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось загрузить изображение'));
      el.src = objectUrl;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas недоступен');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadSettings(): PlayerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PlayerSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
          : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function isAudioFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  return /\.(mp3|wav|ogg|oga|flac|m4a|aac|opus|webm|wma)$/i.test(file.name);
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [settings, setSettings] = useState<PlayerSettings>(loadSettings);
  const [customBgDataUrl, setCustomBgDataUrl] = useState<string | null>(loadCustomBg);
  const [customFont, setCustomFont] = useState<StoredCustomFont | null>(loadCustomFont);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [activeView, setActiveView] = useState<NavView>({kind: 'home'});
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineQuery, setOnlineQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('addedAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Wave ("Моя волна") state
  const [waveActive, setWaveActive] = useState(false);
  const [waveLoading, setWaveLoading] = useState(false);
  const [waveError, setWaveError] = useState<string | null>(null);
  const [waveFilters, setWaveFilters] = useState<WaveFilters>(loadWaveFilters);
  const [waveTaste, setWaveTaste] = useState<WaveTasteProfile>(loadWaveTaste);
  const [waveQueue, setWaveQueue] = useState<TrackItem[]>([]);
  const [waveHistory, setWaveHistory] = useState<TrackItem[]>([]);
  const [streamItems, setStreamItems] = useState<Record<string, TrackItem>>({});

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [storageQuotaBytes, setStorageQuotaBytes] = useState(1024 * 1024 * 1024);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmDeletePlaylistId, setConfirmDeletePlaylistId] = useState<string | null>(null);

  // Modals
  const [showSettings, setShowSettings] = useState(false);
  const [showKaraoke, setShowKaraoke] = useState(false);
  const [showLyricsSync, setShowLyricsSync] = useState(false);
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [playlistModalState, setPlaylistModalState] = useState<{
    mode: 'create' | 'edit';
    playlist?: PlaylistItem;
    initialTrackId?: string;
    initialTrack?: TrackItem;
  } | null>(null);
  const [coverModalState, setCoverModalState] = useState<
    | {kind: 'track'; item: TrackItem}
    | {kind: 'playlist'; item: PlaylistItem}
    | null
  >(null);
  const [editingTrack, setEditingTrack] = useState<TrackItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const plainAudioRef = useRef<HTMLAudioElement>(null);
  const activeEngineRef = useRef<'cors' | 'plain'>('cors');
  const [activeEngine, setActiveEngine] = useState<'cors' | 'plain'>('cors');
  const audioUrlRef = useRef<string | null>(null);
  const coverUrlsRef = useRef<Map<string, string>>(new Map());
  const streamCacheRef = useRef<Map<string, TrackItem>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const eqBassRef = useRef<BiquadFilterNode | null>(null);
  const eqMidRef = useRef<BiquadFilterNode | null>(null);
  const eqTrebleRef = useRef<BiquadFilterNode | null>(null);
  const waveFetchingRef = useRef(false);
  const waveRequestIdRef = useRef(0);
  const lyricsInFlightRef = useRef<Set<string>>(new Set());
  const [lyricsLoadingId, setLyricsLoadingId] = useState<string | null>(null);
  const [lyricsNotFoundIds, setLyricsNotFoundIds] = useState<Record<string, boolean>>({});
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const dragDepthRef = useRef(0);

  const getActiveAudio = useCallback((): HTMLAudioElement | null => {
    return activeEngineRef.current === 'plain' ? plainAudioRef.current : audioRef.current;
  }, []);

  const {isInstallable, install} = usePWAInstall();

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // Adaptive UI scaling (root font-size scaling keeps 100dvh crisp with zero clipping)
  useEffect(() => {
    const applyScale = () => {
      if (settings.uiScale === 'auto') {
        const w = window.innerWidth;
        const factor = w >= 1920 ? 1.06 : w >= 1536 ? 1.02 : w >= 1200 ? 1 : w >= 640 ? 0.96 : 0.94;
        document.documentElement.style.fontSize = `${16 * factor}px`;
      } else {
        document.documentElement.style.fontSize = `${16 * settings.uiScale}px`;
      }
    };
    applyScale();
    window.addEventListener('resize', applyScale);
    return () => window.removeEventListener('resize', applyScale);
  }, [settings.uiScale]);

  // Apply live theme, accent, custom HEX colors, density, cover shape, borders, font, weight, liquid glass, animations, and wallpaper
  const activeWallpaper: WallpaperId =
    settings.wallpaper === 'custom' && !customBgDataUrl
      ? 'none'
      : settings.wallpaper ?? (settings.theme === 'ios-glass' ? 'ios-wave' : 'none');

  const activeLiquidGlass =
    typeof settings.liquidGlass === 'boolean'
      ? settings.liquidGlass
      : settings.theme === 'ios-glass';

  const activeUiFont =
    settings.uiFont === 'custom' && !customFont ? 'manrope' : settings.uiFont;

  useEffect(() => {
    if (!customFont?.dataUrl) return;
    registerCustomFont(customFont.dataUrl).catch(() => {
      // ignore invalid stored font
    });
  }, [customFont?.dataUrl]);

  useEffect(() => {
    applyThemeToDocument(settings.theme, settings.accent, {
      customBgHex: settings.customBgHex,
      customAccentHex: settings.customAccentHex,
      borderRadius: settings.borderRadius,
      uiFont: activeUiFont,
      fontWeight: settings.fontWeight,
      fontScale: settings.fontScale,
      liquidGlass: activeLiquidGlass,
      listDensity: settings.listDensity ?? 'normal',
      coverShape: settings.coverShape ?? 'rounded',
      cardBorders: settings.cardBorders ?? 'thin',
      animationsEnabled: settings.animationsEnabled !== false,
      wallpaper: activeWallpaper,
      bgDim: settings.bgDim,
    });
  }, [
    settings.theme,
    settings.accent,
    settings.customBgHex,
    settings.customAccentHex,
    settings.borderRadius,
    activeUiFont,
    settings.fontWeight,
    settings.fontScale,
    activeLiquidGlass,
    settings.listDensity,
    settings.coverShape,
    settings.cardBorders,
    settings.animationsEnabled,
    activeWallpaper,
    settings.bgDim,
  ]);

  // Live 3-band Web Audio EQ preset updates
  useEffect(() => {
    const gains = getEqGains(settings.eqPreset);
    if (eqBassRef.current) eqBassRef.current.gain.value = gains.bass;
    if (eqMidRef.current) eqMidRef.current.gain.value = gains.mid;
    if (eqTrebleRef.current) eqTrebleRef.current.gain.value = gains.treble;
  }, [settings.eqPreset]);

  // Sleep timer countdown & graceful auto-pause
  useEffect(() => {
    if (!sleepEndAt) {
      setSleepRemainingSec(null);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000));
      setSleepRemainingSec(rem);
      if (rem <= 0) {
        getActiveAudio()?.pause();
        setIsPlaying(false);
        setSleepEndAt(null);
        setSleepRemainingSec(null);
        showToast('Таймер сна: воспроизведение остановлено.');
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [getActiveAudio, showToast, sleepEndAt]);

  // Persist Wave preferences & taste profile
  useEffect(() => {
    try {
      localStorage.setItem(WAVE_FILTERS_KEY, JSON.stringify(waveFilters));
    } catch {
      // ignore
    }
  }, [waveFilters]);

  useEffect(() => {
    try {
      localStorage.setItem(WAVE_TASTE_KEY, JSON.stringify(waveTaste));
    } catch {
      // ignore
    }
  }, [waveTaste]);

  const registerStreamTracks = useCallback((list: TrackItem[]) => {
    if (list.length === 0) return;
    list.forEach((t) => {
      if (t.source === 'stream') streamCacheRef.current.set(t.id, t);
    });
    setStreamItems((prev) => {
      let changed = false;
      const next = {...prev};
      for (const t of list) {
        if (t.source === 'stream' && !next[t.id]) {
          next[t.id] = t;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const mapTrackRecord = useCallback((rec: TrackRecord): TrackItem => {
    const key = `track:${rec.id}`;
    const prevUrl = coverUrlsRef.current.get(key);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      coverUrlsRef.current.delete(key);
    }
    let coverUrl: string | null = null;
    if (rec.coverBlob) {
      coverUrl = URL.createObjectURL(rec.coverBlob);
      coverUrlsRef.current.set(key, coverUrl);
    } else if (rec.externalCoverUrl) {
      coverUrl = rec.externalCoverUrl;
    }
    const {audioBlob: _a, coverBlob: _c, ...meta} = rec;
    void _a;
    void _c;
    return {
      ...meta,
      source: rec.source ?? (rec.streamUrl ? 'stream' : 'local'),
      hasCustomCover: Boolean(rec.coverBlob),
      coverUrl,
    };
  }, []);

  const mapPlaylistRecord = useCallback((rec: PlaylistRecord): PlaylistItem => {
    const key = `playlist:${rec.id}`;
    const prevUrl = coverUrlsRef.current.get(key);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      coverUrlsRef.current.delete(key);
    }
    let coverUrl: string | null = null;
    if (rec.coverBlob) {
      coverUrl = URL.createObjectURL(rec.coverBlob);
      coverUrlsRef.current.set(key, coverUrl);
    }
    const {coverBlob: _c, ...meta} = rec;
    void _c;
    return {
      ...meta,
      hasCustomCover: Boolean(rec.coverBlob),
      coverUrl,
    };
  }, []);

  // Load persisted library on boot
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [rawTracks, rawPlaylists] = await Promise.all([
          getAllTracks(),
          getAllPlaylists(),
        ]);
        if (!active) return;

        const mappedTracks = rawTracks.map(mapTrackRecord);
        const mappedPlaylists = rawPlaylists.map(mapPlaylistRecord);
        setTracks(mappedTracks);
        setPlaylists(mappedPlaylists);
        setQueueIds(mappedTracks.map((t) => t.id));

        // Restore last selected track if still exists
        const savedTrackId = localStorage.getItem(LAST_TRACK_KEY);
        if (savedTrackId && mappedTracks.some((t) => t.id === savedTrackId)) {
          setCurrentTrackId(savedTrackId);
        } else if (mappedTracks.length > 0) {
          setCurrentTrackId(mappedTracks[0].id);
        }

        if (navigator.storage?.estimate) {
          navigator.storage
            .estimate()
            .then((est) => {
              if (active && est.quota && est.quota > 0) {
                setStorageQuotaBytes(est.quota);
              }
            })
            .catch(() => {});
        }
      } catch {
        showToast('Не удалось загрузить локальную медиатеку.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    const urlMap = coverUrlsRef.current;
    return () => {
      active = false;
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      urlMap.forEach((url) => URL.revokeObjectURL(url));
      urlMap.clear();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [mapTrackRecord, mapPlaylistRecord, showToast]);

  // Connect Web Audio analyser safely on playback start
  const ensureAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || mediaSourceRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.8;
      const source = ctx.createMediaElementSource(audio);
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 120;
      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.Q.value = 1;
      const treble = ctx.createBiquadFilter();
      treble.type = 'highshelf';
      treble.frequency.value = 8000;

      const gains = getEqGains(settings.eqPreset);
      bass.gain.value = gains.bass;
      mid.gain.value = gains.mid;
      treble.gain.value = gains.treble;

      source.connect(bass);
      bass.connect(mid);
      mid.connect(treble);
      treble.connect(analyser);
      analyser.connect(ctx.destination);

      eqBassRef.current = bass;
      eqMidRef.current = mid;
      eqTrebleRef.current = treble;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      mediaSourceRef.current = source;
      setAnalyserNode(analyser);
    } catch {
      // Fallback gracefully if AudioContext cannot attach
    }
  }, [settings.eqPreset]);

  // Load current local blob or online stream into the matching audio engine
  useEffect(() => {
    const corsAudio = audioRef.current;
    const plainAudio = plainAudioRef.current;
    if (!corsAudio || !plainAudio) return;

    if (!currentTrackId) {
      corsAudio.pause();
      corsAudio.removeAttribute('src');
      corsAudio.load();
      plainAudio.pause();
      plainAudio.removeAttribute('src');
      plainAudio.load();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      return;
    }

    let cancelled = false;
    try {
      localStorage.setItem(LAST_TRACK_KEY, currentTrackId);
    } catch {
      // ignore
    }

    (async () => {
      const rec = await getTrackById(currentTrackId);
      const cachedStream = streamCacheRef.current.get(currentTrackId);
      if (cancelled || !audioRef.current || !plainAudioRef.current) return;

      let srcUrl: string | null = null;
      let expectedDuration = 0;
      let usePlainEngine = false;

      if (rec?.streamUrl) {
        srcUrl = rec.streamUrl;
        expectedDuration = rec.duration || 0;
        usePlainEngine =
          rec.streamProvider === 'openverse' ||
          rec.streamProvider === 'itunes' ||
          rec.streamProvider === 'deezer' ||
          rec.streamProvider === 'ccmixter' ||
          rec.streamProvider === 'radio';
      } else if (rec?.audioBlob) {
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        srcUrl = URL.createObjectURL(rec.audioBlob);
        audioUrlRef.current = srcUrl;
        expectedDuration = rec.duration || 0;
        usePlainEngine = false;
      } else if (cachedStream?.streamUrl) {
        srcUrl = cachedStream.streamUrl;
        expectedDuration = cachedStream.duration || 0;
        usePlainEngine =
          cachedStream.streamProvider === 'openverse' ||
          cachedStream.streamProvider === 'itunes' ||
          cachedStream.streamProvider === 'deezer' ||
          cachedStream.streamProvider === 'ccmixter' ||
          cachedStream.streamProvider === 'radio';
      }

      if (!srcUrl || !audioRef.current || !plainAudioRef.current) return;

      // Clear previous local blob URL when switching to a remote stream
      if (!rec?.audioBlob && audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }

      const nextEngine: 'cors' | 'plain' = usePlainEngine ? 'plain' : 'cors';
      const targetAudio = usePlainEngine ? plainAudioRef.current : audioRef.current;
      const otherAudio = usePlainEngine ? audioRef.current : plainAudioRef.current;

      // Silence the inactive engine immediately so audio never overlaps
      otherAudio.pause();
      otherAudio.removeAttribute('src');
      otherAudio.load();

      activeEngineRef.current = nextEngine;
      setActiveEngine(nextEngine);

      targetAudio.src = srcUrl;
      targetAudio.playbackRate = settings.playbackRate;
      targetAudio.volume = settings.muted ? 0 : Math.max(0, Math.min(1, settings.volume / 100));
      setCurrentTime(0);
      setDuration(expectedDuration);

      if (isPlaying) {
        if (!usePlainEngine) {
          ensureAnalyser();
          if (audioCtxRef.current?.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
        targetAudio.play().catch(() => {
          setIsPlaying(false);
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrackId]);

  // Sync volume & mute to both audio engines
  useEffect(() => {
    const vol = settings.muted ? 0 : Math.max(0, Math.min(1, settings.volume / 100));
    if (audioRef.current) audioRef.current.volume = vol;
    if (plainAudioRef.current) plainAudioRef.current.volume = vol;
  }, [settings.volume, settings.muted]);

  // Sync playback rate to both audio engines
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = settings.playbackRate;
    if (plainAudioRef.current) plainAudioRef.current.playbackRate = settings.playbackRate;
  }, [settings.playbackRate]);

  const trackMap = useMemo(() => {
    const map = new Map<string, TrackItem>();
    Object.values(streamItems).forEach((t) => map.set(t.id, t));
    tracks.forEach((t) => map.set(t.id, t));
    return map;
  }, [tracks, streamItems]);

  const savedTrackIds = useMemo(() => new Set(tracks.map((t) => t.id)), [tracks]);

  const currentTrack = useMemo(
    () => (currentTrackId ? trackMap.get(currentTrackId) ?? null : null),
    [trackMap, currentTrackId],
  );

  const activePlaylist = useMemo(() => {
    if (activeView.kind !== 'playlist') return null;
    return playlists.find((p) => p.id === activeView.playlistId) ?? null;
  }, [activeView, playlists]);

  const favoriteTracks = useMemo(() => tracks.filter((t) => t.favorite), [tracks]);

  const persistTrackLyrics = useCallback(
    async (
      track: TrackItem,
      nextLyrics: string,
      nextSynced: string,
      source: 'lrclib' | 'ai' | 'manual',
    ) => {
      setLyricsNotFoundIds((prev) => {
        if (!prev[track.id]) return prev;
        const copy = {...prev};
        delete copy[track.id];
        return copy;
      });

      if (savedTrackIds.has(track.id)) {
        await patchTrack(track.id, {
          lyrics: nextLyrics || undefined,
          syncedLyrics: nextSynced || undefined,
          lyricsSource: source,
        });
        setTracks((prev) =>
          prev.map((t) =>
            t.id === track.id
              ? {
                  ...t,
                  lyrics: nextLyrics || undefined,
                  syncedLyrics: nextSynced || undefined,
                  lyricsSource: source,
                }
              : t,
          ),
        );
      } else {
        const updated: TrackItem = {
          ...track,
          lyrics: nextLyrics || undefined,
          syncedLyrics: nextSynced || undefined,
          lyricsSource: source,
        };
        streamCacheRef.current.set(track.id, updated);
        setStreamItems((prev) => ({...prev, [track.id]: updated}));
      }
    },
    [savedTrackIds],
  );

  // Lyrics fetcher with automatic AI songwriting fallback + offline IndexedDB cache
  const handleFetchLyrics = useCallback(
    async (track: TrackItem, force = false) => {
      if (!track) return;
      if (!force && (track.lyrics || track.syncedLyrics || lyricsNotFoundIds[track.id])) {
        return;
      }
      if (lyricsInFlightRef.current.has(track.id)) return;
      lyricsInFlightRef.current.add(track.id);
      setLyricsLoadingId(track.id);

      try {
        let result = await fetchLyrics(track.title, track.artist, track.duration);
        let source: 'lrclib' | 'ai' = 'lrclib';

        if (!result || (!result.plainLyrics && !result.syncedLyrics)) {
          if (settings.disableAiGeneration) {
            setLyricsNotFoundIds((prev) => ({...prev, [track.id]: true}));
            if (force) {
              showToast('Текст для этого трека не найден.');
            }
            return;
          }
          // Not found in LRCLIB — automatically write original lyrics via Gemini AI
          const aiRes = await generateAiLyrics({
            title: track.title,
            artist: track.artist,
            duration: track.duration,
            genre: track.genre,
            mood: track.mood,
          });
          if (aiRes.result && (aiRes.result.plainLyrics || aiRes.result.syncedLyrics)) {
            result = aiRes.result;
            source = 'ai';
          } else {
            setLyricsNotFoundIds((prev) => ({...prev, [track.id]: true}));
            if (force) {
              showToast(aiRes.error || 'Текст для этого трека не найден.');
            }
            return;
          }
        }

        const nextLyrics = result.plainLyrics || '';
        const nextSynced = result.syncedLyrics || '';
        await persistTrackLyrics(track, nextLyrics, nextSynced, source);

        if (source === 'ai') {
          showToast('Текст не найден — ИИ написал оригинальный текст.');
        } else if (force) {
          showToast(
            nextSynced ? 'Синхронный текст загружен и сохранён.' : 'Текст загружен и сохранён.',
          );
        }
      } catch {
        if (force) showToast('Не удалось загрузить текст. Проверьте интернет.');
      } finally {
        lyricsInFlightRef.current.delete(track.id);
        setLyricsLoadingId((cur) => (cur === track.id ? null : cur));
      }
    },
    [lyricsNotFoundIds, persistTrackLyrics, settings.disableAiGeneration, showToast],
  );

  const handleGenerateAiLyrics = useCallback(
    async (track: TrackItem) => {
      if (settings.disableAiGeneration) return;
      if (!track || lyricsInFlightRef.current.has(track.id)) return;
      lyricsInFlightRef.current.add(track.id);
      setLyricsLoadingId(track.id);
      try {
        const {result, error} = await generateAiLyrics({
          title: track.title,
          artist: track.artist,
          duration: track.duration,
          genre: track.genre,
          mood: track.mood,
        });
        if (!result || (!result.plainLyrics && !result.syncedLyrics)) {
          showToast(error || 'Не удалось создать текст через ИИ.');
          return;
        }
        await persistTrackLyrics(track, result.plainLyrics || '', result.syncedLyrics || '', 'ai');
        showToast('ИИ написал новый текст и сохранил его.');
      } finally {
        lyricsInFlightRef.current.delete(track.id);
        setLyricsLoadingId((cur) => (cur === track.id ? null : cur));
      }
    },
    [persistTrackLyrics, settings.disableAiGeneration, showToast],
  );

  const handleSaveLyrics = useCallback(
    async (trackId: string, lyrics: string, syncedLyrics: string) => {
      const nextLyrics = lyrics.trim() || undefined;
      const nextSynced = syncedLyrics.trim() || undefined;
      setLyricsNotFoundIds((prev) => {
        if (!prev[trackId]) return prev;
        const copy = {...prev};
        delete copy[trackId];
        return copy;
      });

      if (savedTrackIds.has(trackId)) {
        await patchTrack(trackId, {lyrics: nextLyrics, syncedLyrics: nextSynced});
        setTracks((prev) =>
          prev.map((t) =>
            t.id === trackId ? {...t, lyrics: nextLyrics, syncedLyrics: nextSynced} : t,
          ),
        );
      } else {
        setStreamItems((prev) => {
          const existing = prev[trackId];
          if (!existing) return prev;
          const updated = {...existing, lyrics: nextLyrics, syncedLyrics: nextSynced};
          streamCacheRef.current.set(trackId, updated);
          return {...prev, [trackId]: updated};
        });
      }
      showToast('Текст сохранён');
    },
    [savedTrackIds, showToast],
  );

  const handleSaveLyricsOffset = useCallback(
    async (trackId: string, offsetSec: number) => {
      const clamped = Math.max(-30, Math.min(30, Number(offsetSec.toFixed(1))));
      if (savedTrackIds.has(trackId)) {
        await patchTrack(trackId, {lyricsOffsetSec: clamped});
        setTracks((prev) =>
          prev.map((t) => (t.id === trackId ? {...t, lyricsOffsetSec: clamped} : t)),
        );
      } else {
        setStreamItems((prev) => {
          const existing = prev[trackId];
          if (!existing) return prev;
          const updated = {...existing, lyricsOffsetSec: clamped};
          streamCacheRef.current.set(trackId, updated);
          return {...prev, [trackId]: updated};
        });
      }
    },
    [savedTrackIds],
  );

  // Automatically fetch & cache lyrics offline when a local track starts playing
  useEffect(() => {
    if (settings.autoFetchLyrics === false) return;
    if (!currentTrack || currentTrack.source !== 'local') return;
    if (currentTrack.lyrics || currentTrack.syncedLyrics) return;
    if (lyricsNotFoundIds[currentTrack.id]) return;
    const timer = window.setTimeout(() => {
      handleFetchLyrics(currentTrack, false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [currentTrack, handleFetchLyrics, lyricsNotFoundIds, settings.autoFetchLyrics]);
  const favoriteIds = useMemo(
    () => new Set(favoriteTracks.map((t) => t.id)),
    [favoriteTracks],
  );
  const storageUsedBytes = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.size || 0), 0),
    [tracks],
  );

  // Compute displayed tracks based on view + search + sort
  const displayedTracks = useMemo(() => {
    let base: TrackItem[] = [];
    if (activeView.kind === 'home') {
      base = tracks.slice(0, 8);
    } else if (activeView.kind === 'all') {
      base = [...tracks];
    } else if (activeView.kind === 'favorites') {
      base = favoriteTracks;
    } else if (activeView.kind === 'queue') {
      base = queueIds.map((id) => trackMap.get(id)).filter((t): t is TrackItem => Boolean(t));
    } else if (activeView.kind === 'playlist' && activePlaylist) {
      base = activePlaylist.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is TrackItem => Boolean(t));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q),
      );
    }

    if (activeView.kind === 'all' || activeView.kind === 'favorites') {
      const dir = sortDirection === 'asc' ? 1 : -1;
      base = [...base].sort((a, b) => {
        if (sortField === 'title') return a.title.localeCompare(b.title, 'ru') * dir;
        if (sortField === 'artist') return a.artist.localeCompare(b.artist, 'ru') * dir;
        if (sortField === 'duration') return (a.duration - b.duration) * dir;
        return (a.addedAt - b.addedAt) * dir;
      });
    }

    return base;
  }, [
    activeView,
    activePlaylist,
    favoriteTracks,
    queueIds,
    searchQuery,
    sortDirection,
    sortField,
    trackMap,
    tracks,
  ]);

  const displayedTotalDuration = useMemo(
    () => displayedTracks.reduce((sum, t) => sum + (t.duration || 0), 0),
    [displayedTracks],
  );

  const upcomingTracks = useMemo(() => {
    if (!currentTrackId || queueIds.length === 0) return [];
    const idx = queueIds.indexOf(currentTrackId);
    const ordered = idx >= 0 ? [...queueIds.slice(idx + 1), ...queueIds.slice(0, idx)] : queueIds;
    return ordered.map((id) => trackMap.get(id)).filter((t): t is TrackItem => Boolean(t));
  }, [currentTrackId, queueIds, trackMap]);

  // Persist an online stream track into IndexedDB (no audio download!)
  const ensureStreamSaved = useCallback(
    async (item: TrackItem, initialFavorite = false): Promise<TrackItem> => {
      const existing = tracks.find((t) => t.id === item.id);
      if (existing) return existing;

      const record: TrackRecord = {
        id: item.id,
        title: item.title,
        artist: item.artist,
        album: item.album,
        duration: item.duration,
        size: 0,
        mimeType: item.mimeType || 'audio/mpeg',
        fileName: item.fileName,
        addedAt: Date.now(),
        favorite: initialFavorite,
        coverPreset: item.coverPreset,
        source: 'stream',
        streamProvider: item.streamProvider,
        streamUrl: item.streamUrl,
        externalCoverUrl: item.externalCoverUrl ?? item.coverUrl,
        genre: item.genre,
        mood: item.mood,
        license: item.license,
        licenseUrl: item.licenseUrl,
        isPreview: Boolean(item.isPreview),
      };
      await saveTrack(record);
      const mapped = mapTrackRecord(record);
      setTracks((prev) => (prev.some((t) => t.id === mapped.id) ? prev : [mapped, ...prev]));
      return mapped;
    },
    [mapTrackRecord, tracks],
  );

  // Playback controls
  const playTrack = useCallback(
    (trackId: string, customQueue?: string[], fromWave = false) => {
      setWaveActive(fromWave);
      if (customQueue && customQueue.length > 0) {
        setQueueIds(customQueue);
      } else if (!queueIds.includes(trackId)) {
        setQueueIds(tracks.map((t) => t.id));
      }

      const activeAudio = getActiveAudio();
      if (trackId === currentTrackId && activeAudio) {
        if (activeEngineRef.current === 'cors') {
          ensureAnalyser();
          if (audioCtxRef.current?.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
        activeAudio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
        return;
      }

      setCurrentTrackId(trackId);
      setIsPlaying(true);
    },
    [currentTrackId, ensureAnalyser, getActiveAudio, queueIds, tracks],
  );

  const playStreamTrack = useCallback(
    (item: TrackItem, list?: TrackItem[], fromWave = false) => {
      registerStreamTracks(list && list.length > 0 ? list : [item]);
      const customQueue = list && list.length > 0 ? list.map((t) => t.id) : [item.id];
      playTrack(item.id, customQueue, fromWave);
    },
    [playTrack, registerStreamTracks],
  );

  // Wave ("Моя волна") fetcher & queue controller
  const loadMoreWaveTracks = useCallback(
    async (
      filtersToUse: WaveFilters,
      replaceQueue = false,
      startImmediately = false,
      preserveCurrent = false,
    ) => {
      if (waveFetchingRef.current && !replaceQueue) return;
      const reqId = ++waveRequestIdRef.current;
      waveFetchingRef.current = true;
      setWaveLoading(true);
      setWaveError(null);

      try {
        const matchesWave = (t: TrackItem) =>
          isEligibleWaveTrack(t) && (!filtersToUse.onlyRussian || isRussianTrack(t));

        const excludeIds = new Set<string>(
          replaceQueue
            ? [
                ...waveTaste.dislikedIds,
                ...(preserveCurrent && currentTrackId ? [currentTrackId] : []),
              ]
            : [
                ...waveTaste.dislikedIds,
                ...waveQueue.map((t) => t.id),
                ...waveHistory.slice(0, 30).map((t) => t.id),
              ],
        );

        // Eligible favorites from the user's library (strictly 40s–6min + optional Russian filter)
        const eligibleFavorites =
          filtersToUse.includeFavorites !== false
            ? [...favoriteTracks]
                .filter(
                  (t) =>
                    !excludeIds.has(t.id) &&
                    !waveTaste.dislikedIds.includes(t.id) &&
                    matchesWave(t),
                )
                .sort(() => Math.random() - 0.5)
            : [];

        let onlineBatch: TrackItem[] = [];
        try {
          const fetched = await fetchWaveBatch(filtersToUse, waveTaste, excludeIds);
          // Double guard: enforce 40 <= duration <= 360, non-radio/non-preview, and onlyRussian
          onlineBatch = fetched.filter(matchesWave);
        } catch {
          onlineBatch = [];
        }

        if (reqId !== waveRequestIdRef.current) return;

        // Interleave favorites nicely into the wave flow (1 favorite every 3 online tracks)
        const batch: TrackItem[] = [];
        if (onlineBatch.length > 0 && eligibleFavorites.length > 0) {
          let favIdx = 0;
          onlineBatch.forEach((onlineTrack, idx) => {
            batch.push(onlineTrack);
            if ((idx + 1) % 3 === 0 && favIdx < eligibleFavorites.length) {
              batch.push(eligibleFavorites[favIdx++]);
            }
          });
          // Ensure at least one favorite appears early if user has favorites
          if (!batch.some((t) => t.favorite) && favIdx < eligibleFavorites.length) {
            batch.splice(Math.min(2, batch.length), 0, eligibleFavorites[favIdx]);
          }
        } else if (onlineBatch.length > 0) {
          batch.push(...onlineBatch);
        } else if (eligibleFavorites.length > 0) {
          // Graceful offline fallback: keep playing eligible favorites in My Wave
          batch.push(...eligibleFavorites);
        } else {
          // Real local library fallback filtered strictly by duration (40s–6min) + onlyRussian
          const localFallback = [...tracks]
            .filter(
              (t) =>
                !excludeIds.has(t.id) &&
                !waveTaste.dislikedIds.includes(t.id) &&
                matchesWave(t),
            )
            .sort(() => Math.random() - 0.5);
          batch.push(...localFallback.slice(0, 20));
        }

        if (batch.length === 0) {
          setWaveError(
            filtersToUse.onlyRussian
              ? 'Не удалось найти русские треки длительностью от 40 сек до 6 мин. Попробуйте сменить жанр или настроение.'
              : 'Не удалось подобрать треки длительностью от 40 сек до 6 мин. Попробуйте сменить жанр или настроение.',
          );
          return;
        }
        registerStreamTracks(batch.filter((t) => t.source === 'stream'));

        if (replaceQueue) {
          setWaveQueue(batch);
          if (preserveCurrent && currentTrackId) {
            const nextIds = batch.map((t) => t.id).filter((id) => id !== currentTrackId);
            setQueueIds([currentTrackId, ...nextIds]);
          } else if (startImmediately) {
            const first = batch[0];
            setWaveHistory((prev) => [first, ...prev.filter((h) => h.id !== first.id)].slice(0, 40));
            setWaveActive(true);
            setQueueIds(batch.map((t) => t.id));
            setCurrentTrackId(first.id);
            setIsPlaying(true);
          }
        } else {
          setWaveQueue((prev) => {
            const existing = new Set(prev.map((t) => t.id));
            const unique = batch.filter((t) => !existing.has(t.id));
            return [...prev, ...unique];
          });
          setQueueIds((prev) => {
            const existing = new Set(prev);
            const additions = batch.map((t) => t.id).filter((id) => !existing.has(id));
            return [...prev, ...additions];
          });
        }
      } catch {
        if (reqId === waveRequestIdRef.current) {
          setWaveError('Нет связи с музыкальным потоком. Проверьте интернет.');
        }
      } finally {
        if (reqId === waveRequestIdRef.current) {
          waveFetchingRef.current = false;
          setWaveLoading(false);
        }
      }
    },
    [currentTrackId, favoriteTracks, registerStreamTracks, tracks, waveHistory, waveQueue, waveTaste],
  );

  const handleStartOrToggleWave = useCallback(() => {
    if (waveActive && currentTrackId) {
      const audio = getActiveAudio();
      if (!audio) return;
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        if (activeEngineRef.current === 'cors') {
          ensureAnalyser();
          if (audioCtxRef.current?.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      return;
    }

    if (waveQueue.length > 0) {
      const first = waveQueue[0];
      registerStreamTracks(waveQueue);
      setWaveHistory((prev) => [first, ...prev.filter((h) => h.id !== first.id)].slice(0, 40));
      setWaveActive(true);
      setQueueIds(waveQueue.map((t) => t.id));
      setCurrentTrackId(first.id);
      setIsPlaying(true);
    } else {
      loadMoreWaveTracks(waveFilters, true, true);
    }
  }, [
    currentTrackId,
    ensureAnalyser,
    getActiveAudio,
    isPlaying,
    loadMoreWaveTracks,
    registerStreamTracks,
    waveActive,
    waveFilters,
    waveQueue,
  ]);

  const togglePlayPause = useCallback(() => {
    const audio = getActiveAudio();
    if (!audio) return;
    if (!currentTrackId) {
      const first = displayedTracks[0] ?? tracks[0];
      if (first) {
        playTrack(first.id);
      } else {
        handleStartOrToggleWave();
      }
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (activeEngineRef.current === 'cors') {
        ensureAnalyser();
        if (audioCtxRef.current?.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
      }
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [currentTrackId, displayedTracks, ensureAnalyser, getActiveAudio, handleStartOrToggleWave, isPlaying, playTrack, tracks]);

  const handleNext = useCallback(() => {
    if (waveActive) {
      const currentIdx = currentTrackId ? waveQueue.findIndex((t) => t.id === currentTrackId) : -1;
      const nextTrack = waveQueue[currentIdx + 1];
      if (nextTrack) {
        setWaveHistory((prev) => [nextTrack, ...prev.filter((h) => h.id !== nextTrack.id)].slice(0, 40));
        setCurrentTrackId(nextTrack.id);
        setIsPlaying(true);
        // Endless prefetch when nearing the end of the wave queue
        if (waveQueue.length - (currentIdx + 2) <= 3) {
          loadMoreWaveTracks(waveFilters, false, false);
        }
      } else {
        loadMoreWaveTracks(waveFilters, true, true);
      }
      return;
    }

    const pool = queueIds.length > 0 ? queueIds : tracks.map((t) => t.id);
    if (pool.length === 0) return;

    if (settings.shuffle && pool.length > 1) {
      const candidates = pool.filter((id) => id !== currentTrackId);
      const nextId = candidates[Math.floor(Math.random() * candidates.length)];
      setCurrentTrackId(nextId);
      setIsPlaying(true);
      return;
    }

    const idx = currentTrackId ? pool.indexOf(currentTrackId) : -1;
    const nextIdx = idx + 1;
    if (nextIdx >= pool.length) {
      if (settings.repeat === 'all') {
        setCurrentTrackId(pool[0]);
        setIsPlaying(true);
      } else {
        setIsPlaying(false);
      }
      return;
    }
    setCurrentTrackId(pool[nextIdx]);
    setIsPlaying(true);
  }, [
    currentTrackId,
    loadMoreWaveTracks,
    queueIds,
    settings.repeat,
    settings.shuffle,
    tracks,
    waveActive,
    waveFilters,
    waveQueue,
  ]);

  const handlePrev = useCallback(() => {
    const audio = getActiveAudio();
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (waveActive && waveHistory.length > 1) {
      const idx = currentTrackId ? waveHistory.findIndex((t) => t.id === currentTrackId) : 0;
      const prevTrack = waveHistory[idx + 1] ?? waveHistory[0];
      if (prevTrack) {
        setCurrentTrackId(prevTrack.id);
        setIsPlaying(true);
        return;
      }
    }
    const pool = queueIds.length > 0 ? queueIds : tracks.map((t) => t.id);
    if (pool.length === 0) return;
    const idx = currentTrackId ? pool.indexOf(currentTrackId) : 0;
    const prevIdx = idx <= 0 ? pool.length - 1 : idx - 1;
    setCurrentTrackId(pool[prevIdx]);
    setIsPlaying(true);
  }, [currentTrackId, getActiveAudio, queueIds, tracks, waveActive, waveHistory]);

  const handleWaveDislike = useCallback(() => {
    if (!currentTrack) return;
    setWaveTaste((prev) => ({
      ...prev,
      dislikedIds: prev.dislikedIds.includes(currentTrack.id)
        ? prev.dislikedIds
        : [...prev.dislikedIds.slice(-199), currentTrack.id],
      dislikedArtists: {
        ...prev.dislikedArtists,
        [currentTrack.artist]: (prev.dislikedArtists[currentTrack.artist] ?? 0) + 1,
      },
    }));
    setWaveQueue((prev) => prev.filter((t) => t.id !== currentTrack.id));
    setWaveHistory((prev) => prev.filter((t) => t.id !== currentTrack.id));
    showToast('Пропустили — учтём в Моей волне');
    handleNext();
  }, [currentTrack, handleNext, showToast]);

  const handleChangeWaveFilters = useCallback(
    (next: WaveFilters) => {
      const toggledRussian = Boolean(next.onlyRussian) !== Boolean(waveFilters.onlyRussian);
      setWaveFilters(next);
      if (toggledRussian) {
        const keepPlaying = Boolean(waveActive && currentTrackId);
        loadMoreWaveTracks(next, true, false, keepPlaying);
        showToast(
          next.onlyRussian
            ? keepPlaying
              ? 'Очередь обновляется: дальше только русские треки.'
              : 'Включён фильтр: только русские треки.'
            : keepPlaying
              ? 'Очередь обновляется: все языки.'
              : 'Фильтр русских треков выключен.',
        );
      } else {
        loadMoreWaveTracks(next, true, waveActive);
      }
    },
    [currentTrackId, loadMoreWaveTracks, showToast, waveActive, waveFilters.onlyRussian],
  );

  const handleSeek = useCallback((time: number) => {
    const audio = getActiveAudio();
    if (!audio) return;
    const clamped = Math.max(0, Math.min(audio.duration || time, time));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [getActiveAudio]);

  const handleVolumeChange = useCallback((val: number) => {
    const next = Math.max(0, Math.min(100, Math.round(val)));
    setSettings((prev) => ({
      ...prev,
      volume: next,
      muted: next === 0,
      lastNonZeroVolume: next > 0 ? next : prev.lastNonZeroVolume,
    }));
  }, []);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      if (prev.muted || prev.volume === 0) {
        const restore = prev.lastNonZeroVolume > 0 ? prev.lastNonZeroVolume : 70;
        return {...prev, muted: false, volume: restore};
      }
      return {...prev, muted: true, lastNonZeroVolume: prev.volume > 0 ? prev.volume : 70};
    });
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setSettings((prev) => {
      const order: RepeatMode[] = ['off', 'all', 'one'];
      const next = order[(order.indexOf(prev.repeat) + 1) % order.length];
      return {...prev, repeat: next};
    });
  }, []);

  const handleCyclePlaybackRate = useCallback(() => {
    setSettings((prev) => {
      const idx = PLAYBACK_RATES.indexOf(prev.playbackRate);
      const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
      return {...prev, playbackRate: next};
    });
  }, []);

  // Windows Media Session API integration
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.coverUrl ? [{src: currentTrack.coverUrl, sizes: '512x512'}] : [],
      });
      navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => togglePlayPause());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
    } catch {
      // ignore unsupported handlers
    }
  }, [currentTrack, handleNext, handlePrev, togglePlayPause]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek((getActiveAudio()?.currentTime ?? 0) + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek((getActiveAudio()?.currentTime ?? 0) - 5);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleVolumeChange((settings.muted ? 0 : settings.volume) + 5);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleVolumeChange((settings.muted ? 0 : settings.volume) - 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [getActiveAudio, handleSeek, handleToggleMute, handleVolumeChange, settings.muted, settings.volume, togglePlayPause]);

  // Import local audio files into IndexedDB (optionally start playback immediately)
  const importFiles = useCallback(
    async (fileList: FileList | File[], playImmediately = false) => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (files.length === 0) {
        showToast('Поддерживаются аудиофайлы MP3, WAV, FLAC, OGG, M4A, AAC.');
        return;
      }

      setImporting(true);
      const added: TrackItem[] = [];
      const targetPlaylistId =
        !playImmediately && activeView.kind === 'playlist' ? activeView.playlistId : null;

      try {
        for (const file of files) {
          const meta = await extractAudioMetadata(file);
          const id = makeId('trk');
          const record: TrackRecord = {
            id,
            title: meta.title,
            artist: meta.artist,
            album: meta.album,
            duration: meta.duration,
            size: file.size,
            mimeType: file.type || 'audio/mpeg',
            fileName: file.name,
            addedAt: Date.now() + added.length,
            favorite: false,
            coverPreset: pickPresetForSeed(`${meta.title}-${meta.artist}`),
            audioBlob: file,
            coverBlob: meta.coverBlob,
          };
          await saveTrack(record);
          added.push(mapTrackRecord(record));
        }

        if (added.length > 0) {
          const addedIds = added.map((t) => t.id);
          setTracks((prev) => [...[...added].reverse(), ...prev]);
          setQueueIds((prev) => {
            if (playImmediately) {
              return [...addedIds, ...prev.filter((id) => !addedIds.includes(id))];
            }
            return [...prev, ...addedIds];
          });

          if (playImmediately) {
            setWaveActive(false);
            setCurrentTrackId(added[0].id);
            setIsPlaying(true);
          } else if (!currentTrackId) {
            setCurrentTrackId(added[0].id);
          }

          if (targetPlaylistId) {
            const target = playlists.find((p) => p.id === targetPlaylistId);
            if (target) {
              const nextIds = [...target.trackIds, ...addedIds];
              const updated = await patchPlaylist(targetPlaylistId, {trackIds: nextIds});
              if (updated) {
                const mapped = mapPlaylistRecord(updated);
                setPlaylists((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
              }
            }
          }

          showToast(
            playImmediately
              ? `Открыт файл: ${added[0].title}`
              : `Добавлено: ${formatTrackCount(added.length)}`,
          );
        }
      } catch {
        showToast('Ошибка сохранения файла. Проверьте свободное место на диске.');
      } finally {
        setImporting(false);
      }
    },
    [activeView, currentTrackId, mapPlaylistRecord, mapTrackRecord, playlists, showToast],
  );

  const importFilesRef = useRef(importFiles);
  useEffect(() => {
    importFilesRef.current = importFiles;
  }, [importFiles]);

  // Open external audio files from OS (PWA File Handling API + Electron IPC/single-instance)
  useEffect(() => {
    if (loading) return;

    // 1. PWA window.launchQueue
    if (window.launchQueue?.setConsumer) {
      try {
        window.launchQueue.setConsumer(async (launchParams) => {
          const handles = launchParams?.files;
          if (!handles || handles.length === 0) return;
          const files: File[] = [];
          for (const handle of handles) {
            try {
              const file = await handle.getFile();
              if (isAudioFile(file)) files.push(file);
            } catch {
              // ignore unreadable handle
            }
          }
          if (files.length > 0) {
            await importFilesRef.current(files, true);
          }
        });
      } catch {
        // ignore unsupported launchQueue quirks
      }
    }

    // 2. Electron desktop (cold start pending files + live second-instance/open-file events)
    const desktop = window.imbiriDesktop;
    if (!desktop?.isElectron) return;

    let cancelled = false;
    const handlePayloads = async (
      payloads: Array<{name: string; mimeType: string; data: Uint8Array}>,
    ) => {
      if (cancelled || !payloads.length) return;
      const files = payloads
        .map((item) => {
          const bytes = new Uint8Array(item.data);
          return new File([bytes], item.name, {type: item.mimeType || 'audio/mpeg'});
        })
        .filter(isAudioFile);
      if (files.length > 0) {
        await importFilesRef.current(files, true);
      }
    };

    desktop.getPendingAudioFiles?.().then(handlePayloads).catch(() => {});
    const unsubscribe = desktop.onOpenAudioFiles?.((payloads) => {
      void handlePayloads(payloads);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [loading]);

  // Drag & drop files anywhere on window
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    if (!e.dataTransfer.types.includes('Files')) return;
    dragDepthRef.current += 1;
    setDragActive(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      importFiles(e.dataTransfer.files);
    }
  };

  // Track mutations
  const handleToggleFavorite = useCallback(
    async (trackId: string) => {
      const target = tracks.find((t) => t.id === trackId);
      if (!target) {
        const stream = streamCacheRef.current.get(trackId) ?? streamItems[trackId];
        if (!stream) return;
        await ensureStreamSaved(stream, true);
        setWaveTaste((prev) => ({
          ...prev,
          likedArtists: {
            ...prev.likedArtists,
            [stream.artist]: (prev.likedArtists[stream.artist] ?? 0) + 1,
          },
          likedGenres: stream.genre
            ? {
                ...prev.likedGenres,
                [stream.genre]: (prev.likedGenres[stream.genre] ?? 0) + 1,
              }
            : prev.likedGenres,
        }));
        showToast('Сохранено в избранное');
        return;
      }
      const nextFav = !target.favorite;
      setTracks((prev) =>
        prev.map((t) => (t.id === trackId ? {...t, favorite: nextFav} : t)),
      );
      await patchTrack(trackId, {favorite: nextFav});
      if (nextFav) {
        setWaveTaste((prev) => ({
          ...prev,
          likedArtists: {
            ...prev.likedArtists,
            [target.artist]: (prev.likedArtists[target.artist] ?? 0) + 1,
          },
          likedGenres: target.genre
            ? {
                ...prev.likedGenres,
                [target.genre]: (prev.likedGenres[target.genre] ?? 0) + 1,
              }
            : prev.likedGenres,
        }));
      }
    },
    [ensureStreamSaved, showToast, streamItems, tracks],
  );

  const handleToggleLikeStream = useCallback(
    async (track: TrackItem) => {
      registerStreamTracks([track]);
      await handleToggleFavorite(track.id);
    },
    [handleToggleFavorite, registerStreamTracks],
  );

  const handleSaveStreamToLibrary = useCallback(
    async (track: TrackItem) => {
      if (savedTrackIds.has(track.id)) {
        showToast('Трек уже в вашей медиатеке');
        return;
      }
      registerStreamTracks([track]);
      await ensureStreamSaved(track, false);
      showToast(`Сохранено в медиатеку: ${track.title}`);
    },
    [ensureStreamSaved, registerStreamTracks, savedTrackIds, showToast],
  );

  const handleDeleteTrack = useCallback(
    async (trackId: string) => {
      await deleteTrackRecord(trackId);
      const prevUrl = coverUrlsRef.current.get(`track:${trackId}`);
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
        coverUrlsRef.current.delete(`track:${trackId}`);
      }
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setPlaylists((prev) =>
        prev.map((p) => ({...p, trackIds: p.trackIds.filter((id) => id !== trackId)})),
      );
      setQueueIds((prev) => prev.filter((id) => id !== trackId));
      if (currentTrackId === trackId) {
        const remaining = tracks.filter((t) => t.id !== trackId);
        setCurrentTrackId(remaining[0]?.id ?? null);
        setIsPlaying(false);
      }
      showToast('Трек удалён из медиатеки');
    },
    [currentTrackId, showToast, tracks],
  );

  const handleSaveCover = useCallback(
    async (
      target: {kind: 'track'; item: TrackItem} | {kind: 'playlist'; item: PlaylistItem},
      value: {coverBlob: Blob | null | undefined; coverPreset: string},
    ) => {
      if (target.kind === 'track') {
        if (!savedTrackIds.has(target.item.id) && target.item.source === 'stream') {
          await ensureStreamSaved(target.item, false);
        }
        const updates: Partial<TrackRecord> = {coverPreset: value.coverPreset};
        if (value.coverBlob !== undefined) {
          updates.coverBlob = value.coverBlob;
        }
        const updated = await patchTrack(target.item.id, updates);
        if (updated) {
          const mapped = mapTrackRecord(updated);
          setTracks((prev) => prev.map((t) => (t.id === mapped.id ? mapped : t)));
          showToast('Обложка трека обновлена');
        }
      } else {
        const updates: Partial<PlaylistRecord> = {coverPreset: value.coverPreset};
        if (value.coverBlob !== undefined) {
          updates.coverBlob = value.coverBlob;
        }
        const updated = await patchPlaylist(target.item.id, updates);
        if (updated) {
          const mapped = mapPlaylistRecord(updated);
          setPlaylists((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
          showToast('Обложка плейлиста обновлена');
        }
      }
    },
    [ensureStreamSaved, mapPlaylistRecord, mapTrackRecord, savedTrackIds, showToast],
  );

  const handleSaveTrackEdit = useCallback(
    async (
      trackId: string,
      updates: {
        title: string;
        artist: string;
        album: string;
        coverPreset: string;
        coverBlob: Blob | null | undefined;
      },
    ) => {
      const payload: Partial<TrackRecord> = {
        title: updates.title,
        artist: updates.artist,
        album: updates.album,
        coverPreset: updates.coverPreset,
      };
      if (updates.coverBlob !== undefined) {
        payload.coverBlob = updates.coverBlob;
      }
      const updated = await patchTrack(trackId, payload);
      if (updated) {
        const mapped = mapTrackRecord(updated);
        setTracks((prev) => prev.map((t) => (t.id === mapped.id ? mapped : t)));
        showToast('Информация о треке сохранена');
      }
    },
    [mapTrackRecord, showToast],
  );

  // Playlist mutations
  const handleSavePlaylistModal = useCallback(
    async (data: {
      name: string;
      description: string;
      coverPreset: string;
      coverBlob: Blob | null | undefined;
    }) => {
      if (!playlistModalState) return;
      if (playlistModalState.mode === 'create') {
        let initialIds: string[] = [];
        if (playlistModalState.initialTrack) {
          registerStreamTracks([playlistModalState.initialTrack]);
          await ensureStreamSaved(playlistModalState.initialTrack, false);
          initialIds = [playlistModalState.initialTrack.id];
        } else if (playlistModalState.initialTrackId) {
          initialIds = [playlistModalState.initialTrackId];
        }
        const id = makeId('pl');
        const now = Date.now();
        const record: PlaylistRecord = {
          id,
          name: data.name,
          description: data.description,
          trackIds: initialIds,
          createdAt: now,
          updatedAt: now,
          coverPreset: data.coverPreset,
          coverBlob: data.coverBlob ?? null,
        };
        await savePlaylist(record);
        const mapped = mapPlaylistRecord(record);
        setPlaylists((prev) => [...prev, mapped]);
        setActiveView({kind: 'playlist', playlistId: mapped.id});
        showToast(`Плейлист «${mapped.name}» создан`);
      } else if (playlistModalState.playlist) {
        const payload: Partial<PlaylistRecord> = {
          name: data.name,
          description: data.description,
          coverPreset: data.coverPreset,
        };
        if (data.coverBlob !== undefined) {
          payload.coverBlob = data.coverBlob;
        }
        const updated = await patchPlaylist(playlistModalState.playlist.id, payload);
        if (updated) {
          const mapped = mapPlaylistRecord(updated);
          setPlaylists((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
          showToast('Плейлист обновлён');
        }
      }
    },
    [ensureStreamSaved, mapPlaylistRecord, playlistModalState, registerStreamTracks, showToast],
  );

  const handleToggleTrackInPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target) return;
      const exists = target.trackIds.includes(trackId);
      const nextIds = exists
        ? target.trackIds.filter((id) => id !== trackId)
        : [...target.trackIds, trackId];
      const updated = await patchPlaylist(playlistId, {trackIds: nextIds});
      if (updated) {
        const mapped = mapPlaylistRecord(updated);
        setPlaylists((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
        showToast(exists ? `Убрано из «${target.name}»` : `Добавлено в «${target.name}»`);
      }
    },
    [mapPlaylistRecord, playlists, showToast],
  );

  const handleToggleStreamInPlaylist = useCallback(
    async (playlistId: string, track: TrackItem) => {
      registerStreamTracks([track]);
      await ensureStreamSaved(track, false);
      await handleToggleTrackInPlaylist(playlistId, track.id);
    },
    [ensureStreamSaved, handleToggleTrackInPlaylist, registerStreamTracks],
  );

  const handleMoveTrackInPlaylist = useCallback(
    async (playlistId: string, index: number, direction: -1 | 1) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target) return;
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= target.trackIds.length) return;
      const nextIds = [...target.trackIds];
      const [moved] = nextIds.splice(index, 1);
      nextIds.splice(nextIdx, 0, moved);
      const updated = await patchPlaylist(playlistId, {trackIds: nextIds});
      if (updated) {
        const mapped = mapPlaylistRecord(updated);
        setPlaylists((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
      }
    },
    [mapPlaylistRecord, playlists],
  );

  const handleDeletePlaylist = useCallback(
    async (playlistId: string) => {
      await deletePlaylistRecord(playlistId);
      const prevUrl = coverUrlsRef.current.get(`playlist:${playlistId}`);
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
        coverUrlsRef.current.delete(`playlist:${playlistId}`);
      }
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      setConfirmDeletePlaylistId(null);
      if (activeView.kind === 'playlist' && activeView.playlistId === playlistId) {
        setActiveView({kind: 'home'});
      }
      showToast('Плейлист удалён');
    },
    [activeView, showToast],
  );

  const handleClearLibrary = useCallback(async () => {
    await clearAllLibrary();
    coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    coverUrlsRef.current.clear();
    setTracks([]);
    setPlaylists([]);
    setQueueIds([]);
    setCurrentTrackId(null);
    setIsPlaying(false);
    setActiveView({kind: 'home'});
    localStorage.removeItem(LAST_TRACK_KEY);
    showToast('Медиатека очищена');
  }, [showToast]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'addedAt' ? 'desc' : 'asc');
    }
  };

  const handlePlayAll = (shuffleMode = false) => {
    if (displayedTracks.length === 0) return;
    const ids = displayedTracks.map((t) => t.id);
    if (shuffleMode) {
      setSettings((prev) => ({...prev, shuffle: true}));
      const pick = ids[Math.floor(Math.random() * ids.length)];
      playTrack(pick, ids);
    } else {
      playTrack(ids[0], ids);
    }
  };

  const viewTitle = useMemo(() => {
    if (activeView.kind === 'home') return 'Главная';
    if (activeView.kind === 'wave') return 'Моя волна';
    if (activeView.kind === 'discover') return 'Поиск онлайн';
    if (activeView.kind === 'all') return 'Все треки';
    if (activeView.kind === 'favorites') return 'Избранное';
    if (activeView.kind === 'queue') return 'Очередь';
    return activePlaylist?.name ?? 'Плейлист';
  }, [activeView, activePlaylist]);

  return (
    <div
      className="imbiri-shell h-dvh w-full flex flex-col bg-[#041118] text-[#edf1f5] overflow-hidden relative"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <AppWallpaper wallpaper={activeWallpaper} customImageUrl={customBgDataUrl} />
      {/* CORS-safe audio engine (local blobs + Audius) wired to Web Audio analyser */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={(e) => {
          if (activeEngineRef.current === 'cors') {
            setCurrentTime(e.currentTarget.currentTime);
          }
        }}
        onLoadedMetadata={(e) => {
          if (activeEngineRef.current !== 'cors') return;
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            if (currentTrackId && savedTrackIds.has(currentTrackId)) {
              const t = trackMap.get(currentTrackId);
              if (t && (!t.duration || Math.abs(t.duration - d) > 2)) {
                setTracks((prev) =>
                  prev.map((item) => (item.id === currentTrackId ? {...item, duration: d} : item)),
                );
                patchTrack(currentTrackId, {duration: d}).catch(() => {});
              }
            }
          }
        }}
        onEnded={() => {
          if (activeEngineRef.current !== 'cors') return;
          if (settings.repeat === 'one' && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          } else {
            handleNext();
          }
        }}
        onError={() => {
          if (activeEngineRef.current !== 'cors') return;
          if (currentTrack?.source === 'stream') {
            showToast('Поток недоступен — пробуем следующий трек');
            if (waveActive) {
              handleNext();
            } else {
              setIsPlaying(false);
            }
          }
        }}
        onPause={() => {
          if (activeEngineRef.current === 'cors') setIsPlaying(false);
        }}
        onPlay={() => {
          if (activeEngineRef.current === 'cors') setIsPlaying(true);
        }}
      />

      {/* Plain audio engine (Openverse/Jamendo Creative Commons full-length MP3s without CORS restrictions) */}
      <audio
        ref={plainAudioRef}
        preload="metadata"
        onTimeUpdate={(e) => {
          if (activeEngineRef.current === 'plain') {
            setCurrentTime(e.currentTarget.currentTime);
          }
        }}
        onLoadedMetadata={(e) => {
          if (activeEngineRef.current !== 'plain') return;
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDuration(d);
            if (currentTrackId && savedTrackIds.has(currentTrackId)) {
              const t = trackMap.get(currentTrackId);
              if (t && (!t.duration || Math.abs(t.duration - d) > 2)) {
                setTracks((prev) =>
                  prev.map((item) => (item.id === currentTrackId ? {...item, duration: d} : item)),
                );
                patchTrack(currentTrackId, {duration: d}).catch(() => {});
              }
            }
          }
        }}
        onEnded={() => {
          if (activeEngineRef.current !== 'plain') return;
          if (settings.repeat === 'one' && plainAudioRef.current) {
            plainAudioRef.current.currentTime = 0;
            plainAudioRef.current.play().catch(() => {});
          } else {
            handleNext();
          }
        }}
        onError={() => {
          if (activeEngineRef.current !== 'plain') return;
          showToast('Поток недоступен — пробуем следующий трек');
          if (waveActive) {
            handleNext();
          } else {
            setIsPlaying(false);
          }
        }}
        onPause={() => {
          if (activeEngineRef.current === 'plain') setIsPlaying(false);
        }}
        onPlay={() => {
          if (activeEngineRef.current === 'plain') setIsPlaying(true);
        }}
      />

      {/* Hidden multi-file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a,.aac,.opus,.webm"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            importFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Top Windows-style title bar */}
      <header className="imbiri-topbar relative z-10 h-12 shrink-0 bg-[#07101b] border-b border-white/[0.06] px-3 sm:px-4 flex items-center justify-between gap-3 sm:gap-6 select-none">
        {/* Left: menu button + brand wordmark */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Открыть меню"
            className="lg:hidden w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveView({kind: 'home'})}
            className="flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2] rounded-md pr-1"
          >
            <GooseLogo className="w-6 h-6 shrink-0" />
            <span className="text-[15px] font-bold tracking-tight text-[#edf1f5] whitespace-nowrap">
              Imbiri
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 text-[13px] text-[#6d7885] ml-2 min-w-0">
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[#a6b2be] truncate max-w-[180px]">{viewTitle}</span>
          </div>
        </div>

        {/* Center: search bar matching screenshot's #1a222c (Enter searches online!) */}
        <div className="flex-1 max-w-md min-w-0">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#6d7885] absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={activeView.kind === 'discover' ? onlineQuery : searchQuery}
              onChange={(e) => {
                if (activeView.kind === 'discover') {
                  setOnlineQuery(e.target.value);
                } else {
                  setSearchQuery(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && activeView.kind !== 'discover' && searchQuery.trim()) {
                  setOnlineQuery(searchQuery.trim());
                  setActiveView({kind: 'discover'});
                }
              }}
              placeholder={
                activeView.kind === 'discover'
                  ? 'Искать треки онлайн…'
                  : 'Поиск (Enter — искать онлайн)'
              }
              className="w-full h-8 pl-8 pr-8 rounded-md bg-[#1a222c] border border-white/[0.06] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none transition-colors"
            />
            {(activeView.kind === 'discover' ? onlineQuery : searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  if (activeView.kind === 'discover') {
                    setOnlineQuery('');
                  } else {
                    setSearchQuery('');
                  }
                }}
                aria-label="Очистить поиск"
                className="absolute right-2 text-[#6d7885] hover:text-[#edf1f5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: primary action chip */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="h-8 px-3 flex items-center gap-1.5 rounded-md bg-[#12283e] hover:bg-[#193855] border border-[#1c85e2]/30 text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5 text-[#7cd9fc]" />
            <span className="hidden sm:inline">{importing ? 'Импорт…' : 'Добавить треки'}</span>
          </button>
        </div>
      </header>

      {/* Main workspace row */}
      <div className="imbiri-workspace flex-1 flex min-h-0 overflow-hidden relative z-10">
        <Sidebar
          activeView={activeView}
          onSelectView={(v) => {
            setActiveView(v);
            setConfirmDeletePlaylistId(null);
          }}
          playlists={playlists}
          totalTracks={tracks.length}
          favoriteCount={favoriteTracks.length}
          queueCount={queueIds.length}
          storageUsedBytes={storageUsedBytes}
          storageQuotaBytes={storageQuotaBytes}
          onOpenCreatePlaylist={() => setPlaylistModalState({mode: 'create'})}
          onOpenSettings={() => setShowSettings(true)}
          canInstallPwa={isInstallable}
          onInstallPwa={() => {
            install().catch(() => {});
          }}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Scrollable canvas */}
        <main className="imbiri-main flex-1 min-w-0 bg-[#151d23] overflow-y-auto">
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-7">
            {loading ? (
              <div className="space-y-4 py-8">
                <div className="h-6 w-40 rounded bg-[#20262d] animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-24 rounded-lg bg-[#20262d] animate-pulse" />
                  ))}
                </div>
                <div className="h-12 rounded-md bg-[#20262d] animate-pulse" />
                <div className="h-12 rounded-md bg-[#20262d] animate-pulse" />
              </div>
            ) : activeView.kind === 'wave' ? (
              <WaveView
                waveActive={waveActive}
                waveLoading={waveLoading}
                waveError={waveError}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                analyser={activeEngine === 'cors' ? analyserNode : null}
                filters={waveFilters}
                history={waveHistory}
                savedTrackIds={savedTrackIds}
                favoriteIds={favoriteIds}
                favoritesCount={favoriteTracks.length}
                playlists={playlists}
                onStartOrToggleWave={handleStartOrToggleWave}
                onPrev={handlePrev}
                onNext={handleNext}
                onDislike={handleWaveDislike}
                onToggleLike={handleToggleLikeStream}
                onChangeFilters={handleChangeWaveFilters}
                onPlayHistoryTrack={(track) => playStreamTrack(track, waveHistory, true)}
                onToggleTrackInPlaylist={handleToggleStreamInPlaylist}
                onCreatePlaylistWithTrack={(track) =>
                  setPlaylistModalState({mode: 'create', initialTrack: track})
                }
                onRefreshWave={() => loadMoreWaveTracks(waveFilters, true, true)}
              />
            ) : activeView.kind === 'discover' ? (
              <OnlineSearchView
                query={onlineQuery}
                onQueryChange={setOnlineQuery}
                currentTrackId={currentTrackId}
                isPlaying={isPlaying}
                savedTrackIds={savedTrackIds}
                favoriteIds={favoriteIds}
                playlists={playlists}
                onPlayTrack={(track, list) => playStreamTrack(track, list, false)}
                onTogglePlayPause={togglePlayPause}
                onSaveToLibrary={handleSaveStreamToLibrary}
                onToggleLike={handleToggleLikeStream}
                onToggleTrackInPlaylist={handleToggleStreamInPlaylist}
                onCreatePlaylistWithTrack={(track) =>
                  setPlaylistModalState({mode: 'create', initialTrack: track})
                }
              />
            ) : activeView.kind === 'home' ? (
              <>
                {/* Моя волна compact hero card matching Imbiri palette */}
                <section className="imbiri-hero-banner imbiri-card-frame rounded-xl border border-white/[0.06] px-5 py-5 sm:px-6 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Radio className="w-5 h-5 text-[#7cd9fc] shrink-0" />
                      <h1 className="text-[20px] sm:text-[22px] font-bold text-[#edf1f5] truncate">
                        Моя волна
                      </h1>
                    </div>
                    <p className="text-[13px] text-[#a6b2be] max-w-xl">
                      {waveActive && currentTrack
                        ? `Сейчас играет: ${currentTrack.title} — ${currentTrack.artist}`
                        : 'Бесконечный поток музыки без скачивания — подстраивается под ваши лайки и пропуски.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleStartOrToggleWave();
                        setActiveView({kind: 'wave'});
                      }}
                      disabled={waveLoading && !waveActive}
                      className="h-10 px-5 flex items-center gap-2 rounded-full bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {waveLoading && !waveActive ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : waveActive && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                      <span>{waveActive && isPlaying ? 'Пауза' : 'Запустить волну'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveView({kind: 'discover'})}
                      className="h-10 px-3.5 rounded-full bg-[#131a24]/80 hover:bg-[#1d2530] border border-white/[0.08] text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Поиск онлайн
                    </button>
                  </div>
                </section>

                {/* Quick access tiles echoing the reference "Избранное" row */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[#edf1f5]">Быстрый доступ</h2>
                    <span className="text-[12px] text-[#6d7885] font-mono tabular-nums">
                      {formatTrackCount(tracks.length)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveView({kind: 'discover'})}
                      className="imbiri-card-frame flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                    >
                      <Search className="w-7 h-7 text-[#7cd9fc]" />
                      <span className="text-[13px] font-medium text-[#edf1f5]">Поиск онлайн</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveView({kind: 'all'})}
                      className="imbiri-card-frame flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                    >
                      <Music className="w-7 h-7 text-[#7ce0cf]" />
                      <span className="text-[13px] font-medium text-[#edf1f5]">Все треки</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveView({kind: 'favorites'})}
                      className="imbiri-card-frame flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                    >
                      <Heart className="w-7 h-7 text-[#e3a1a8]" />
                      <span className="text-[13px] font-medium text-[#edf1f5]">Избранное</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPlaylistModalState({mode: 'create'})}
                      className="imbiri-card-frame flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                    >
                      <Plus className="w-7 h-7 text-[#1c85e2]" />
                      <span className="text-[13px] font-medium text-[#edf1f5]">Новый плейлист</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="imbiri-card-frame col-span-2 sm:col-span-1 flex flex-col items-center justify-center gap-2 p-4 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                    >
                      <Upload className="w-7 h-7 text-[#f0b878]" />
                      <span className="text-[13px] font-medium text-[#edf1f5]">Загрузить</span>
                    </button>
                  </div>
                </section>

                {/* Playlists grid echoing the reference "Диски" cards */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[#edf1f5]">Плейлисты</h2>
                    <button
                      type="button"
                      onClick={() => setPlaylistModalState({mode: 'create'})}
                      className="text-[12px] font-medium text-[#7cd9fc] hover:underline cursor-pointer"
                    >
                      + Создать
                    </button>
                  </div>

                  {playlists.length === 0 ? (
                    <div className="imbiri-card-frame p-5 rounded-lg bg-[#20262d]/65 border border-white/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-[13px] font-medium text-[#edf1f5]">Плейлистов пока нет</p>
                        <p className="text-[12px] text-[#a6b2be] mt-0.5">
                          Собирайте любимые треки в подборки и ставьте для них свои обложки.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPlaylistModalState({mode: 'create'})}
                        className="h-8 px-3.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[12px] font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Создать плейлист
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                      {playlists.map((pl) => {
                        const plTracks = pl.trackIds
                          .map((id) => trackMap.get(id))
                          .filter((t): t is TrackItem => Boolean(t));
                        const plDuration = plTracks.reduce((sum, t) => sum + (t.duration || 0), 0);
                        const hasCurrent = pl.trackIds.includes(currentTrackId ?? '');

                        return (
                          <div
                            key={pl.id}
                            onClick={() => setActiveView({kind: 'playlist', playlistId: pl.id})}
                            className="imbiri-card-frame group flex items-center gap-3.5 p-3.5 rounded-lg bg-[#20262d] hover:bg-[#262d36] border border-white/[0.04] transition-colors cursor-pointer"
                          >
                            <CoverArt
                              src={pl.coverUrl}
                              presetId={pl.coverPreset}
                              alt={pl.name}
                              className="w-12 h-12"
                              roundedClass="rounded-md"
                              iconClassName="w-5 h-5"
                              onEditClick={() => setCoverModalState({kind: 'playlist', item: pl})}
                              editLabel="Обложка"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-[13px] font-semibold text-[#edf1f5] truncate">
                                {pl.name}
                              </p>
                              <div className="h-1 w-full rounded-full bg-[#2e333a] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#1c85e2]"
                                  style={{
                                    width: `${hasCurrent ? 100 : Math.min(100, plTracks.length * 12)}%`,
                                  }}
                                />
                              </div>
                              <p className="text-[11px] text-[#a6b2be] font-mono tabular-nums truncate">
                                {formatTrackCount(plTracks.length)} · {formatTotalDuration(plDuration)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Recently added */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[#edf1f5]">
                      {searchQuery ? 'Результаты поиска' : 'Недавно добавленные'}
                    </h2>
                    {tracks.length > 0 && !searchQuery && (
                      <button
                        type="button"
                        onClick={() => setActiveView({kind: 'all'})}
                        className="text-[12px] font-medium text-[#7cd9fc] hover:underline cursor-pointer"
                      >
                        Показать все
                      </button>
                    )}
                  </div>

                  <TrackList
                    tracks={displayedTracks}
                    currentTrackId={currentTrackId}
                    isPlaying={isPlaying}
                    playlists={playlists}
                    density={settings.listDensity ?? 'normal'}
                    onPlayTrack={(id) => playTrack(id, displayedTracks.map((t) => t.id))}
                    onTogglePlayPause={togglePlayPause}
                    onToggleFavorite={handleToggleFavorite}
                    onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
                    onEditTrack={(t) => setEditingTrack(t)}
                    onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
                    onCreatePlaylistWithTrack={(trackId) =>
                      setPlaylistModalState({mode: 'create', initialTrackId: trackId})
                    }
                    onDeleteTrack={handleDeleteTrack}
                    onEmptyAction={() => fileInputRef.current?.click()}
                  />
                </section>
              </>
            ) : activeView.kind === 'playlist' && activePlaylist ? (
              <>
                {/* Playlist header with large editable cover */}
                <section className="flex flex-col sm:flex-row sm:items-end gap-5 pb-4 border-b border-white/[0.06]">
                  <CoverArt
                    src={activePlaylist.coverUrl}
                    presetId={activePlaylist.coverPreset}
                    alt={activePlaylist.name}
                    className="w-28 h-28 sm:w-36 sm:h-36"
                    roundedClass="rounded-xl"
                    iconClassName="w-10 h-10"
                    onEditClick={() =>
                      setCoverModalState({kind: 'playlist', item: activePlaylist})
                    }
                    editLabel="Сменить обложку"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <h1 className="text-[24px] sm:text-[28px] font-bold text-[#edf1f5] leading-tight truncate">
                      {activePlaylist.name}
                    </h1>
                    {activePlaylist.description && (
                      <p className="text-[13px] text-[#a6b2be] max-w-2xl">
                        {activePlaylist.description}
                      </p>
                    )}
                    <p className="text-[12px] text-[#6d7885] font-mono tabular-nums">
                      {formatTrackCount(displayedTracks.length)} ·{' '}
                      {formatTotalDuration(displayedTotalDuration)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        disabled={displayedTracks.length === 0}
                        onClick={() => handlePlayAll(false)}
                        className="h-9 px-4 flex items-center gap-2 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-white text-[13px] font-medium transition-colors cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Слушать</span>
                      </button>

                      <button
                        type="button"
                        disabled={displayedTracks.length === 0}
                        onClick={() => handlePlayAll(true)}
                        className="h-9 px-3.5 flex items-center gap-1.5 rounded-md bg-[#20262d] hover:bg-[#262d36] disabled:opacity-40 text-[#edf1f5] text-[13px] font-medium transition-colors cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-[#a6b2be]" />
                        <span>Вперемешку</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setCoverModalState({kind: 'playlist', item: activePlaylist})
                        }
                        className="h-9 px-3 flex items-center gap-1.5 rounded-md bg-[#20262d] hover:bg-[#262d36] text-[#a6b2be] hover:text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Обложка</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPlaylistModalState({mode: 'edit', playlist: activePlaylist})
                        }
                        className="h-9 px-3 flex items-center gap-1.5 rounded-md bg-[#20262d] hover:bg-[#262d36] text-[#a6b2be] hover:text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Изменить</span>
                      </button>

                      {confirmDeletePlaylistId === activePlaylist.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeletePlaylist(activePlaylist.id)}
                            className="h-9 px-3 rounded-md bg-[#a43a42] hover:bg-[#bd4750] text-white text-[12px] font-medium cursor-pointer"
                          >
                            Подтвердить удаление
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePlaylistId(null)}
                            className="h-9 px-2.5 text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlaylistId(activePlaylist.id)}
                          aria-label="Удалить плейлист"
                          className="h-9 w-9 flex items-center justify-center rounded-md text-[#6d7885] hover:text-[#e3a1a8] hover:bg-[#3a1f24] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                <TrackList
                  tracks={displayedTracks}
                  currentTrackId={currentTrackId}
                  isPlaying={isPlaying}
                  playlists={playlists}
                  density={settings.listDensity ?? 'normal'}
                  playlistContextId={activePlaylist.id}
                  onPlayTrack={(id) => playTrack(id, displayedTracks.map((t) => t.id))}
                  onTogglePlayPause={togglePlayPause}
                  onToggleFavorite={handleToggleFavorite}
                  onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
                  onEditTrack={(t) => setEditingTrack(t)}
                  onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
                  onCreatePlaylistWithTrack={(trackId) =>
                    setPlaylistModalState({mode: 'create', initialTrackId: trackId})
                  }
                  onDeleteTrack={handleDeleteTrack}
                  onRemoveFromPlaylist={(trackId) =>
                    handleToggleTrackInPlaylist(activePlaylist.id, trackId)
                  }
                  onMoveTrackInPlaylist={
                    searchQuery
                      ? undefined
                      : (index, direction) =>
                          handleMoveTrackInPlaylist(activePlaylist.id, index, direction)
                  }
                  emptyTitle="В этом плейлисте пока пусто"
                  emptyHint="Добавьте файлы прямо сюда или выберите «В плейлист…» у любого трека в медиатеке."
                  onEmptyAction={() => fileInputRef.current?.click()}
                  emptyActionLabel="Добавить аудиофайлы"
                />
              </>
            ) : (
              <>
                {/* All tracks / Favorites / Queue header */}
                <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-white/[0.06]">
                  <div>
                    <h1 className="text-[24px] font-bold text-[#edf1f5]">{viewTitle}</h1>
                    <p className="text-[12px] text-[#6d7885] font-mono tabular-nums mt-1">
                      {formatTrackCount(displayedTracks.length)} ·{' '}
                      {formatTotalDuration(displayedTotalDuration)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={displayedTracks.length === 0}
                      onClick={() => handlePlayAll(false)}
                      className="h-9 px-4 flex items-center gap-2 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-white text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Слушать</span>
                    </button>

                    <button
                      type="button"
                      disabled={displayedTracks.length === 0}
                      onClick={() => handlePlayAll(true)}
                      className="h-9 px-3.5 flex items-center gap-1.5 rounded-md bg-[#20262d] hover:bg-[#262d36] disabled:opacity-40 text-[#edf1f5] text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#a6b2be]" />
                      <span>Вперемешку</span>
                    </button>
                  </div>
                </section>

                <TrackList
                  tracks={displayedTracks}
                  currentTrackId={currentTrackId}
                  isPlaying={isPlaying}
                  playlists={playlists}
                  density={settings.listDensity ?? 'normal'}
                  sortField={
                    activeView.kind === 'all' || activeView.kind === 'favorites'
                      ? sortField
                      : undefined
                  }
                  sortDirection={
                    activeView.kind === 'all' || activeView.kind === 'favorites'
                      ? sortDirection
                      : undefined
                  }
                  onSort={
                    activeView.kind === 'all' || activeView.kind === 'favorites'
                      ? handleSort
                      : undefined
                  }
                  onPlayTrack={(id) => playTrack(id, displayedTracks.map((t) => t.id))}
                  onTogglePlayPause={togglePlayPause}
                  onToggleFavorite={handleToggleFavorite}
                  onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
                  onEditTrack={(t) => setEditingTrack(t)}
                  onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
                  onCreatePlaylistWithTrack={(trackId) =>
                    setPlaylistModalState({mode: 'create', initialTrackId: trackId})
                  }
                  onDeleteTrack={handleDeleteTrack}
                  emptyTitle={
                    activeView.kind === 'favorites'
                      ? 'В избранном пока нет треков'
                      : searchQuery
                        ? 'Ничего не найдено'
                        : 'Медиатека пуста'
                  }
                  emptyHint={
                    activeView.kind === 'favorites'
                      ? 'Нажмите на значок сердца рядом с любым треком, чтобы сохранить его здесь.'
                      : searchQuery
                        ? 'Попробуйте изменить запрос или очистить поле поиска.'
                        : 'Перетащите MP3, FLAC, WAV или M4A файлы прямо в окно плеера.'
                  }
                  onEmptyAction={
                    activeView.kind === 'favorites' || searchQuery
                      ? undefined
                      : () => fileInputRef.current?.click()
                  }
                />
              </>
            )}
          </div>
        </main>

        {/* Right Now Playing Panel */}
        {settings.showNowPlayingPanel && (
          <div className="hidden md:block h-full">
            <NowPlayingPanel
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              playbackRate={settings.playbackRate}
              analyser={activeEngine === 'cors' ? analyserNode : null}
              upcomingTracks={upcomingTracks}
              playlists={playlists}
              lyricsLoading={Boolean(currentTrack && lyricsLoadingId === currentTrack.id)}
              lyricsNotFound={Boolean(currentTrack && lyricsNotFoundIds[currentTrack.id])}
              defaultAutoScroll={settings.karaokeAutoScroll !== false}
              aiDisabled={Boolean(settings.disableAiGeneration)}
              onSeek={handleSeek}
              onFetchLyrics={handleFetchLyrics}
              onGenerateAiLyrics={
                settings.disableAiGeneration ? undefined : handleGenerateAiLyrics
              }
              onSaveLyrics={handleSaveLyrics}
              onSaveLyricsOffset={handleSaveLyricsOffset}
              onOpenLyricsSync={() => setShowLyricsSync(true)}
              onOpenKaraoke={() => setShowKaraoke(true)}
              onPlayTrack={(id) => playTrack(id)}
              onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
              onToggleFavorite={handleToggleFavorite}
              onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
              onClose={() =>
                setSettings((prev) => ({...prev, showNowPlayingPanel: false}))
              }
            />
          </div>
        )}
      </div>

      {/* Mobile Now Playing Drawer */}
      {settings.showNowPlayingPanel && (
        <div className="fixed inset-0 z-40 md:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-[#041118]/75"
            onClick={() => setSettings((prev) => ({...prev, showNowPlayingPanel: false}))}
          />
          <div className="relative z-10 w-full max-w-xs h-full shadow-2xl">
            <NowPlayingPanel
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              playbackRate={settings.playbackRate}
              analyser={activeEngine === 'cors' ? analyserNode : null}
              upcomingTracks={upcomingTracks}
              playlists={playlists}
              lyricsLoading={Boolean(currentTrack && lyricsLoadingId === currentTrack.id)}
              lyricsNotFound={Boolean(currentTrack && lyricsNotFoundIds[currentTrack.id])}
              defaultAutoScroll={settings.karaokeAutoScroll !== false}
              aiDisabled={Boolean(settings.disableAiGeneration)}
              onSeek={handleSeek}
              onFetchLyrics={handleFetchLyrics}
              onGenerateAiLyrics={
                settings.disableAiGeneration ? undefined : handleGenerateAiLyrics
              }
              onSaveLyrics={handleSaveLyrics}
              onSaveLyricsOffset={handleSaveLyricsOffset}
              onOpenLyricsSync={() => setShowLyricsSync(true)}
              onOpenKaraoke={() => setShowKaraoke(true)}
              onPlayTrack={(id) => playTrack(id)}
              onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
              onToggleFavorite={handleToggleFavorite}
              onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
              onClose={() =>
                setSettings((prev) => ({...prev, showNowPlayingPanel: false}))
              }
            />
          </div>
        </div>
      )}

      {/* Grounded bottom playback dock */}
      <PlayerBar
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={settings.volume}
        muted={settings.muted}
        shuffle={settings.shuffle}
        repeat={settings.repeat}
        playbackRate={settings.playbackRate}
        showNowPlayingPanel={settings.showNowPlayingPanel}
        onTogglePlayPause={togglePlayPause}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleShuffle={() => setSettings((prev) => ({...prev, shuffle: !prev.shuffle}))}
        onCycleRepeat={handleCycleRepeat}
        onCyclePlaybackRate={handleCyclePlaybackRate}
        onToggleFavorite={handleToggleFavorite}
        onEditCover={(t) => setCoverModalState({kind: 'track', item: t})}
        onToggleNowPlayingPanel={() =>
          setSettings((prev) => ({
            ...prev,
            showNowPlayingPanel: !prev.showNowPlayingPanel,
          }))
        }
        onOpenKaraoke={() => setShowKaraoke(true)}
        queueActive={activeView.kind === 'queue'}
        onOpenQueue={() => setActiveView({kind: 'queue'})}
      />

      {/* Drag & drop overlay */}
      {dragActive && (
        <div className="fixed inset-0 z-50 bg-[#041118]/92 flex items-center justify-center p-6 pointer-events-none">
          <div className="w-full max-w-md rounded-xl border-2 border-dashed border-[#1c85e2] bg-[#131a24] p-8 text-center">
            <Upload className="w-10 h-10 text-[#7cd9fc] mx-auto mb-3" />
            <p className="text-[16px] font-semibold text-[#edf1f5]">
              Отпустите файлы для добавления в Imbiri
            </p>
            <p className="text-[13px] text-[#a6b2be] mt-1">
              MP3, WAV, FLAC, OGG, M4A, AAC сохранятся локально в плеере
            </p>
          </div>
        </div>
      )}

      {/* Quiet toast notification */}
      {toast && (
        <div className="fixed bottom-28 md:bottom-24 right-4 z-50 px-3.5 py-2 rounded-lg bg-[#1d2530] border border-white/[0.1] shadow-xl text-[12px] font-medium text-[#edf1f5] pointer-events-none">
          {toast}
        </div>
      )}

      {/* Modals */}
      {coverModalState && (
        <CoverEditorModal
          title={
            coverModalState.kind === 'track'
              ? 'Обложка трека'
              : 'Обложка плейлиста'
          }
          subtitle={
            coverModalState.kind === 'track'
              ? `${coverModalState.item.title} — ${coverModalState.item.artist}`
              : coverModalState.item.name
          }
          currentCoverUrl={coverModalState.item.coverUrl}
          currentPreset={coverModalState.item.coverPreset}
          hasCustomCover={coverModalState.item.hasCustomCover}
          onSave={(val) => handleSaveCover(coverModalState, val)}
          onClose={() => setCoverModalState(null)}
        />
      )}

      {playlistModalState && (
        <PlaylistModal
          playlist={playlistModalState.mode === 'edit' ? playlistModalState.playlist : undefined}
          onSave={handleSavePlaylistModal}
          onClose={() => setPlaylistModalState(null)}
        />
      )}

      {editingTrack && (
        <TrackEditModal
          track={editingTrack}
          onSave={(updates) => handleSaveTrackEdit(editingTrack.id, updates)}
          onClose={() => setEditingTrack(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          uiScale={settings.uiScale}
          onChangeUiScale={(scale: UiScaleOption) =>
            setSettings((prev) => ({...prev, uiScale: scale}))
          }
          stylePreset={settings.stylePreset}
          onApplyStylePreset={(presetId) => {
            const preset = getStylePreset(presetId);
            if (!preset) return;
            setSettings((prev) => ({
              ...prev,
              stylePreset: preset.id,
              theme: preset.theme,
              accent: preset.accent,
              customBgHex: undefined,
              customAccentHex: undefined,
              borderRadius: preset.borderRadius,
              listDensity: preset.listDensity,
              coverShape: preset.coverShape,
              cardBorders: preset.cardBorders,
              liquidGlass: Boolean(preset.isGlass),
              wallpaper: preset.wallpaper ?? 'none',
              bgDim: preset.isGlass ? 8 : 30,
            }));
            showToast(`Применён стиль «${preset.label}»`);
          }}
          customPresets={settings.customPresets ?? []}
          onSaveCustomPreset={(name) => {
            const id: CustomStylePreset['id'] = `custom-${Date.now()}`;
            const nextPreset: CustomStylePreset = {
              id,
              name,
              theme: settings.theme ?? 'midnight',
              accent: settings.accent ?? 'blue',
              customBgHex: settings.customBgHex,
              customAccentHex: settings.customAccentHex,
              borderRadius: settings.borderRadius ?? 'rounded',
              listDensity: settings.listDensity ?? 'normal',
              coverShape: settings.coverShape ?? 'rounded',
              cardBorders: settings.cardBorders ?? 'thin',
              uiFont: settings.uiFont ?? 'manrope',
              fontWeight: settings.fontWeight,
              fontScale: settings.fontScale,
              liquidGlass: activeLiquidGlass,
              animationsEnabled: settings.animationsEnabled !== false,
              wallpaper: activeWallpaper,
              bgDim: settings.bgDim ?? 30,
            };
            setSettings((prev) => ({
              ...prev,
              customPresets: [...(prev.customPresets ?? []), nextPreset],
            }));
            showToast(`Пресет «${name}» сохранён`);
          }}
          onDeleteCustomPreset={(id) => {
            setSettings((prev) => ({
              ...prev,
              customPresets: (prev.customPresets ?? []).filter((p) => p.id !== id),
            }));
            showToast('Пресет удалён');
          }}
          onApplyCustomPreset={(preset) => {
            setSettings((prev) => ({
              ...prev,
              stylePreset: undefined,
              theme: preset.theme,
              accent: preset.accent,
              customBgHex: preset.customBgHex,
              customAccentHex: preset.customAccentHex,
              borderRadius: preset.borderRadius,
              listDensity: preset.listDensity,
              coverShape: preset.coverShape,
              cardBorders: preset.cardBorders,
              uiFont: preset.uiFont,
              fontWeight: preset.fontWeight,
              fontScale: preset.fontScale,
              liquidGlass: Boolean(preset.liquidGlass ?? preset.theme === 'ios-glass'),
              animationsEnabled: preset.animationsEnabled,
              wallpaper: preset.wallpaper ?? 'none',
              bgDim: preset.bgDim ?? 30,
            }));
            showToast(`Применён пресет «${preset.name}»`);
          }}
          theme={settings.theme ?? 'midnight'}
          onChangeTheme={(theme) =>
            setSettings((prev) => ({...prev, theme, customBgHex: undefined}))
          }
          accent={settings.accent ?? 'blue'}
          onChangeAccent={(accent) =>
            setSettings((prev) => ({...prev, accent, customAccentHex: undefined}))
          }
          customBgHex={settings.customBgHex}
          onChangeCustomBgHex={(customBgHex) =>
            setSettings((prev) => ({...prev, customBgHex}))
          }
          customAccentHex={settings.customAccentHex}
          onChangeCustomAccentHex={(customAccentHex) =>
            setSettings((prev) => ({...prev, customAccentHex}))
          }
          borderRadius={settings.borderRadius ?? 'rounded'}
          onChangeBorderRadius={(borderRadius) =>
            setSettings((prev) => ({...prev, borderRadius}))
          }
          listDensity={settings.listDensity ?? 'normal'}
          onChangeListDensity={(listDensity) =>
            setSettings((prev) => ({...prev, listDensity}))
          }
          coverShape={settings.coverShape ?? 'rounded'}
          onChangeCoverShape={(coverShape) =>
            setSettings((prev) => ({...prev, coverShape}))
          }
          cardBorders={settings.cardBorders ?? 'thin'}
          onChangeCardBorders={(cardBorders) =>
            setSettings((prev) => ({...prev, cardBorders}))
          }
          uiFont={activeUiFont ?? 'manrope'}
          onChangeUiFont={(uiFont) => setSettings((prev) => ({...prev, uiFont}))}
          customFontName={customFont?.name ?? null}
          onUploadFont={async (file) => {
            if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) {
              showToast('Поддерживаются файлы .ttf, .otf, .woff и .woff2');
              return;
            }
            if (file.size > 2.5 * 1024 * 1024) {
              showToast('Файл шрифта слишком большой (максимум 2.5 МБ)');
              return;
            }
            try {
              const dataUrl = await readFontFileAsDataUrl(file);
              await registerCustomFont(dataUrl);
              const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
              const entry: StoredCustomFont = {name: cleanName, dataUrl};
              localStorage.setItem(CUSTOM_FONT_KEY, JSON.stringify(entry));
              setCustomFont(entry);
              setSettings((prev) => ({...prev, uiFont: 'custom'}));
              showToast(`Шрифт «${cleanName}» подключён`);
            } catch {
              showToast('Не удалось загрузить или сохранить файл шрифта');
            }
          }}
          onClearFont={() => {
            try {
              localStorage.removeItem(CUSTOM_FONT_KEY);
            } catch {
              // ignore storage errors
            }
            if (document.fonts) {
              for (const existing of Array.from(document.fonts)) {
                if (existing.family.replace(/['"]/g, '') === 'ImbiriCustomFont') {
                  document.fonts.delete(existing);
                }
              }
            }
            setCustomFont(null);
            setSettings((prev) => ({
              ...prev,
              uiFont: prev.uiFont === 'custom' ? 'manrope' : prev.uiFont,
            }));
            showToast('Пользовательский шрифт удалён');
          }}
          fontWeight={settings.fontWeight}
          onChangeFontWeight={(fontWeight) => setSettings((prev) => ({...prev, fontWeight}))}
          fontScale={settings.fontScale ?? 1}
          onChangeFontScale={(fontScale) => setSettings((prev) => ({...prev, fontScale}))}
          liquidGlass={activeLiquidGlass}
          onChangeLiquidGlass={(liquidGlass) => setSettings((prev) => ({...prev, liquidGlass}))}
          animationsEnabled={settings.animationsEnabled !== false}
          onChangeAnimationsEnabled={(animationsEnabled) =>
            setSettings((prev) => ({...prev, animationsEnabled}))
          }
          wallpaper={activeWallpaper}
          onChangeWallpaper={(wallpaper) => setSettings((prev) => ({...prev, wallpaper}))}
          bgDim={settings.bgDim ?? 30}
          onChangeBgDim={(bgDim) => setSettings((prev) => ({...prev, bgDim}))}
          customBgDataUrl={customBgDataUrl}
          onUploadWallpaper={async (file) => {
            try {
              const dataUrl = await compressWallpaperFile(file);
              localStorage.setItem(CUSTOM_BG_KEY, dataUrl);
              setCustomBgDataUrl(dataUrl);
              setSettings((prev) => ({...prev, wallpaper: 'custom'}));
              showToast('Фон приложения обновлён');
            } catch {
              showToast('Не удалось сохранить изображение фона (попробуйте файл поменьше)');
            }
          }}
          onClearWallpaper={() => {
            try {
              localStorage.removeItem(CUSTOM_BG_KEY);
            } catch {
              // ignore storage errors
            }
            setCustomBgDataUrl(null);
            setSettings((prev) => ({
              ...prev,
              wallpaper: prev.theme === 'ios-glass' ? 'ios-wave' : 'none',
            }));
            showToast('Пользовательский фон удалён');
          }}
          onResetAppearance={() => {
            setSettings((prev) => ({
              ...prev,
              stylePreset: 'imbiri',
              theme: 'midnight',
              accent: 'blue',
              customBgHex: undefined,
              customAccentHex: undefined,
              borderRadius: 'rounded',
              listDensity: 'normal',
              coverShape: 'rounded',
              cardBorders: 'thin',
              uiFont: 'manrope',
              fontWeight: undefined,
              fontScale: 1,
              liquidGlass: false,
              animationsEnabled: true,
              wallpaper: 'none',
              bgDim: 30,
              uiScale: 'auto',
            }));
            showToast('Оформление сброшено к стандарту Imbiri');
          }}
          eqPreset={settings.eqPreset ?? 'flat'}
          onChangeEqPreset={(eqPreset) => setSettings((prev) => ({...prev, eqPreset}))}
          autoFetchLyrics={settings.autoFetchLyrics !== false}
          onChangeAutoFetchLyrics={(autoFetchLyrics) =>
            setSettings((prev) => ({...prev, autoFetchLyrics}))
          }
          karaokeAutoScroll={settings.karaokeAutoScroll !== false}
          onChangeKaraokeAutoScroll={(karaokeAutoScroll) =>
            setSettings((prev) => ({...prev, karaokeAutoScroll}))
          }
          disableAiGeneration={Boolean(settings.disableAiGeneration)}
          onChangeDisableAiGeneration={(disableAiGeneration) => {
            setSettings((prev) => ({...prev, disableAiGeneration}));
            showToast(
              disableAiGeneration
                ? 'Генерация AI отключена — только реальные треки и база LRCLIB.'
                : 'Генерация AI снова включена.',
            );
          }}
          sleepRemainingSec={sleepRemainingSec}
          onSetSleepTimer={(minutes) => {
            if (minutes === null) {
              setSleepEndAt(null);
              setSleepRemainingSec(null);
              showToast('Таймер сна выключен.');
            } else {
              setSleepEndAt(Date.now() + minutes * 60 * 1000);
              showToast(`Таймер сна установлен на ${minutes} мин.`);
            }
          }}
          totalTracks={tracks.length}
          totalPlaylists={playlists.length}
          storageUsedBytes={storageUsedBytes}
          onClearLibrary={handleClearLibrary}
          onClose={() => setShowSettings(false)}
        />
      )}

      <KaraokeOverlay
        open={showKaraoke}
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        playbackRate={settings.playbackRate}
        lyricsLoading={Boolean(currentTrack && lyricsLoadingId === currentTrack.id)}
        lyricsNotFound={Boolean(currentTrack && lyricsNotFoundIds[currentTrack.id])}
        defaultAutoScroll={settings.karaokeAutoScroll !== false}
        aiDisabled={Boolean(settings.disableAiGeneration)}
        onClose={() => setShowKaraoke(false)}
        onTogglePlayPause={togglePlayPause}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onToggleFavorite={handleToggleFavorite}
        onFetchLyrics={handleFetchLyrics}
        onGenerateAiLyrics={
          settings.disableAiGeneration ? undefined : handleGenerateAiLyrics
        }
        onSaveLyricsOffset={handleSaveLyricsOffset}
        onOpenLyricsSync={() => setShowLyricsSync(true)}
      />

      <LyricsSyncModal
        open={showLyricsSync}
        track={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        onClose={() => setShowLyricsSync(false)}
        onTogglePlayPause={togglePlayPause}
        onSeek={handleSeek}
        onSaveSyncedLyrics={handleSaveLyrics}
      />
    </div>
  );
}
