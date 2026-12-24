export function LiquidBackdrop() {
  return (
    <div
      className="imbiri-liquid-backdrop fixed inset-0 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Layered sculpted fluid curves echoing the iOS 26 reference wallpaper */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="lwp-base" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--imbiri-wp-base)" />
            <stop offset="52%" stopColor="var(--imbiri-wp-a)" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--imbiri-wp-base)" />
          </linearGradient>

          <radialGradient id="lwp-cobalt" cx="72%" cy="22%" r="58%">
            <stop offset="0%" stopColor="var(--imbiri-wp-c)" stopOpacity="0.58" />
            <stop offset="44%" stopColor="var(--imbiri-wp-a)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--imbiri-wp-base)" stopOpacity="0.15" />
          </radialGradient>

          <linearGradient id="lwp-aqua" x1="0%" y1="25%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="var(--imbiri-wp-c)" stopOpacity="0.72" />
            <stop offset="48%" stopColor="var(--imbiri-wp-b)" stopOpacity="0.78" />
            <stop offset="100%" stopColor="var(--imbiri-wp-a)" stopOpacity="0.38" />
          </linearGradient>

          <linearGradient id="lwp-ribbon" x1="15%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
            <stop offset="45%" stopColor="var(--imbiri-wp-c)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--imbiri-wp-a)" stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id="lwp-edge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--imbiri-wp-c)" stopOpacity="0.4" />
          </linearGradient>

          <filter id="lwp-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="-12" dy="18" stdDeviation="24" floodColor="#040b1f" floodOpacity="0.42" />
          </filter>
          <filter id="lwp-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="42" />
          </filter>
        </defs>

        {/* Base luminous canvas */}
        <rect width="1440" height="900" fill="url(#lwp-base)" />

        {/* Ambient depth glow */}
        <circle cx="240" cy="180" r="360" fill="var(--imbiri-wp-c)" opacity="0.28" filter="url(#lwp-soft)" />
        <circle cx="1180" cy="680" r="390" fill="var(--imbiri-wp-b)" opacity="0.34" filter="url(#lwp-soft)" />

        {/* Upper-right sculpted royal curved glass lobe */}
        <g filter="url(#lwp-shadow)">
          <path
            d="M 650 -60 C 560 220, 740 500, 1140 570 C 1310 600, 1410 560, 1480 510 L 1480 -60 Z"
            fill="url(#lwp-cobalt)"
          />
          <path
            d="M 650 -60 C 560 220, 740 500, 1140 570 C 1310 600, 1410 560, 1480 510"
            fill="none"
            stroke="url(#lwp-edge)"
            strokeWidth="2.5"
            opacity="0.7"
          />
        </g>

        {/* Secondary sweeping mint/aqua translucent lens wave (bottom-left → center) */}
        <g filter="url(#lwp-shadow)">
          <path
            d="M -80 260 C 260 280, 620 420, 820 960 L -80 960 Z"
            fill="url(#lwp-aqua)"
          />
          <path
            d="M -80 260 C 260 280, 620 420, 820 960"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeOpacity="0.45"
          />
        </g>

        {/* Inner glossy diagonal folded ribbon for crisp light refraction */}
        <path
          d="M -40 420 C 310 470, 540 620, 680 960 L 420 960 C 310 710, 150 590, -40 550 Z"
          fill="url(#lwp-ribbon)"
          opacity="0.42"
        />

        {/* Bottom-right sweeping specular arc */}
        <path
          d="M 860 940 C 1020 680, 1240 560, 1480 530 L 1480 940 Z"
          fill="var(--imbiri-wp-a)"
          opacity="0.55"
        />
        <path
          d="M 860 940 C 1020 680, 1240 560, 1480 530"
          fill="none"
          stroke="url(#lwp-edge)"
          strokeWidth="2"
          opacity="0.6"
        />

        {/* Crisp bright highlight orb behind the top-left header */}
        <ellipse
          cx="410"
          cy="110"
          rx="260"
          ry="135"
          fill="#ffffff"
          opacity="0.14"
          filter="url(#lwp-soft)"
        />
      </svg>
    </div>
  );
}
