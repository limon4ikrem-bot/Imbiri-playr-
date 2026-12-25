import type {WallpaperId} from '../types';

interface AppWallpaperProps {
  wallpaper: WallpaperId;
  customImageUrl?: string | null;
}

export function AppWallpaper({wallpaper, customImageUrl}: AppWallpaperProps) {
  if (wallpaper === 'none') return null;

  const showCustom = wallpaper === 'custom' && Boolean(customImageUrl);

  return (
    <div className="imbiri-wallpaper" aria-hidden="true">
      {showCustom ? (
        <img
          src={customImageUrl ?? ''}
          alt=""
          className="w-full h-full object-cover object-center select-none"
        />
      ) : wallpaper === 'ios-wave' ? (
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full block"
        >
          <defs>
            <linearGradient id="iw-base" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#355ec4" />
              <stop offset="32%" stopColor="#264ab3" />
              <stop offset="68%" stopColor="#2c4ec6" />
              <stop offset="100%" stopColor="#1e3ea3" />
            </linearGradient>

            <radialGradient id="iw-glow-top" cx="74%" cy="16%" r="58%">
              <stop offset="0%" stopColor="#6c72f0" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#3e63d6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#264ab3" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="iw-glow-mid" cx="44%" cy="34%" r="52%">
              <stop offset="0%" stopColor="#46a3ff" stopOpacity="0.58" />
              <stop offset="60%" stopColor="#2563eb" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="iw-ribbon-left" x1="0%" y1="20%" x2="92%" y2="85%">
              <stop offset="0%" stopColor="#9be2e8" stopOpacity="0.95" />
              <stop offset="36%" stopColor="#5ec7e6" stopOpacity="0.9" />
              <stop offset="68%" stopColor="#308be6" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#2354cf" stopOpacity="0.92" />
            </linearGradient>

            <linearGradient id="iw-ribbon-cyan" x1="8%" y1="100%" x2="88%" y2="18%">
              <stop offset="0%" stopColor="#7fe2d7" stopOpacity="0.85" />
              <stop offset="48%" stopColor="#46a8e8" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#2a57cc" stopOpacity="0.25" />
            </linearGradient>

            <linearGradient id="iw-arc-right" x1="15%" y1="100%" x2="95%" y2="15%">
              <stop offset="0%" stopColor="#2967de" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#3b7ae8" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#5e96f5" stopOpacity="0.62" />
            </linearGradient>

            <linearGradient id="iw-sheen-line" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
              <stop offset="50%" stopColor="#bfe8ff" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          <rect width="1600" height="900" fill="url(#iw-base)" />
          <rect width="1600" height="900" fill="url(#iw-glow-top)" />
          <rect width="1600" height="900" fill="url(#iw-glow-mid)" />

          {/* Sweeping center-top glossy wave */}
          <path
            d="M 520 -40 C 760 120 960 360 1050 920 L 1640 920 L 1640 -40 Z"
            fill="url(#iw-glow-top)"
            opacity="0.45"
          />

          {/* Main lower-left cyan-to-cobalt ribbon matching reference */}
          <path
            d="M -60 410 C 260 430 560 610 730 940 L -60 940 Z"
            fill="url(#iw-ribbon-left)"
          />

          {/* Soft overlapping translucent aqua fold */}
          <path
            d="M -40 535 C 240 570 430 715 510 940 L -40 940 Z"
            fill="url(#iw-ribbon-cyan)"
            opacity="0.7"
          />

          {/* Right sculpted rising crest */}
          <path
            d="M 940 940 C 1020 715 1290 545 1640 585 L 1640 940 Z"
            fill="url(#iw-arc-right)"
          />

          {/* Delicate glowing specular edge lines */}
          <path
            d="M -40 410 C 260 430 560 610 730 940"
            fill="none"
            stroke="url(#iw-sheen-line)"
            strokeWidth="2.5"
          />
          <path
            d="M 530 -30 C 780 155 980 420 1035 930"
            fill="none"
            stroke="url(#iw-sheen-line)"
            strokeWidth="2"
            opacity="0.75"
          />
          <path
            d="M 940 940 C 1020 715 1290 545 1640 585"
            fill="none"
            stroke="url(#iw-sheen-line)"
            strokeWidth="2.5"
            opacity="0.82"
          />
        </svg>
      ) : (
        <div className={`w-full h-full imbiri-wp-${wallpaper}`} />
      )}

      <div className="imbiri-wallpaper-dim" />
    </div>
  );
}
