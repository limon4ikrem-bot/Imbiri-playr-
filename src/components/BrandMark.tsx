import type {StylePresetId} from '../types';

interface BrandMarkProps {
  presetId?: StylePresetId;
  className?: string;
}

export function BrandMark({presetId = 'imbiri', className = 'w-7 h-7'}: BrandMarkProps) {
  switch (presetId) {
    case 'spotify':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="17" fill="#1db954" />
          <path
            d="M10.5 13.7c5.3-1.5 11.4-1.2 15.8 1.2"
            stroke="#09120c"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M11.6 18.6c4.3-1.1 9.1-.8 12.7 1.1"
            stroke="#09120c"
            strokeWidth="2.35"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M12.7 23.1c3.4-.8 7-.5 9.9.9"
            stroke="#09120c"
            strokeWidth="1.95"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'yandex':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ym-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffdb24" />
              <stop offset="100%" stopColor="#ffad00" />
            </linearGradient>
          </defs>
          <circle cx="18" cy="18" r="17" fill="url(#ym-bg)" />
          <path
            d="M18 6.8l2.5 7.4 7.7 1.1-5.8 4.9 1.9 7.6-6.3-4.3-6.4 4.3 2-7.6-5.8-4.9 7.7-1.1L18 6.8z"
            fill="#141414"
            opacity="0.16"
          />
          <path
            d="M18 8.2l1.8 6.4 6.4 1.8-6.4 1.8L18 24.6l-1.8-6.4-6.4-1.8 6.4-1.8L18 8.2z"
            fill="#141414"
          />
          <circle cx="24.5" cy="24.5" r="2.2" fill="#141414" />
        </svg>
      );

    case 'soundcloud':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="sc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7a18" />
              <stop offset="100%" stopColor="#ff4500" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="34" height="34" rx="10" fill="url(#sc-bg)" />
          <path
            d="M18.2 23.6h7.9a3.4 3.4 0 0 0 .2-6.8 4.9 4.9 0 0 0-8.1-2.5v9.3z"
            fill="#ffffff"
          />
          <rect x="15.2" y="15.4" width="1.7" height="8.2" rx="0.85" fill="#ffffff" />
          <rect x="12.2" y="17.2" width="1.7" height="6.4" rx="0.85" fill="#ffffff" />
          <rect x="9.2" y="18.8" width="1.7" height="4.8" rx="0.85" fill="#ffffff" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="am-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff5f7e" />
              <stop offset="100%" stopColor="#fa233b" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="34" height="34" rx="9" fill="url(#am-bg)" />
          <path
            d="M24.2 10.2l-9.2 2.1v10.2a3.3 3.3 0 1 1-1.8-2.9V11.2c0-.5.35-.95.84-1.07l9.8-2.25a.9.9 0 0 1 1.1.88v12.1a3.3 3.3 0 1 1-1.8-2.9v-7.76z"
            fill="#ffffff"
          />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="17" fill="#ff0033" />
          <circle cx="18" cy="18" r="10.2" fill="none" stroke="#ffffff" strokeWidth="1.7" />
          <path d="M15.4 13.6l7.6 4.4-7.6 4.4v-8.8z" fill="#ffffff" />
        </svg>
      );

    case 'vk':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="vk-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#46a3ff" />
              <stop offset="100%" stopColor="#0077ff" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="34" height="34" rx="9.5" fill="url(#vk-bg)" />
          <path
            d="M11.6 24.4a2.8 2.8 0 1 1 2.4-2.8V12.2l11.2-2.4v9.6a2.8 2.8 0 1 1-2.4-2.8v-3.5l-6.4 1.4v7.1a2.8 2.8 0 0 1-4.8 2.8z"
            fill="#ffffff"
          />
        </svg>
      );

    case 'tidal':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="1" y="1" width="34" height="34" rx="8" fill="#090b0f" stroke="rgba(255,255,255,0.22)" />
          <polygon points="10,12 14,16 10,20 6,16" fill="#edf4f7" />
          <polygon points="18,12 22,16 18,20 14,16" fill="#32f5e6" />
          <polygon points="26,12 30,16 26,20 22,16" fill="#edf4f7" />
          <polygon points="18,20 22,24 18,28 14,24" fill="#edf4f7" />
        </svg>
      );

    case 'ios26':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ios-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9ce7ff" stopOpacity="0.88" />
              <stop offset="48%" stopColor="#3c7ef6" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#2654c8" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="ios-rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#baf4ff" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="ios-note" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#d8f2ff" />
            </linearGradient>
          </defs>
          <rect
            x="1.2"
            y="1.2"
            width="33.6"
            height="33.6"
            rx="9.5"
            fill="url(#ios-glass)"
            stroke="url(#ios-rim)"
            strokeWidth="1.4"
          />
          <path
            d="M4 11C4 6.5 7 3.5 11.5 3.5h13C29 3.5 32 6 32 10c-5 2.4-10.5 3.6-15 3.6C12 13.6 7.5 12.7 4 11z"
            fill="#ffffff"
            opacity="0.28"
          />
          <path
            d="M23.7 10.6l-8.4 2v9.4a3 3 0 1 1-1.7-2.7v-7.5c0-.45.3-.85.75-.96l9-2.1a.85.85 0 0 1 1.05.83v11a3 3 0 1 1-1.7-2.7v-6.27z"
            fill="url(#ios-note)"
          />
        </svg>
      );

    case 'imbiri':
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="imb-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#143252" />
              <stop offset="100%" stopColor="#07121e" />
            </linearGradient>
            <linearGradient id="imb-wave" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7cd9fc" />
              <stop offset="100%" stopColor="#1c85e2" />
            </linearGradient>
          </defs>
          <rect
            x="1"
            y="1"
            width="34"
            height="34"
            rx="9"
            fill="url(#imb-bg)"
            stroke="rgba(124,217,252,0.35)"
            strokeWidth="1.2"
          />
          <rect x="9.5" y="15" width="3" height="6" rx="1.5" fill="url(#imb-wave)" />
          <rect x="14.5" y="10.5" width="3" height="15" rx="1.5" fill="url(#imb-wave)" />
          <rect x="19.5" y="13" width="3" height="10" rx="1.5" fill="url(#imb-wave)" />
          <rect x="24.5" y="16" width="2.8" height="4" rx="1.4" fill="url(#imb-wave)" />
        </svg>
      );
  }
}
