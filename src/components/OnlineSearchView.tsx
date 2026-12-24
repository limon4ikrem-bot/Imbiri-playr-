import {
  AlertCircle,
  Check,
  CheckCircle2,
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Wifi,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import {
  checkNetworkSources,
  fetchTrendingAudius,
  searchOnlineTracks,
  type NetCheckResponse,
} from '../lib/musicApi';
import type {PlaylistItem, StreamProvider, TrackItem} from '../types';
import {CoverArt} from './CoverArt';

interface OnlineSearchViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  currentTrackId: string | null;
  isPlaying: boolean;
  savedTrackIds: Set<string>;
  favoriteIds: Set<string>;
  playlists: PlaylistItem[];
  onPlayTrack: (track: TrackItem, list: TrackItem[]) => void;
  onTogglePlayPause: () => void;
  onSaveToLibrary: (track: TrackItem) => void;
  onToggleLike: (track: TrackItem) => void;
  onToggleTrackInPlaylist: (playlistId: string, track: TrackItem) => void;
  onCreatePlaylistWithTrack: (track: TrackItem) => void;
}

const SUGGESTIONS = [
  'Lo-Fi',
  'Synthwave',
  'Рок',
  'Джаз',
  'Ambient',
  'Пианино',
  'Phonk',
  'Инди',
];

