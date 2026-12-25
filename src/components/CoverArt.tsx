import {ImagePlus, Music2} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {buildPresetGradient, generatePresetSvgDataUrl} from '../lib/covers';

interface CoverArtProps {
  src: string | null;
  presetId?: string;
  alt: string;
  className?: string;
  roundedClass?: string;
  iconClassName?: string;
  onEditClick?: () => void;
  editLabel?: string;
  isPlaylist?: boolean;
}

export function CoverArt({
  src,
  presetId,
  alt,
  className = 'w-10 h-10',
  roundedClass = 'rounded-md',
  iconClassName = 'w-4 h-4',
  onEditClick,
  editLabel = 'Сменить обложку',
}: CoverArtProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const fallbackUrl = useMemo(() => generatePresetSvgDataUrl(presetId), [presetId]);
  const gradientBg = useMemo(() => buildPresetGradient(presetId), [presetId]);

  const activeSrc = src && !imgError ? src : fallbackUrl;

  const content = (
    <div
      className={`imbiri-cover relative overflow-hidden shrink-0 select-none ${roundedClass} ${className}`}
      style={{background: gradientBg}}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover block"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[#7cd9fc]/80">
          <Music2 className={iconClassName} />
        </div>
      )}

      {onEditClick && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#041118]/72 text-[#edf1f5] opacity-0 group-hover/cover:opacity-100 group-focus-visible/cover:opacity-100 transition-opacity duration-150">
          <ImagePlus className="w-4 h-4 text-[#7cd9fc]" />
          <span className="text-[11px] font-medium px-1.5 text-center leading-tight">{editLabel}</span>
        </span>
      )}
    </div>
  );

  if (onEditClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEditClick();
        }}
        title={editLabel}
        aria-label={editLabel}
        className={`group/cover block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2] ${roundedClass}`}
      >
        {content}
      </button>
    );
  }

  return content;
}
