import {Volume1, Volume2, VolumeX} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';

interface VolumeControlProps {
  volume: number; // 0..100
  muted: boolean;
  onVolumeChange: (value: number) => void;
  onToggleMute: () => void;
  compact?: boolean;
}

export function VolumeControl({
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  compact = false,
}: VolumeControlProps) {
  const effectiveVolume = muted ? 0 : Math.round(volume);
  const [draft, setDraft] = useState(String(effectiveVolume));
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) {
      setDraft(String(effectiveVolume));
    }
  }, [effectiveVolume, editing]);

  const commitDraft = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '').replace(',', '.');
    if (cleaned === '') {
      setDraft(String(effectiveVolume));
      setEditing(false);
      return;
    }
    const parsed = Math.round(Number(cleaned));
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(0, Math.min(100, parsed));
      onVolumeChange(clamped);
      setDraft(String(clamped));
    } else {
      setDraft(String(effectiveVolume));
    }
    setEditing(false);
  };

  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 50 ? Volume1 : Volume2;

  return (
    <div
      className="flex items-center gap-2 shrink-0"
      onWheel={(e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 2 : -2;
        onVolumeChange(Math.max(0, Math.min(100, effectiveVolume + delta)));
      }}
    >
      <button
        type="button"
        onClick={onToggleMute}
        title={muted || effectiveVolume === 0 ? 'Включить звук (M)' : 'Выключить звук (M)'}
        aria-label={muted || effectiveVolume === 0 ? 'Включить звук' : 'Выключить звук'}
        className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2] cursor-pointer shrink-0"
      >
        <VolumeIcon className="w-4 h-4" />
      </button>

      {/* Styled slider track matching the reference drive progress bar */}
      <div className={`relative flex items-center ${compact ? 'w-20' : 'w-24 xl:w-28'}`}>
        <div className="absolute inset-x-0 h-1 rounded-full bg-[#2e333a] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full bg-[#1c85e2]"
            style={{width: `${effectiveVolume}%`}}
          />
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={effectiveVolume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          aria-label="Громкость ползунком"
          className="imbiri-range relative z-10 w-full h-5"
        />
      </div>

      {/* Directly editable numeric volume input */}
      <label
        className="flex items-center bg-[#1a222c] border border-white/[0.08] focus-within:border-[#1c85e2] rounded-md px-1.5 h-7 transition-colors shrink-0"
        title="Введите громкость от 0 до 100"
      >
        <input
          ref={inputRef}
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          value={editing ? draft : String(effectiveVolume)}
          onFocus={(e) => {
            setEditing(true);
            setDraft(String(effectiveVolume));
            e.target.select();
          }}
          onChange={(e) => {
            const val = e.target.value;
            setDraft(val);
            if (val !== '') {
              const num = Number(val);
              if (Number.isFinite(num) && num >= 0 && num <= 100) {
                onVolumeChange(Math.round(num));
              }
            }
          }}
          onBlur={() => commitDraft(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitDraft(draft);
              inputRef.current?.blur();
            } else if (e.key === 'Escape') {
              setDraft(String(effectiveVolume));
              setEditing(false);
              inputRef.current?.blur();
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              const step = e.shiftKey ? 10 : 1;
              const next = Math.min(100, effectiveVolume + step);
              onVolumeChange(next);
              setDraft(String(next));
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const step = e.shiftKey ? 10 : 1;
              const next = Math.max(0, effectiveVolume - step);
              onVolumeChange(next);
              setDraft(String(next));
            }
          }}
          aria-label="Громкость числом"
          className="no-spinner w-8 bg-transparent text-right font-mono tabular-nums text-[12px] text-[#edf1f5] focus:outline-none"
        />
        <span className="text-[11px] font-mono text-[#6d7885] ml-0.5 select-none">%</span>
      </label>
    </div>
  );
}
