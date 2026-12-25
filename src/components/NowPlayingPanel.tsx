import {
  Check,
  Heart,
  ImagePlus,
  ListPlus,
  Loader2,
  Maximize2,
  Minus,
  PencilLine,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import {findActiveLyricIndex, parseLrc} from '../lib/lyricsApi';
import type {PlaylistItem, TrackItem} from '../types';
import {CoverArt} from './CoverArt';

interface NowPlayingPanelProps {
  track: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  analyser: AnalyserNode | null;
  upcomingTracks: TrackItem[];
  playlists: PlaylistItem[];
  lyricsLoading: boolean;
  lyricsNotFound: boolean;
  defaultAutoScroll: boolean;
  aiDisabled?: boolean;
  onSeek: (time: number) => void;
  onFetchLyrics: (track: TrackItem, force?: boolean) => void;
  onGenerateAiLyrics?: (track: TrackItem) => void;
  onSaveLyrics: (trackId: string, lyrics: string, syncedLyrics: string) => void;
  onSaveLyricsOffset: (trackId: string, offsetSec: number) => void;
  onOpenLyricsSync: () => void;
  onOpenKaraoke: () => void;
  onPlayTrack: (trackId: string) => void;
  onEditCover: (track: TrackItem) => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onClose: () => void;
}

export function NowPlayingPanel({
  track,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  analyser,
  upcomingTracks,
  playlists,
  lyricsLoading,
  lyricsNotFound,
  defaultAutoScroll,
  aiDisabled = false,
  onSeek,
  onFetchLyrics,
  onGenerateAiLyrics,
  onSaveLyrics,
  onSaveLyricsOffset,
  onOpenLyricsSync,
  onOpenKaraoke,
  onPlayTrack,
  onEditCover,
  onToggleFavorite,
  onToggleTrackInPlaylist,
  onClose,
}: NowPlayingPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lyricsScrollRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLButtonElement>(null);
  const userScrollingRef = useRef(false);
  const scrollTimerRef = useRef<number | null>(null);
  const [tab, setTab] = useState<'info' | 'lyrics'>('info');
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [autoScrollPlain, setAutoScrollPlain] = useState(defaultAutoScroll);
  const [smoothTime, setSmoothTime] = useState(currentTime);

  const offsetSec = track?.lyricsOffsetSec ?? 0;

  useEffect(() => {
    setAutoScrollPlain(defaultAutoScroll);
  }, [defaultAutoScroll]);

  // Reset edit mode when track switches
  useEffect(() => {
    setEditing(false);
  }, [track?.id]);

  // Trigger lyrics fetch when switching to lyrics tab for a track without cached lyrics
  useEffect(() => {
    if (tab !== 'lyrics' || !track) return;
    if (!track.lyrics && !track.syncedLyrics && !lyricsLoading && !lyricsNotFound) {
      onFetchLyrics(track, false);
    }
  }, [lyricsLoading, lyricsNotFound, onFetchLyrics, tab, track]);

  // Smooth 60fps interpolated time for karaoke sweep highlight
  useEffect(() => {
    setSmoothTime(currentTime);
    if (tab !== 'lyrics' || editing || !isPlaying) return;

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
  }, [currentTime, editing, isPlaying, playbackRate, tab]);

  const syncedLines = useMemo(() => {
    if (!track?.syncedLyrics) return [];
    return parseLrc(track.syncedLyrics);
  }, [track?.syncedLyrics]);

  const adjustedTime = Math.max(0, smoothTime + offsetSec);

  const activeLineIdx = useMemo(() => {
    if (syncedLines.length === 0) return -1;
    return findActiveLyricIndex(syncedLines, adjustedTime);
  }, [adjustedTime, syncedLines]);

  const activeProgress = useMemo(() => {
    if (activeLineIdx < 0 || syncedLines.length === 0) return 0;
    const cur = syncedLines[activeLineIdx];
    const next = syncedLines[activeLineIdx + 1];
    const lineDuration = next
      ? Math.max(0.6, Math.min(12, next.time - cur.time))
      : Math.max(2, (duration || cur.time + 4) - cur.time);
    return Math.max(0, Math.min(1, (adjustedTime - cur.time) / lineDuration));
  }, [activeLineIdx, adjustedTime, duration, syncedLines]);

  // Auto-center active line during synced karaoke playback
  useEffect(() => {
    if (tab !== 'lyrics' || editing || userScrollingRef.current || syncedLines.length === 0) return;
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({block: 'center', behavior: 'smooth'});
    }
  }, [activeLineIdx, editing, syncedLines.length, tab]);

  // Smooth proportional auto-scroll for unsynced plain lyrics
  useEffect(() => {
    if (tab !== 'lyrics' || editing || syncedLines.length > 0 || !autoScrollPlain || !isPlaying) return;
    if (userScrollingRef.current || !lyricsScrollRef.current || !track?.lyrics) return;
    const el = lyricsScrollRef.current;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    if (maxScroll <= 0) return;
    const safeDur = duration > 0 ? duration : track.duration || 180;
    const ratio = Math.max(0, Math.min(1, currentTime / safeDur));
    el.scrollTo({top: maxScroll * ratio, behavior: 'smooth'});
  }, [autoScrollPlain, currentTime, duration, editing, isPlaying, syncedLines.length, tab, track]);

  const handleManualScroll = () => {
    userScrollingRef.current = true;
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      userScrollingRef.current = false;
    }, 2600);
  };

  useEffect(() => {
    if (tab !== 'info') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const barCount = 24;
    const dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const gap = 3;
      const barW = (w - gap * (barCount - 1)) / barCount;

      if (analyser && dataArray && isPlaying && !prefersReduced) {
        analyser.getByteFrequencyData(dataArray);
      }

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.08;
        if (analyser && dataArray && isPlaying && !prefersReduced) {
          const binIndex = Math.floor((i / barCount) * (dataArray.length * 0.65));
          ratio = Math.max(0.08, dataArray[binIndex] / 255);
        } else if (isPlaying) {
          ratio = 0.16 + 0.12 * Math.sin(i * 0.6);
        }
        const barH = Math.max(3, ratio * (h - 2));
        const x = i * (barW + gap);
        const y = h - barH;
        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, '#7cd9fc');
        grad.addColorStop(1, '#1c85e2');
        ctx.fillStyle = isPlaying ? grad : 'rgba(109, 120, 133, 0.35)';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();
      }

      if (isPlaying && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, tab, track?.id]);

  const startEditing = () => {
    setDraftText(track?.syncedLyrics || track?.lyrics || '');
    setEditing(true);
  };

  const commitDraft = () => {
    if (!track) return;
    const trimmed = draftText.trim();
    const isLrc = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/.test(trimmed);
    if (isLrc) {
      const plain = trimmed
        .split(/\r?\n/)
        .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, '').trim())
        .filter(Boolean)
        .join('\n');
      onSaveLyrics(track.id, plain, trimmed);
    } else {
      onSaveLyrics(track.id, trimmed, '');
    }
    setEditing(false);
  };

  const hasLyrics = Boolean(track?.syncedLyrics || track?.lyrics);

  return (
    <aside className="imbiri-nowplaying flex flex-col h-full w-full sm:w-80 bg-[#07101b] border-l border-white/[0.06] shrink-0 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#131a24]">
          <button
            type="button"
            onClick={() => setTab('info')}
            className={`h-7 px-2.5 rounded text-[12px] font-medium transition-colors cursor-pointer ${
              tab === 'info'
                ? 'bg-[#1d2530] text-[#edf1f5]'
                : 'text-[#a6b2be] hover:text-[#edf1f5]'
            }`}
          >
            Обзор
          </button>
          <button
            type="button"
            onClick={() => setTab('lyrics')}
            className={`h-7 px-2.5 rounded text-[12px] font-medium transition-colors cursor-pointer ${
              tab === 'lyrics'
                ? 'bg-[#1d2530] text-[#7cd9fc]'
                : 'text-[#a6b2be] hover:text-[#edf1f5]'
            }`}
          >
            Текст
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Скрыть панель"
          className="w-7 h-7 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={lyricsScrollRef}
        onWheel={tab === 'lyrics' ? handleManualScroll : undefined}
        onTouchMove={tab === 'lyrics' ? handleManualScroll : undefined}
        className="flex-1 overflow-y-auto p-4 space-y-5"
      >
        {!track ? (
          <div className="py-12 text-center">
            <p className="text-[13px] text-[#a6b2be]">Трек не выбран</p>
            <p className="text-[12px] text-[#6d7885] mt-1">
              Загрузите музыку и запустите любой трек.
            </p>
          </div>
        ) : tab === 'lyrics' ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.06]">
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold text-[#edf1f5] truncate">
                  {track.title}
                </h3>
                <p className="text-[12px] text-[#a6b2be] truncate">{track.artist}</p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenKaraoke}
                  title="Открыть караоке на весь экран"
                  aria-label="Открыть караоке"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-[#7cd9fc] hover:bg-[#12283e] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onFetchLyrics(track, true)}
                  disabled={lyricsLoading}
                  title="Обновить текст из интернета"
                  aria-label="Обновить текст"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1d2530] disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lyricsLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => (editing ? setEditing(false) : startEditing())}
                  title="Вставить или изменить текст вручную"
                  aria-label="Изменить текст"
                  className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                    editing
                      ? 'bg-[#12283e] text-[#7cd9fc]'
                      : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
                  }`}
                >
                  <PencilLine className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {!editing && (syncedLines.length > 0 || track.lyrics) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {syncedLines.length > 0 ? (
                  <div className="flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#131a24] border border-white/[0.06] font-mono tabular-nums text-[#a6b2be]">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveLyricsOffset(track.id, Number((offsetSec - 0.2).toFixed(1)))
                      }
                      title="Раньше на 0.2 с"
                      className="w-5 h-5 flex items-center justify-center rounded hover:bg-[#1d2530] hover:text-[#edf1f5] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveLyricsOffset(track.id, 0)}
                      title="Сбросить смещение"
                      className="min-w-[38px] text-center hover:text-[#edf1f5] cursor-pointer"
                    >
                      {offsetSec > 0 ? `+${offsetSec}` : offsetSec} с
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveLyricsOffset(track.id, Number((offsetSec + 0.2).toFixed(1)))
                      }
                      title="Позже на 0.2 с"
                      className="w-5 h-5 flex items-center justify-center rounded hover:bg-[#1d2530] hover:text-[#edf1f5] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAutoScrollPlain((v) => !v)}
                    className={`h-6 px-2 rounded text-[11px] font-medium cursor-pointer ${
                      autoScrollPlain
                        ? 'bg-[#12283e] text-[#7cd9fc]'
                        : 'bg-[#131a24] text-[#a6b2be]'
                    }`}
                  >
                    Автопрокрутка
                  </button>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenLyricsSync}
                    title="Привязать строки к времени песни"
                    className="inline-flex items-center gap-1 text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>Синхрон</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenKaraoke}
                    className="text-[#7cd9fc] hover:underline font-medium cursor-pointer"
                  >
                    Караоке
                  </button>
                </div>
              </div>
            )}

            {editing ? (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#6d7885]">
                  Поддерживается обычный текст и формат .LRC с таймкодами [00:12.00]. Сохраняется офлайн.
                </p>
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={14}
                  placeholder="Вставьте текст песни…"
                  className="w-full p-3 rounded-lg bg-[#131a24] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] leading-relaxed text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none resize-y"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="h-8 px-3 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[12px] text-[#a6b2be] cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={commitDraft}
                    className="h-8 px-3 flex items-center gap-1.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-[12px] font-medium text-white cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Сохранить</span>
                  </button>
                </div>
              </div>
            ) : lyricsLoading ? (
              <div className="py-12 flex flex-col items-center gap-2 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#7cd9fc]" />
                <p className="text-[12px] text-[#a6b2be]">
                  {aiDisabled ? 'Ищем текст…' : 'Ищем текст (если нет — напишет ИИ)…'}
                </p>
              </div>
            ) : syncedLines.length > 0 ? (
              <div className="space-y-2 py-8">
                {syncedLines.map((line, i) => {
                  const isActive = i === activeLineIdx;
                  const isPast = activeLineIdx >= 0 && i < activeLineIdx;
                  const pct = isActive ? Math.round(activeProgress * 100) : isPast ? 100 : 0;

                  return (
                    <button
                      key={`${i}-${line.time}`}
                      ref={isActive ? activeLineRef : undefined}
                      type="button"
                      onClick={() => onSeek(line.time)}
                      className={`block w-full text-left px-2 py-1 rounded transition-all duration-200 cursor-pointer leading-snug ${
                        isActive
                          ? 'text-[16px] font-bold bg-[#12283e]/50'
                          : isPast
                            ? 'text-[13px] text-[#a6b2be]/45 hover:text-[#edf1f5]'
                            : 'text-[13px] text-[#a6b2be] hover:text-[#edf1f5]'
                      }`}
                    >
                      {isActive ? (
                        <span
                          className="inline bg-clip-text text-transparent"
                          style={{
                            backgroundImage: `linear-gradient(to right, var(--imbiri-sky) 0%, var(--imbiri-sky) ${pct}%, rgba(237, 241, 245, 0.42) ${Math.min(
                              100,
                              pct + 8,
                            )}%, rgba(237, 241, 245, 0.42) 100%)`,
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
                <p className="pt-4 text-[11px] text-[#6d7885]">
                  {track.lyricsSource === 'ai'
                    ? 'Текст создан ИИ · сохранён'
                    : 'Караоке-текст · сохранён'}{' '}
                  {track.source === 'local' ? 'офлайн в медиатеке' : 'в кэше'}.
                </p>
              </div>
            ) : hasLyrics && track.lyrics ? (
              <div className="space-y-4 pb-8">
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-[#edf1f5]/90">
                  {track.lyrics}
                </pre>
                <p className="text-[11px] text-[#6d7885]">
                  {track.lyricsSource === 'ai' ? 'Текст создан ИИ · сохранён' : 'Сохранён'}{' '}
                  {track.source === 'local' ? 'офлайн в медиатеке' : 'в кэше'}.
                </p>
              </div>
            ) : (
              <div className="py-10 px-3 text-center space-y-3 rounded-lg bg-[#131a24]/70 border border-white/[0.05]">
                <p className="text-[13px] font-medium text-[#edf1f5]">
                  {lyricsNotFound ? 'Текст пока не найден' : 'Текст ещё не загружен'}
                </p>
                <p className="text-[12px] text-[#6d7885]">
                  {aiDisabled
                    ? 'Ищем текст в открытой базе LRCLIB. При желании его можно добавить вручную.'
                    : 'Сначала ищем в открытой базе LRCLIB. Если текста нет — ИИ автоматически напишет оригинальные строки под настроение трека.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onFetchLyrics(track, true)}
                    className="h-8 px-3 flex items-center gap-1.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-[12px] font-medium text-white cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Найти текст</span>
                  </button>
                  {onGenerateAiLyrics && (
                    <button
                      type="button"
                      onClick={() => onGenerateAiLyrics(track)}
                      className="h-8 px-3 flex items-center gap-1.5 rounded-md bg-[#12283e] hover:bg-[#193855] border border-[#1c85e2]/35 text-[12px] font-medium text-[#7cd9fc] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Написать ИИ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startEditing}
                    className="h-8 px-3 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[12px] text-[#edf1f5] cursor-pointer"
                  >
                    Вручную
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <div className="aspect-square w-full">
                <CoverArt
                  src={track.coverUrl}
                  presetId={track.coverPreset}
                  alt={track.title}
                  className="w-full h-full"
                  roundedClass="rounded-xl"
                  iconClassName="w-12 h-12"
                  onEditClick={() => onEditCover(track)}
                  editLabel="Сменить обложку"
                />
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[16px] font-semibold text-[#edf1f5] truncate">
                    {track.title}
                  </h3>
                  <p className="text-[13px] text-[#a6b2be] truncate">{track.artist}</p>
                  <p className="text-[12px] text-[#6d7885] truncate mt-0.5">{track.album}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label="Избранное"
                    className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                      track.favorite
                        ? 'text-[#e3a1a8] bg-[#2a1d21]'
                        : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${track.favorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditCover(track)}
                    title="Сменить обложку"
                    aria-label="Сменить обложку"
                    className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1d2530] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Audio spectrum bars */}
              <div className="pt-1">
                <canvas
                  ref={canvasRef}
                  width={280}
                  height={36}
                  className="w-full h-9 block"
                  aria-hidden="true"
                />
              </div>
            </div>

            {playlists.length > 0 && (
              <div className="pt-4 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#6d7885] mb-2">
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>В плейлистах</span>
                </div>
                <div className="space-y-1">
                  {playlists.map((pl) => {
                    const active = pl.trackIds.includes(track.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                        className={`w-full px-2.5 py-1.5 rounded-md flex items-center justify-between text-[12px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#12283e] text-[#7cd9fc]'
                            : 'text-[#a6b2be] hover:bg-[#131a24] hover:text-[#edf1f5]'
                        }`}
                      >
                        <span className="truncate">{pl.name}</span>
                        <span className="font-mono text-[11px]">{active ? '✓' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {upcomingTracks.length > 0 && (
              <div className="pt-4 border-t border-white/[0.06]">
                <p className="text-[12px] font-medium text-[#6d7885] mb-2">Далее в очереди</p>
                <div className="space-y-1">
                  {upcomingTracks.slice(0, 6).map((next) => (
                    <button
                      key={next.id}
                      type="button"
                      onClick={() => onPlayTrack(next.id)}
                      className="group w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-[#131a24] transition-colors cursor-pointer text-left"
                    >
                      <div className="relative shrink-0">
                        <CoverArt
                          src={next.coverUrl}
                          presetId={next.coverPreset}
                          alt={next.title}
                          className="w-8 h-8"
                          roundedClass="rounded"
                        />
                        <span className="absolute inset-0 rounded bg-[#041118]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-[#edf1f5] truncate">
                          {next.title}
                        </p>
                        <p className="text-[11px] text-[#6d7885] truncate">{next.artist}</p>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-[#6d7885] shrink-0">
                        {formatTime(next.duration)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