export function OnlineSearchView({
  query,
  onQueryChange,
  currentTrackId,
  isPlaying,
  savedTrackIds,
  favoriteIds,
  playlists,
  onPlayTrack,
  onTogglePlayPause,
  onSaveToLibrary,
  onToggleLike,
  onToggleTrackInPlaylist,
  onCreatePlaylistWithTrack,
}: OnlineSearchViewProps) {
  const [provider, setProvider] = useState<'all' | StreamProvider>('all');
  const [includeRelated, setIncludeRelated] = useState(true);
  const [results, setResults] = useState<TrackItem[]>([]);
  const [trending, setTrending] = useState<TrackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [netChecking, setNetChecking] = useState(false);
  const [netResult, setNetResult] = useState<NetCheckResponse | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleNetCheck = async () => {
    setNetChecking(true);
    try {
      const res = await checkNetworkSources();
      setNetResult(res);
    } finally {
      setNetChecking(false);
    }
  };

  useEffect(() => {
    if (!openMenuId) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [openMenuId]);

  // Load trending tracks initially so view feels immediately alive
  useEffect(() => {
    let active = true;
    fetchTrendingAudius(undefined, 20)
      .then((list) => {
        if (active) setTrending(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Debounced live online search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const list = await searchOnlineTracks(trimmed, provider, includeRelated);
        if (!cancelled) {
          setResults(list);
        }
      } catch {
        if (!cancelled) {
          setError('Не удалось выполнить поиск. Проверьте подключение к интернету.');
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 380);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, provider, includeRelated]);

  const listToRender = query.trim() ? results : trending;

  return (
    <div className="space-y-6">
      <section className="space-y-4 pb-4 border-b border-white/[0.06]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold text-[#edf1f5]">Поиск онлайн</h1>
            <p className="text-[13px] text-[#a6b2be] mt-1">
              7 источников: полные треки (Audius, Openverse / Jamendo CC, ccMixter, Archive.org), радио (Radio Browser) и превью 30 с (Deezer, iTunes).
            </p>
          </div>

          <button
            type="button"
            onClick={handleNetCheck}
            disabled={netChecking}
            className="h-8 px-3 rounded-md bg-[#1a222c] hover:bg-[#20262d] border border-white/[0.08] text-[12px] font-medium text-[#a6b2be] hover:text-[#edf1f5] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start disabled:opacity-60"
          >
            {netChecking ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7cd9fc]" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-[#7cd9fc]" />
            )}
            <span>Проверить связь</span>
          </button>
        </div>

        {netResult && (
          <div className="rounded-lg bg-[#131a24] border border-white/[0.08] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px] font-medium">
                {netResult.browserOnline && netResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-[#7ce0cf] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#f08b8b] shrink-0" />
                )}
                <span className={netResult.browserOnline && netResult.ok ? 'text-[#edf1f5]' : 'text-[#f08b8b]'}>
                  {!netResult.browserOnline
                    ? 'Нет подключения к интернету'
                    : netResult.ok
                      ? 'Интернет работает — статус источников:'
                      : 'Не удалось достучаться до каталогов'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setNetResult(null)}
                aria-label="Скрыть статус"
                className="text-[#6d7885] hover:text-[#edf1f5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {netResult.services.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#1a222c] text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        s.ok ? 'bg-[#7ce0cf]' : 'bg-[#f08b8b]'
                      }`}
                    />
                    <span className="text-[#edf1f5] truncate">{s.name}</span>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-[#6d7885] shrink-0">
                    {s.ok ? `${s.latencyMs} мс` : s.status > 0 ? `HTTP ${s.status}` : 'нет связи'}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#6d7885]">{netResult.soundcloudNote}</p>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6d7885] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Название трека, жанр, артист (на русском или английском)…"
              className="w-full h-10 pl-9 pr-9 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Очистить поиск"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6d7885] hover:text-[#edf1f5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[#07101b] self-start">
            {(
              [
                {value: 'all', label: 'Все'},
                {value: 'audius', label: 'Audius'},
                {value: 'deezer', label: 'Deezer (30 с)'},
                {value: 'ccmixter', label: 'ccMixter'},
                {value: 'openverse', label: 'Creative Commons'},
                {value: 'archive', label: 'Archive.org'},
                {value: 'itunes', label: 'iTunes (30 с)'},
                {value: 'radio', label: 'Радио'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setProvider(opt.value)}
                className={`h-8 px-3 rounded text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  provider === opt.value
                    ? 'bg-[#1d2530] text-[#7cd9fc]'
                    : 'text-[#a6b2be] hover:text-[#edf1f5]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick suggestions + covers/similar toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onQueryChange(s)}
                className="h-7 px-2.5 rounded-md bg-[#20262d] hover:bg-[#262d36] text-[12px] text-[#a6b2be] hover:text-[#edf1f5] transition-colors cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIncludeRelated((prev) => !prev)}
            aria-pressed={includeRelated}
            className={`h-7 px-2.5 rounded-md border text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              includeRelated
                ? 'bg-[#12283e] border-[#1c85e2]/50 text-[#7cd9fc]'
                : 'bg-[#1a222c] border-white/[0.08] text-[#6d7885] hover:text-[#edf1f5]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                includeRelated ? 'bg-[#7cd9fc]' : 'bg-[#6d7885]'
              }`}
            />
            <span>Каверы и похожие</span>
          </button>
        </div>
      </section>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#edf1f5]">
            {query.trim() ? `Результаты: «${query.trim()}»` : 'Популярное сейчас'}
          </h2>
          {loading && (
            <span className="flex items-center gap-1.5 text-[12px] text-[#a6b2be]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7cd9fc]" />
              Поиск…
            </span>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-[#2a1d21] border border-[#e3a1a8]/20 text-[13px] text-[#f08b8b]">
            {error}
          </div>
        )}

        {!loading && !error && listToRender.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-xl bg-[#20262d]/60 border border-white/[0.06]">
            <p className="text-[14px] font-medium text-[#edf1f5]">
              {query.trim() ? 'По этому запросу ничего не найдено' : 'Загружаем подборку…'}
            </p>
            <p className="text-[12px] text-[#a6b2be] mt-1">
              {query.trim()
                ? 'Попробуйте другое название, жанр или переключите источник на «Все».'
                : 'Введите название трека или жанр в поле выше.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {listToRender.map((track) => {
              const isCurrent = track.id === currentTrackId;
              const isRowPlaying = isCurrent && isPlaying;
              const isSaved = savedTrackIds.has(track.id);
              const isLiked = favoriteIds.has(track.id);
              const menuOpen = openMenuId === track.id;

              return (
                <div
                  key={track.id}
                  onDoubleClick={() =>
                    isCurrent ? onTogglePlayPause() : onPlayTrack(track, listToRender)
                  }
                  className={`group flex items-center gap-3 px-2.5 py-2 rounded-md transition-colors ${
                    isCurrent ? 'bg-[#1d2530]' : 'hover:bg-[#20262d]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      isCurrent ? onTogglePlayPause() : onPlayTrack(track, listToRender)
                    }
                    aria-label={isRowPlaying ? `Пауза ${track.title}` : `Играть ${track.title}`}
                    className="relative shrink-0 cursor-pointer rounded"
                  >
                    <CoverArt
                      src={track.coverUrl}
                      presetId={track.coverPreset}
                      alt={track.title}
                      className="w-10 h-10"
                      roundedClass="rounded"
                    />
                    <span
                      className={`absolute inset-0 rounded bg-[#041118]/60 flex items-center justify-center transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isRowPlaying ? (
                        <Pause className="w-4 h-4 text-[#7cd9fc] fill-[#7cd9fc]" />
                      ) : (
                        <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                      )}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        isCurrent ? onTogglePlayPause() : onPlayTrack(track, listToRender)
                      }
                      className={`block max-w-full truncate text-left text-[13px] font-medium cursor-pointer ${
                        isCurrent ? 'text-[#7cd9fc]' : 'text-[#edf1f5]'
                      }`}
                    >
                      {track.title}
                    </button>
                    <p className="text-[12px] text-[#a6b2be] truncate">
                      {track.artist}
                      <span className="hidden sm:inline text-[#6d7885]"> · {track.album}</span>
                      {track.license && (
                        <span className="text-[#6d7885]"> · {track.license}</span>
                      )}
                    </p>
                  </div>

                  <span className="hidden sm:block font-mono tabular-nums text-[12px] text-[#6d7885] shrink-0">
                    {formatTime(track.duration)}
                  </span>

                  <div className="relative flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleLike(track)}
                      title={isLiked ? 'Убрать из избранного' : 'В избранное'}
                      aria-label={isLiked ? 'Убрать из избранного' : 'В избранное'}
                      className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                        isLiked
                          ? 'text-[#e3a1a8]'
                          : 'text-[#6d7885] hover:text-[#edf1f5] hover:bg-[#1a222c]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSaveToLibrary(track)}
                      title={isSaved ? 'Уже в медиатеке' : 'Сохранить ссылку в медиатеку'}
                      aria-label={isSaved ? 'Уже в медиатеке' : 'Сохранить в медиатеку'}
                      className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[#7ce0cf]'
                          : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1a222c]'
                      }`}
                    >
                      {isSaved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenMenuId(menuOpen ? null : track.id)}
                      title="Добавить в плейлист"
                      aria-label="Добавить в плейлист"
                      className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1a222c] transition-colors cursor-pointer"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>

                    {menuOpen && (
                      <div
                        ref={menuRef}
                        className="absolute right-0 top-9 z-40 w-56 rounded-lg bg-[#131a24] border border-white/[0.1] shadow-2xl py-1.5 text-[13px]"
                      >
                        <p className="px-3 py-1.5 text-[12px] font-medium text-[#a6b2be] border-b border-white/[0.06] mb-1">
                          В плейлист
                        </p>
                        <div className="max-h-48 overflow-y-auto">
                          {playlists.map((pl) => {
                            const included = pl.trackIds.includes(track.id);
                            return (
                              <button
                                key={pl.id}
                                type="button"
                                onClick={() => onToggleTrackInPlaylist(pl.id, track)}
                                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                              >
                                <span className="truncate">{pl.name}</span>
                                {included && (
                                  <Check className="w-3.5 h-3.5 text-[#7cd9fc] shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <div className="border-t border-white/[0.06] mt-1 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onCreatePlaylistWithTrack(track);
                            }}
                            className="w-full px-3 py-2 flex items-center gap-2 text-[#7cd9fc] hover:bg-[#1d2530] text-left text-[12px] font-medium cursor-pointer"
                          >
                            <ListPlus className="w-4 h-4" />
                            <span>Новый плейлист</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
