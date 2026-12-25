import {
  Check,
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  ThumbsDown,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import type {
  PlaylistItem,
  TrackItem,
  WaveCharacter,
  WaveFilters,
  WaveGenre,
  WaveMood,
} from '../types';
import {CoverArt} from './CoverArt';

interface WaveViewProps {
  waveActive: boolean;
  waveLoading: boolean;
  waveError: string | null;
  currentTrack: TrackItem | null;
  isPlaying: boolean;
  analyser: AnalyserNode | null;
  filters: WaveFilters;
  history: TrackItem[];
  savedTrackIds: Set<string>;
  favoriteIds: Set<string>;
  favoritesCount: number;
  playlists: PlaylistItem[];
  onStartOrToggleWave: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDislike: () => void;
  onToggleLike: (track: TrackItem) => void;
  onChangeFilters: (next: WaveFilters) => void;
  onPlayHistoryTrack: (track: TrackItem) => void;
  onToggleTrackInPlaylist: (playlistId: string, track: TrackItem) => void;
  onCreatePlaylistWithTrack: (track: TrackItem) => void;
  onRefreshWave: () => void;
}

const CHARACTER_OPTIONS: {value: WaveCharacter; label: string}[] = [
  {value: 'any', label: 'Любое'},
  {value: 'familiar', label: 'Знакомое'},
  {value: 'discovery', label: 'Открытия'},
  {value: 'calm', label: 'Спокойное'},
  {value: 'energetic', label: 'Бодрое'},
];

const MOOD_OPTIONS: {value: WaveMood; label: string}[] = [
  {value: 'any', label: 'Любое'},
  {value: 'chill', label: 'Спокойное'},
  {value: 'happy', label: 'Весёлое'},
  {value: 'sad', label: 'Грустное'},
  {value: 'energetic', label: 'Энергичное'},
];

const GENRE_OPTIONS: {value: WaveGenre; label: string}[] = [
  {value: 'any', label: 'Любой'},
  {value: 'Electronic', label: 'Electronic'},
  {value: 'Lo-Fi', label: 'Lo-Fi'},
  {value: 'Hip-Hop/Rap', label: 'Hip-Hop'},
  {value: 'Rock', label: 'Rock'},
  {value: 'Pop', label: 'Pop'},
  {value: 'Ambient', label: 'Ambient'},
  {value: 'R&B/Soul', label: 'R&B'},
  {value: 'Jazz', label: 'Jazz'},
];

export function WaveView({
  waveActive,
  waveLoading,
  waveError,
  currentTrack,
  isPlaying,
  analyser,
  filters,
  history,
  favoriteIds,
  favoritesCount,
  playlists,
  onStartOrToggleWave,
  onPrev,
  onNext,
  onDislike,
  onToggleLike,
  onChangeFilters,
  onPlayHistoryTrack,
  onToggleTrackInPlaylist,
  onCreatePlaylistWithTrack,
  onRefreshWave,
}: WaveViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playlistMenuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPlaylistMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [playlistMenuOpen]);

  // Ambient reactive acoustic wave canvas matching Imbiri's cool blue palette
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    const freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      let energy = 0;
      if (analyser && freqData && waveActive && isPlaying && !prefersReduced) {
        analyser.getByteFrequencyData(freqData);
        const sampleCount = Math.min(20, freqData.length);
        let sum = 0;
        for (let i = 0; i < sampleCount; i++) sum += freqData[i];
        energy = sum / (sampleCount * 255);
      } else if (waveActive && isPlaying && !prefersReduced) {
        energy = 0.22 + 0.08 * Math.sin(phase * 1.8);
      }

      // 3 soft concentric wave rings around the center cover
      const baseRadii = [108, 134, 162];
      baseRadii.forEach((baseR, ringIdx) => {
        const alpha = (waveActive && isPlaying ? 0.36 : 0.14) - ringIdx * 0.07;
        const grad = ctx.createRadialGradient(cx, cy, baseR * 0.65, cx, cy, baseR + 28);
        grad.addColorStop(0, `rgba(28, 133, 226, 0)`);
        grad.addColorStop(0.7, `rgba(28, 133, 226, ${Math.max(0.04, alpha)})`);
        grad.addColorStop(1, `rgba(124, 217, 252, ${Math.max(0.02, alpha * 0.5)})`);

        ctx.beginPath();
        const points = 96;
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const ripple =
            Math.sin(angle * (3 + ringIdx) + phase * (1.2 + ringIdx * 0.35)) *
              (3 + energy * (16 + ringIdx * 8)) +
            Math.cos(angle * 2 - phase * 0.9) * (2 + energy * 10);
          const r = baseR + energy * (12 + ringIdx * 6) + (prefersReduced ? 0 : ripple);
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle =
          ringIdx === 0
            ? `rgba(124, 217, 252, ${waveActive && isPlaying ? 0.45 : 0.18})`
            : `rgba(28, 133, 226, ${waveActive && isPlaying ? 0.3 : 0.12})`;
        ctx.lineWidth = ringIdx === 0 ? 1.8 : 1.2;
        ctx.stroke();
      });

      if (!prefersReduced) {
        phase += waveActive && isPlaying ? 0.032 + energy * 0.035 : 0.008;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, waveActive]);

  const activeTrack = waveActive ? currentTrack : null;
  const isLiked = activeTrack ? favoriteIds.has(activeTrack.id) : false;

  const chipBtn = (selected: boolean) =>
    `h-8 px-3 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      selected
        ? 'bg-[#1c85e2] text-white'
        : 'bg-[#1a222c] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#262d36]'
    }`;

  return (
    <div className="space-y-7">
      {/* Main Wave stage */}
      <section className="relative overflow-hidden rounded-xl bg-[#0b1721] border border-white/[0.06] px-4 sm:px-8 py-8 sm:py-10 flex flex-col items-center text-center">
        {/* Soft background radial glow matching the screenshot accent */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(28, 133, 226, 0.16) 0%, rgba(18, 40, 62, 0.08) 38%, transparent 72%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center w-full max-w-lg">
          <div className="flex items-center gap-2 mb-4">
            <h1 className="text-[22px] sm:text-[26px] font-bold text-[#edf1f5] tracking-tight">
              Моя волна
            </h1>
            <button
              type="button"
              onClick={onRefreshWave}
              disabled={waveLoading}
              title="Обновить поток"
              aria-label="Обновить поток"
              className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1d2530] disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${waveLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Wave rings + cover art */}
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center mb-5">
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            />
            <div className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 shadow-2xl rounded-xl">
              <CoverArt
                src={activeTrack?.coverUrl ?? null}
                presetId={activeTrack?.coverPreset ?? 'deep-cobalt'}
                alt={activeTrack?.title ?? 'Моя волна'}
                className="w-full h-full"
                roundedClass="rounded-xl"
                iconClassName="w-12 h-12"
              />
            </div>
          </div>

          {/* Active track info */}
          <div className="min-h-[56px] w-full px-2">
            {waveLoading && !activeTrack ? (
              <div className="flex items-center justify-center gap-2 text-[13px] text-[#a6b2be] py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#7cd9fc]" />
                <span>Подбираем поток…</span>
              </div>
            ) : activeTrack ? (
              <>
                <p className="text-[18px] sm:text-[20px] font-semibold text-[#edf1f5] truncate">
                  {activeTrack.title}
                </p>
                <p className="text-[13px] text-[#a6b2be] truncate mt-0.5">
                  {activeTrack.artist}
                  {activeTrack.genre ? ` · ${activeTrack.genre}` : ''}
                  {activeTrack.source === 'local'
                    ? ' · Из избранного (офлайн)'
                    : activeTrack.license
                      ? ` · ${activeTrack.license}`
                      : ''}
                </p>
              </>
            ) : (
              <>
                <p className="text-[16px] font-semibold text-[#edf1f5]">
                  Бесконечный поток под ваше настроение
                </p>
                <p className="text-[13px] text-[#a6b2be] mt-1">
                  Нажмите пуск — треки подбираются и воспроизводятся без скачивания.
                </p>
              </>
            )}
          </div>

          {waveError && (
            <p className="text-[12px] text-[#f08b8b] mt-2">{waveError}</p>
          )}

          {/* Controls row */}
          <div className="flex items-center justify-center gap-2.5 sm:gap-3 mt-5">
            <button
              type="button"
              onClick={onDislike}
              disabled={!activeTrack || waveLoading}
              title="Не нравится — пропустить и больше не предлагать"
              aria-label="Не нравится"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-[#1a222c] hover:bg-[#3a1f24] text-[#a6b2be] hover:text-[#e3a1a8] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!activeTrack}
              title="Предыдущий"
              aria-label="Предыдущий"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-[#1a222c] hover:bg-[#262d36] text-[#edf1f5] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onStartOrToggleWave}
              disabled={waveLoading && !activeTrack}
              className="h-12 sm:h-13 px-6 flex items-center justify-center gap-2 rounded-full bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-60 text-white text-[14px] font-semibold transition-colors cursor-pointer shadow-lg shadow-[#1c85e2]/20"
            >
              {waveLoading && !activeTrack ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : waveActive && isPlaying ? (
                <>
                  <Pause className="w-5 h-5 fill-current" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                  <span>{waveActive ? 'Продолжить' : 'Слушать волну'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={waveLoading && !activeTrack}
              title="Следующий трек"
              aria-label="Следующий трек"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-[#1a222c] hover:bg-[#262d36] text-[#edf1f5] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => activeTrack && onToggleLike(activeTrack)}
              disabled={!activeTrack}
              title={isLiked ? 'Убрать из избранного' : 'Нравится — сохранить в избранное'}
              aria-label={isLiked ? 'Убрать из избранного' : 'Нравится'}
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-35 ${
                isLiked
                  ? 'bg-[#2a1d21] text-[#e3a1a8]'
                  : 'bg-[#1a222c] hover:bg-[#262d36] text-[#a6b2be] hover:text-[#e3a1a8]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            </button>

            {activeTrack && (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setPlaylistMenuOpen((v) => !v)}
                  title="Добавить в плейлист"
                  aria-label="Добавить в плейлист"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-[#1a222c] hover:bg-[#262d36] text-[#a6b2be] hover:text-[#7cd9fc] transition-colors cursor-pointer"
                >
                  <ListPlus className="w-4 h-4" />
                </button>

                {playlistMenuOpen && (
                  <div className="absolute right-0 bottom-12 z-40 w-56 rounded-lg bg-[#131a24] border border-white/[0.1] shadow-2xl py-1.5 text-left text-[13px]">
                    <p className="px-3 py-1.5 text-[12px] font-medium text-[#a6b2be] border-b border-white/[0.06] mb-1">
                      Добавить в плейлист
                    </p>
                    <div className="max-h-48 overflow-y-auto">
                      {playlists.map((pl) => {
                        const included = pl.trackIds.includes(activeTrack.id);
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            onClick={() => onToggleTrackInPlaylist(pl.id, activeTrack)}
                            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
                          >
                            <span className="truncate">{pl.name}</span>
                            {included && <Check className="w-3.5 h-3.5 text-[#7cd9fc] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="border-t border-white/[0.06] mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPlaylistMenuOpen(false);
                          onCreatePlaylistWithTrack(activeTrack);
                        }}
                        className="w-full px-3 py-2 flex items-center gap-2 text-[#7cd9fc] hover:bg-[#1d2530] text-[12px] font-medium cursor-pointer"
                      >
                        <ListPlus className="w-4 h-4" />
                        <span>Новый плейлист</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Only Russian tracks quick toggle right next to wave controls */}
          <div className="mt-4 flex items-center justify-center">
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(filters.onlyRussian)}
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  onlyRussian: !filters.onlyRussian,
                })
              }
              className={`h-8 px-3 inline-flex items-center gap-2.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer ${
                filters.onlyRussian
                  ? 'bg-[#12283e] border-[#1c85e2]/55 text-[#edf1f5]'
                  : 'bg-[#1a222c] border-white/[0.06] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#262d36]'
              }`}
            >
              <span>Только русские треки</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  filters.onlyRussian ? 'bg-[#1c85e2]' : 'bg-[#2e333a]'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                    filters.onlyRussian ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Wave Tuning Controls */}
      <section className="rounded-xl bg-[#20262d]/70 border border-white/[0.05] p-5 space-y-4">
        <h2 className="text-[15px] font-semibold text-[#edf1f5]">Настройка волны</h2>

        <div className="space-y-3.5">
          <div>
            <p className="text-[12px] text-[#6d7885] mb-1.5">Характер</p>
            <div className="flex flex-wrap gap-1.5">
              {CHARACTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeFilters({...filters, character: opt.value})}
                  className={chipBtn(filters.character === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[12px] text-[#6d7885] mb-1.5">Настроение</p>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeFilters({...filters, mood: opt.value})}
                  className={chipBtn(filters.mood === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[12px] text-[#6d7885] mb-1.5">Жанр</p>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeFilters({...filters, genre: opt.value})}
                  className={chipBtn(filters.genre === opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#edf1f5]">Подмешивать избранное</p>
              <p className="text-[12px] text-[#6d7885]">
                {favoritesCount > 0
                  ? `В избранном ${favoritesCount} трек. — будут звучать вперемешку с волной.`
                  : 'Отметьте треки сердцем, чтобы слышать их в волне.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={filters.includeFavorites !== false}
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  includeFavorites: filters.includeFavorites === false ? true : false,
                })
              }
              className={`h-8 px-3 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filters.includeFavorites !== false
                  ? 'bg-[#1c85e2] text-white'
                  : 'bg-[#1a222c] text-[#a6b2be] hover:text-[#edf1f5]'
              }`}
            >
              {filters.includeFavorites !== false ? 'Включено' : 'Выключено'}
            </button>
          </div>
        </div>
      </section>

      {/* Recently played in Wave */}
      {history.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-semibold text-[#edf1f5]">Недавно в волне</h2>
          <div className="divide-y divide-white/[0.04]">
            {history.slice(0, 12).map((item) => {
              const isCurrent = item.id === currentTrack?.id;
              return (
                <div
                  key={item.id}
                  className={`group flex items-center gap-3 px-2.5 py-2 rounded-md transition-colors ${
                    isCurrent ? 'bg-[#1d2530]' : 'hover:bg-[#20262d]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onPlayHistoryTrack(item)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <CoverArt
                      src={item.coverUrl}
                      presetId={item.coverPreset}
                      alt={item.title}
                      className="w-9 h-9"
                      roundedClass="rounded"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[13px] font-medium truncate ${
                          isCurrent ? 'text-[#7cd9fc]' : 'text-[#edf1f5]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[12px] text-[#a6b2be] truncate">
                        {item.artist}
                        {item.genre ? ` · ${item.genre}` : ''}
                      </p>
                    </div>
                  </button>

                  <span className="hidden sm:block font-mono tabular-nums text-[12px] text-[#6d7885]">
                    {formatTime(item.duration)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleLike(item)}
                    aria-label="Нравится"
                    className={`w-8 h-8 flex items-center justify-center rounded-md cursor-pointer ${
                      favoriteIds.has(item.id)
                        ? 'text-[#e3a1a8]'
                        : 'text-[#6d7885] hover:text-[#edf1f5]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${favoriteIds.has(item.id) ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
