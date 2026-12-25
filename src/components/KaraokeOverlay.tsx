import {
  Heart,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import {findActiveLyricIndex, parseLrc} from '../lib/lyricsApi';
import type {TrackItem} from '../types';
import {CoverArt} from './CoverArt';

interface KaraokeOverlayProps {
  open: boolean;
  track: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  lyricsLoading: boolean;
  lyricsNotFound: boolean;
  defaultAutoScroll: boolean;
  aiDisabled?: boolean;
  onClose: () => void;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleFavorite: (trackId: string) => void;
  onFetchLyrics: (track: TrackItem, force?: boolean) => void;
  onGenerateAiLyrics?: (track: TrackItem) => void;
  onSaveLyricsOffset: (trackId: string, offsetSec: number) => void;
  onOpenLyricsSync: () => void;
}

export function KaraokeOverlay({
  open,
  track,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  lyricsLoading,
  lyricsNotFound,
  defaultAutoScroll,
  aiDisabled = false,
  onClose,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onFetchLyrics,
  onGenerateAiLyrics,
  onSaveLyricsOffset,
  onOpenLyricsSync,
}: KaraokeOverlayProps) {
  const [autoScrollPlain, setAutoScrollPlain] = useState(defaultAutoScroll);
  const [smoothTime, setSmoothTime] = useState(currentTime);
  const userScrollingRef = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLButtonElement>(null);

  const offsetSec = track?.lyricsOffsetSec ?? 0;

  useEffect(() => {
    setAutoScrollPlain(defaultAutoScroll);
  }, [defaultAutoScroll]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  // Trigger lyrics fetch automatically when opening Karaoke on a track without cached lyrics
  useEffect(() => {
    if (!open || !track) return;
    if (!track.lyrics && !track.syncedLyrics && !lyricsLoading && !lyricsNotFound) {
      onFetchLyrics(track, false);
    }
  }, [lyricsLoading, lyricsNotFound, onFetchLyrics, open, track]);

  // 60fps interpolated playback clock for silky-smooth karaoke fill sweep
  useEffect(() => {
    setSmoothTime(currentTime);
    if (!open || !isPlaying) return;

    const anchorTime = currentTime;
    const anchorPerf = performance.now();
    let rafId = 0;

    const tick = () => {
      const elapsed = ((performance.now() - anchorPerf) / 1000) * playbackRate;
      setSmoothTime(anchorTime + elapsed);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentTime, isPlaying, open, playbackRate]);

  const syncedLines = useMemo(() => {
    if (!track?.syncedLyrics) return [];
    return parseLrc(track.syncedLyrics);
  }, [track?.syncedLyrics]);

  const adjustedTime = Math.max(0, smoothTime + offsetSec);

  const activeIndex = useMemo(() => {
    if (syncedLines.length === 0) return -1;
    return findActiveLyricIndex(syncedLines, adjustedTime);
  }, [adjustedTime, syncedLines]);

  const activeProgress = useMemo(() => {
    if (activeIndex < 0 || syncedLines.length === 0) return 0;
    const cur = syncedLines[activeIndex];
    const next = syncedLines[activeIndex + 1];
    const lineDuration = next
      ? Math.max(0.6, Math.min(12, next.time - cur.time))
      : Math.max(2, (duration || cur.time + 4) - cur.time);
    return Math.max(0, Math.min(1, (adjustedTime - cur.time) / lineDuration));
  }, [activeIndex, adjustedTime, duration, syncedLines]);

  // Smooth auto-center active line for synced LRC karaoke
  useEffect(() => {
    if (!open || syncedLines.length === 0 || userScrollingRef.current) return;
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({block: 'center', behavior: 'smooth'});
    }
  }, [activeIndex, open, syncedLines.length]);

  // Smooth proportional auto-scroll for plain unsynced lyrics
  useEffect(() => {
    if (!open || syncedLines.length > 0 || !autoScrollPlain || !isPlaying) return;
    if (userScrollingRef.current) return;
    const el = scrollContainerRef.current;
    if (!el || !track?.lyrics) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    if (maxScroll <= 0) return;
    const safeDur = duration > 0 ? duration : track.duration || 180;
    const ratio = Math.max(0, Math.min(1, currentTime / safeDur));
    el.scrollTo({top: maxScroll * ratio, behavior: 'smooth'});
  }, [autoScrollPlain, currentTime, duration, isPlaying, open, syncedLines.length, track]);

  const handleManualScroll = () => {
    userScrollingRef.current = true;
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      userScrollingRef.current = false;
    }, 2800);
  };

  if (!open || !track) return null;

  const safeDuration = duration > 0 ? duration : track.duration || 0;
  const progressPercent = safeDuration > 0 ? Math.min(100, (smoothTime / safeDuration) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Режим караоке"
      className="fixed inset-0 z-50 flex flex-col bg-[#041118] text-[#edf1f5] overflow-hidden select-none"
    >
      {/* Subtle blurred cover ambient backdrop */}
      {track.coverUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110"
          style={{backgroundImage: `url(${track.coverUrl})`}}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(28, 133, 226, 0.14) 0%, rgba(4, 17, 24, 0.9) 62%, rgba(4, 17, 24, 0.97) 100%)',
        }}
      />

      {/* Top header */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-7 py-3.5 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <CoverArt
            src={track.coverUrl}
            presetId={track.coverPreset}
            alt={track.title}
            className="w-10 h-10 shrink-0"
            roundedClass="rounded-md"
          />
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold truncate">{track.title}</h2>
            <p className="text-[12px] text-[#a6b2be] truncate">{track.artist}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {syncedLines.length > 0 ? (
            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md bg-[#131a24]/80 border border-white/[0.06] text-[11px] font-mono tabular-nums text-[#a6b2be]">
              <button
                type="button"
                onClick={() => onSaveLyricsOffset(track.id, Number((offsetSec - 0.2).toFixed(1)))}
                title="Раньше на 0.2 с"
                className="w-5 h-5 flex items-center justify-center rounded hover:bg-[#1d2530] hover:text-[#edf1f5] cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onSaveLyricsOffset(track.id, 0)}
                title="Сбросить смещение"
                className="min-w-[42px] text-center hover:text-[#edf1f5] cursor-pointer"
              >
                {offsetSec > 0 ? `+${offsetSec}` : offsetSec} с
              </button>
              <button
                type="button"
                onClick={() => onSaveLyricsOffset(track.id, Number((offsetSec + 0.2).toFixed(1)))}
                title="Позже на 0.2 с"
                className="w-5 h-5 flex items-center justify-center rounded hover:bg-[#1d2530] hover:text-[#edf1f5] cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            track.lyrics && (
              <button
                type="button"
                onClick={() => setAutoScrollPlain((v) => !v)}
                className={`h-8 px-2.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  autoScrollPlain
                    ? 'bg-[#12283e] text-[#7cd9fc]'
                    : 'bg-[#131a24] text-[#a6b2be] hover:text-[#edf1f5]'
                }`}
              >
                Автопрокрутка
              </button>
            )
          )}

          {(syncedLines.length > 0 || track.lyrics) && (
            <button
              type="button"
              onClick={onOpenLyricsSync}
              title="Синхронизировать строки с песней"
              aria-label="Синхронизировать"
              className="h-9 px-2.5 hidden sm:inline-flex items-center gap-1.5 rounded-md bg-[#131a24]/80 hover:bg-[#1d2530] text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Синхрон</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onFetchLyrics(track, true)}
            disabled={lyricsLoading}
            title="Обновить текст из LRCLIB"
            aria-label="Обновить текст"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1d2530] disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${lyricsLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Закрыть караоке (Esc)"
            aria-label="Закрыть караоке"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main scrolling karaoke stage */}
      <div
        ref={scrollContainerRef}
        onWheel={handleManualScroll}
        onTouchMove={handleManualScroll}
        className="relative z-10 flex-1 overflow-y-auto px-5 sm:px-10 py-16 sm:py-24"
      >
        <div className="max-w-3xl mx-auto">
          {lyricsLoading ? (
            <div className="py-24 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#7cd9fc]" />
              <p className="text-[14px] text-[#a6b2be]">
                {aiDisabled ? 'Ищем текст…' : 'Ищем текст (если нет — напишет ИИ)…'}
              </p>
            </div>
          ) : syncedLines.length > 0 ? (
            <div className="space-y-5 sm:space-y-6 py-[22vh] text-center">
              {syncedLines.map((line, i) => {
                const isActive = i === activeIndex;
                const isPast = activeIndex >= 0 && i < activeIndex;
                const pct = isActive ? Math.round(activeProgress * 100) : isPast ? 100 : 0;

                return (
                  <button
                    key={`${i}-${line.time}`}
                    ref={isActive ? activeLineRef : undefined}
                    type="button"
                    onClick={() => onSeek(line.time)}
                    className={`block w-full text-center px-3 py-1 rounded-lg transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'text-[26px] sm:text-[36px] md:text-[42px] font-bold leading-tight scale-[1.03]'
                        : isPast
                          ? 'text-[18px] sm:text-[24px] font-medium text-[#a6b2be]/35 hover:text-[#a6b2be]/80 leading-snug'
                          : 'text-[18px] sm:text-[24px] font-medium text-[#edf1f5]/50 hover:text-[#edf1f5]/90 leading-snug'
                    }`}
                  >
                    {isActive ? (
                      <span
                        className="inline bg-clip-text text-transparent"
                        style={{
                          backgroundImage: `linear-gradient(to right, var(--imbiri-sky) 0%, var(--imbiri-sky) ${pct}%, rgba(237, 241, 245, 0.36) ${Math.min(
                            100,
                            pct + 6,
                          )}%, rgba(237, 241, 245, 0.36) 100%)`,
                          filter: 'drop-shadow(0 0 18px color-mix(in srgb, var(--imbiri-sky) 30%, transparent))',
                        }}
                      >
                        {line.text || '♪'}
                      </span>
                    ) : (
                      line.text || '♪'
                    )}
                  </button>
                );
              })}
              {track.lyricsSource === 'ai' && (
                <p className="pt-4 text-[12px] text-[#6d7885]">Текст создан ИИ</p>
              )}
            </div>
          ) : track.lyrics ? (
            <div className="max-w-2xl mx-auto py-8 text-center space-y-4">
              <pre className="whitespace-pre-wrap font-sans text-[20px] sm:text-[26px] leading-[1.75] text-[#edf1f5]/90">
                {track.lyrics}
              </pre>
              {track.lyricsSource === 'ai' && (
                <p className="text-[12px] text-[#6d7885]">Текст создан ИИ</p>
              )}
            </div>
          ) : (
            <div className="py-24 max-w-md mx-auto text-center space-y-4">
              <p className="text-[18px] font-semibold text-[#edf1f5]">
                {lyricsNotFound ? 'Текст для этого трека не найден' : 'Загрузите текст песни'}
              </p>
              <p className="text-[13px] text-[#a6b2be]">
                {aiDisabled
                  ? 'Ищем текст в открытой базе LRCLIB.'
                  : 'Сначала ищем в базе LRCLIB — если текста нет, ИИ автоматически напишет оригинальные строки под настроение трека.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onFetchLyrics(track, true)}
                  className="h-9 px-4 inline-flex items-center gap-2 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-[13px] font-medium text-white cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Найти текст</span>
                </button>
                {onGenerateAiLyrics && (
                  <button
                    type="button"
                    onClick={() => onGenerateAiLyrics(track)}
                    className="h-9 px-4 inline-flex items-center gap-2 rounded-md bg-[#12283e] hover:bg-[#193855] border border-[#1c85e2]/35 text-[13px] font-medium text-[#7cd9fc] cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Написать ИИ</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom transport dock */}
      <footer className="relative z-10 shrink-0 px-4 sm:px-8 py-3.5 bg-[#07101b] border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-10 text-right">
              {formatTime(smoothTime)}
            </span>
            <div className="relative flex-1 flex items-center">
              <div className="absolute inset-x-0 h-1 rounded-full bg-[#2e333a] overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#7cd9fc]"
                  style={{width: `${progressPercent}%`}}
                />
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(1, safeDuration)}
                step={0.1}
                value={Math.min(smoothTime, Math.max(1, safeDuration))}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Перемотка"
                className="imbiri-range relative z-10 w-full h-4"
              />
            </div>
            <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-10">
              {formatTime(safeDuration)}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              aria-label="Избранное"
              className={`w-9 h-9 flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                track.favorite
                  ? 'text-[#e3a1a8] bg-[#2a1d21]'
                  : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
              }`}
            >
              <Heart className={`w-4 h-4 ${track.favorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Предыдущий"
              className="w-9 h-9 flex items-center justify-center rounded-full text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
              className="w-11 h-11 flex items-center justify-center rounded-full bg-[#1c85e2] hover:bg-[#2b94f0] text-white cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Следующий"
              className="w-9 h-9 flex items-center justify-center rounded-full text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <span className="w-9" aria-hidden="true" />
          </div>
        </div>
      </footer>
    </div>
  );
}
