import {
  Heart,
  ListMusic,
  Mic2,
  PanelRight,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {useState} from 'react';
import {formatTime} from '../lib/format';
import type {RepeatMode, TrackItem} from '../types';
import {CoverArt} from './CoverArt';
import {VolumeControl} from './VolumeControl';

interface PlayerBarProps {
  track: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate: number;
  showNowPlayingPanel: boolean;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onCyclePlaybackRate: () => void;
  onToggleFavorite: (trackId: string) => void;
  onEditCover: (track: TrackItem) => void;
  onToggleNowPlayingPanel: () => void;
  onOpenKaraoke: () => void;
  queueActive?: boolean;
  onOpenQueue?: () => void;
}

export function PlayerBar({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  playbackRate,
  showNowPlayingPanel,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onCyclePlaybackRate,
  onToggleFavorite,
  onEditCover,
  onToggleNowPlayingPanel,
  onOpenKaraoke,
  queueActive = false,
  onOpenQueue,
}: PlayerBarProps) {
  const [seekingTime, setSeekingTime] = useState<number | null>(null);
  const displayTime = seekingTime !== null ? seekingTime : currentTime;
  const safeDuration = duration > 0 ? duration : track?.duration || 0;
  const progressPercent = safeDuration > 0 ? Math.min(100, (displayTime / safeDuration) * 100) : 0;

  return (
    <footer className="imbiri-playerbar shrink-0 bg-[#07101b] border-t border-white/[0.06] px-3 sm:px-5 py-2.5 select-none">
      {/* Compact seek strip on mobile */}
      <div className="md:hidden mb-2 flex items-center gap-2">
        <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-9">
          {formatTime(displayTime)}
        </span>
        <div className="relative flex-1 flex items-center">
          <div className="absolute inset-x-0 h-1 rounded-full bg-[#2e333a] overflow-hidden pointer-events-none">
            <div className="h-full rounded-full bg-[#1c85e2]" style={{width: `${progressPercent}%`}} />
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, safeDuration)}
            step={0.1}
            disabled={!track}
            value={Math.min(displayTime, Math.max(1, safeDuration))}
            onChange={(e) => setSeekingTime(Number(e.target.value))}
            onPointerUp={(e) => {
              onSeek(Number((e.target as HTMLInputElement).value));
              setSeekingTime(null);
            }}
            onMouseUp={(e) => {
              onSeek(Number((e.target as HTMLInputElement).value));
              setSeekingTime(null);
            }}
            onTouchEnd={() => {
              if (seekingTime !== null) {
                onSeek(seekingTime);
                setSeekingTime(null);
              }
            }}
            aria-label="Перемотка"
            className="imbiri-range relative z-10 w-full h-4 disabled:opacity-40"
          />
        </div>
        <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-9 text-right">
          {formatTime(safeDuration)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 md:gap-6">
        {/* Left: Current track */}
        <div className="flex items-center gap-3 min-w-0 flex-1 md:flex-[0_0_240px] lg:flex-[0_0_270px]">
          <CoverArt
            src={track?.coverUrl ?? null}
            presetId={track?.coverPreset ?? 'deep-cobalt'}
            alt={track?.title ?? 'Нет трека'}
            className="w-11 h-11 md:w-12 md:h-12"
            roundedClass="rounded-md"
            onEditClick={track ? () => onEditCover(track) : undefined}
            editLabel="Сменить"
          />

          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#edf1f5] truncate">
              {track ? track.title : 'Ничего не играет'}
            </p>
            <p className="text-[12px] text-[#a6b2be] truncate">
              {track ? track.artist : 'Выберите трек из медиатеки'}
            </p>
          </div>

          {track && (
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              title={track.favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
              aria-label={track.favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
              className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-md transition-colors cursor-pointer shrink-0 ${
                track.favorite
                  ? 'text-[#e3a1a8]'
                  : 'text-[#6d7885] hover:text-[#edf1f5] hover:bg-[#1d2530]'
              }`}
            >
              <Heart className={`w-4 h-4 ${track.favorite ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Center: Transport + seekbar */}
        <div className="flex flex-col items-center justify-center gap-1.5 md:flex-1 md:max-w-xl">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onToggleShuffle}
              title={shuffle ? 'Перемешивание включено' : 'Перемешивать'}
              aria-label="Перемешивать"
              className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                shuffle
                  ? 'text-[#7cd9fc] bg-[#12283e]'
                  : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              disabled={!track}
              title="Предыдущий трек"
              aria-label="Предыдущий трек"
              className="w-8 h-8 flex items-center justify-center rounded-md text-[#edf1f5] hover:bg-[#1d2530] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              disabled={!track}
              title={isPlaying ? 'Пауза (Space)' : 'Воспроизвести (Space)'}
              aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
              className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7cd9fc]"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current" />
              ) : (
                <Play className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              disabled={!track}
              title="Следующий трек"
              aria-label="Следующий трек"
              className="w-8 h-8 flex items-center justify-center rounded-md text-[#edf1f5] hover:bg-[#1d2530] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              title={
                repeat === 'off'
                  ? 'Повтор выключен'
                  : repeat === 'all'
                    ? 'Повторять список'
                    : 'Повторять трек'
              }
              aria-label="Режим повтора"
              className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                repeat !== 'off'
                  ? 'text-[#7cd9fc] bg-[#12283e]'
                  : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Desktop seekbar */}
          <div className="hidden md:flex items-center gap-2.5 w-full">
            <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-10 text-right">
              {formatTime(displayTime)}
            </span>

            <div className="relative flex-1 flex items-center">
              <div className="absolute inset-x-0 h-1 rounded-full bg-[#2e333a] overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#1c85e2]"
                  style={{width: `${progressPercent}%`}}
                />
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(1, safeDuration)}
                step={0.1}
                disabled={!track}
                value={Math.min(displayTime, Math.max(1, safeDuration))}
                onChange={(e) => setSeekingTime(Number(e.target.value))}
                onMouseUp={(e) => {
                  onSeek(Number((e.target as HTMLInputElement).value));
                  setSeekingTime(null);
                }}
                onKeyUp={(e) => {
                  onSeek(Number((e.target as HTMLInputElement).value));
                  setSeekingTime(null);
                }}
                onTouchEnd={() => {
                  if (seekingTime !== null) {
                    onSeek(seekingTime);
                    setSeekingTime(null);
                  }
                }}
                aria-label="Перемотка трека"
                className="imbiri-range relative z-10 w-full h-4 disabled:opacity-40"
              />
            </div>

            <span className="font-mono tabular-nums text-[11px] text-[#6d7885] w-10">
              {formatTime(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right: Speed + Now playing toggle + Volume slider & numeric input */}
        <div className="hidden lg:flex items-center justify-end gap-2 lg:flex-[0_0_290px] xl:flex-[0_0_320px]">
          <button
            type="button"
            onClick={onCyclePlaybackRate}
            title="Скорость воспроизведения"
            className="h-7 px-2 rounded-md font-mono tabular-nums text-[11px] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer shrink-0"
          >
            {playbackRate}×
          </button>

          <VolumeControl
            volume={volume}
            muted={muted}
            onVolumeChange={onVolumeChange}
            onToggleMute={onToggleMute}
          />

          {onOpenQueue && (
            <button
              type="button"
              onClick={onOpenQueue}
              title="Очередь воспроизведения"
              aria-label="Очередь"
              className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer shrink-0 ${
                queueActive
                  ? 'bg-[#12283e] text-[#7cd9fc]'
                  : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenKaraoke}
            disabled={!track}
            title="Караоке-текст"
            aria-label="Открыть караоке"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#1d2530] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
          >
            <Mic2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleNowPlayingPanel}
            title="Текст и очередь (справа)"
            aria-label="Панель «Сейчас играет»"
            className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer shrink-0 ${
              showNowPlayingPanel
                ? 'bg-[#12283e] text-[#7cd9fc]'
                : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact volume row below md/lg so slider + numeric input are ALWAYS reachable */}
      <div className="lg:hidden mt-2 pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2">
        <VolumeControl
          volume={volume}
          muted={muted}
          onVolumeChange={onVolumeChange}
          onToggleMute={onToggleMute}
          compact
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCyclePlaybackRate}
            className="h-7 px-2 rounded-md font-mono tabular-nums text-[11px] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
          >
            {playbackRate}×
          </button>
          <button
            type="button"
            onClick={onOpenKaraoke}
            disabled={!track}
            aria-label="Открыть караоке"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] disabled:opacity-35 cursor-pointer"
          >
            <Mic2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleNowPlayingPanel}
            aria-label="Панель «Сейчас играет»"
            className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
              showNowPlayingPanel
                ? 'bg-[#12283e] text-[#7cd9fc]'
                : 'text-[#a6b2be] hover:text-[#edf1f5]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
