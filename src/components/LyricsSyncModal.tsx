import {
  Check,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  Timer,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import {formatLrcTimestamp, parseLrc} from '../lib/lyricsApi';
import type {TrackItem} from '../types';

interface LyricsSyncModalProps {
  open: boolean;
  track: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onClose: () => void;
  onTogglePlayPause: () => void;
  onSeek: (time: number) => void;
  onSaveSyncedLyrics: (trackId: string, plainLyrics: string, syncedLyrics: string) => void;
}

export function LyricsSyncModal({
  open,
  track,
  isPlaying,
  currentTime,
  duration,
  onClose,
  onTogglePlayPause,
  onSeek,
  onSaveSyncedLyrics,
}: LyricsSyncModalProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [stamps, setStamps] = useState<(number | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !track) return;
    const parsed = track.syncedLyrics ? parseLrc(track.syncedLyrics) : [];
    if (parsed.length > 0) {
      setLines(parsed.map((l) => l.text || ''));
      setStamps(parsed.map((l) => l.time));
      setActiveIdx(0);
    } else if (track.lyrics) {
      const split = track.lyrics
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      setLines(split);
      setStamps(split.map(() => null));
      setActiveIdx(0);
    } else {
      setLines([]);
      setStamps([]);
      setActiveIdx(0);
    }
  }, [open, track]);

  useEffect(() => {
    if (open && activeRef.current) {
      activeRef.current.scrollIntoView({block: 'center', behavior: 'smooth'});
    }
  }, [activeIdx, open]);

  const stampCurrentLine = useCallback(() => {
    if (lines.length === 0) return;
    setStamps((prev) => {
      const next = [...prev];
      next[activeIdx] = Number(currentTime.toFixed(2));
      return next;
    });
    setActiveIdx((prev) => Math.min(lines.length - 1, prev + 1));
  }, [activeIdx, currentTime, lines.length]);

  const stepBack = useCallback(() => {
    setActiveIdx((prev) => Math.max(0, prev - 1));
  }, []);

  // Keyboard shortcut: Space stamps the current line during sync studio!
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        stampCurrentLine();
      } else if (e.key === 'ArrowUp' || e.key === 'Backspace') {
        e.preventDefault();
        stepBack();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, open, stampCurrentLine, stepBack]);

  const stampedCount = useMemo(() => stamps.filter((s) => s !== null).length, [stamps]);

  if (!open || !track) return null;

  const safeDuration = duration > 0 ? duration : track.duration || 0;

  const handleSave = () => {
    const lrcLines = lines.map((text, idx) => {
      const stamp = stamps[idx] ?? (idx > 0 ? stamps[idx - 1] ?? 0 : 0);
      return `${formatLrcTimestamp(stamp)} ${text}`;
    });
    const plain = lines.join('\n');
    onSaveSyncedLyrics(track.id, plain, lrcLines.join('\n'));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Синхронизация текста с песней"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#041118]/85 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#131a24] border border-white/[0.08] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] shrink-0">
          <div>
            <h2 className="text-[16px] font-semibold text-[#edf1f5]">
              Синхронизация текста
            </h2>
            <p className="text-[12px] text-[#a6b2be] mt-0.5 truncate">
              {track.title} — {track.artist} · нажмите <span className="font-mono text-[#edf1f5]">Space</span> в момент начала строки
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mini live transport inside sync modal */}
        <div className="px-5 py-3 bg-[#07101b] border-b border-white/[0.06] flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onTogglePlayPause}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[#1c85e2] hover:bg-[#2b94f0] text-white cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSeek(Math.max(0, currentTime - 3))}
            className="h-8 px-2.5 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[12px] font-mono text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
          >
            −3 с
          </button>

          <span className="font-mono tabular-nums text-[12px] text-[#edf1f5] min-w-[84px]">
            {formatTime(currentTime)} / {formatTime(safeDuration)}
          </span>

          <div className="flex-1" />

          <button
            type="button"
            onClick={stepBack}
            title="На строку назад"
            className="h-8 px-2.5 flex items-center gap-1 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
          >
            <StepBack className="w-3.5 h-3.5" />
            <span>Назад</span>
          </button>

          <button
            type="button"
            onClick={stampCurrentLine}
            disabled={lines.length === 0}
            className="h-8 px-3.5 flex items-center gap-1.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-[12px] font-semibold text-white cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Отметить ({formatTime(currentTime)})</span>
          </button>
        </div>

        {/* Lyric lines list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {lines.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[#a6b2be]">
              Сначала найдите или вставьте текст песни во вкладке «Текст».
            </div>
          ) : (
            lines.map((line, i) => {
              const isCurrent = i === activeIdx;
              const stamp = stamps[i];
              return (
                <div
                  key={`${i}-${line.slice(0, 12)}`}
                  ref={isCurrent ? activeRef : undefined}
                  onClick={() => {
                    setActiveIdx(i);
                    if (stamp !== null) onSeek(stamp);
                  }}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#12283e] border-[#1c85e2] text-[#edf1f5]'
                      : stamp !== null
                        ? 'bg-[#1a222c]/60 border-white/[0.04] text-[#a6b2be] hover:bg-[#1d2530]'
                        : 'bg-transparent border-transparent text-[#6d7885] hover:bg-[#1a222c]/50'
                  }`}
                >
                  <span
                    className={`font-mono tabular-nums text-[11px] min-w-[68px] shrink-0 ${
                      stamp !== null ? 'text-[#7cd9fc]' : 'text-[#6d7885]'
                    }`}
                  >
                    {stamp !== null ? formatLrcTimestamp(stamp) : '--:--.--'}
                  </span>
                  <span className={`text-[13px] flex-1 ${isCurrent ? 'font-semibold' : ''}`}>
                    {line || '♪'}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-white/[0.06] bg-[#07101b]/60 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#a6b2be] font-mono tabular-nums">
              Отмечено: {stampedCount} / {lines.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setStamps(lines.map(() => null));
                setActiveIdx(0);
              }}
              className="inline-flex items-center gap-1 text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[13px] text-[#a6b2be] cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={stampedCount === 0}
              className="h-9 px-4 flex items-center gap-1.5 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-45 text-[13px] font-medium text-white cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Сохранить .LRC</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
