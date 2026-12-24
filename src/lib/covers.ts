export interface CoverPreset {
  id: string;
  label: string;
  from: string;
  via: string;
  to: string;
  accent: string;
  motif: 'bars' | 'rings' | 'waves' | 'horizon' | 'grid';
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'deep-cobalt',
    label: 'Кобальт',
    from: '#0a1f33',
    via: '#12314f',
    to: '#1c85e2',
    accent: '#7cd9fc',
    motif: 'rings',
  },
  {
    id: 'arctic-slate',
    label: 'Арктика',
    from: '#0c1821',
    via: '#1a2c3a',
    to: '#2f536e',
    accent: '#9ad6ef',
    motif: 'waves',
  },
  {
    id: 'teal-studio',
    label: 'Изумруд',
    from: '#0a1d1f',
    via: '#123438',
    to: '#1f6e70',
    accent: '#7ce0cf',
    motif: 'bars',
  },
  {
    id: 'midnight-steel',
    label: 'Сталь',
    from: '#0f161f',
    via: '#1f2936',
    to: '#354457',
    accent: '#b7c6d9',
    motif: 'grid',
  },
  {
    id: 'nordic-pine',
    label: 'Хвоя',
    from: '#0d1a17',
    via: '#18322b',
    to: '#2c5c4d',
    accent: '#8cd4b5',
    motif: 'horizon',
  },
  {
    id: 'warm-amber',
    label: 'Янтарь',
    from: '#1e1610',
    via: '#3c2918',
    to: '#8a5628',
    accent: '#f0b878',
    motif: 'rings',
  },
  {
    id: 'dusk-copper',
    label: 'Медь',
    from: '#1b1416',
    via: '#382226',
    to: '#704148',
    accent: '#e3a1a8',
    motif: 'waves',
  },
  {
    id: 'graphite-blue',
    label: 'Графит',
    from: '#09111a',
    via: '#132030',
    to: '#243c59',
    accent: '#63b4f5',
    motif: 'bars',
  },
];

export function pickPresetForSeed(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % COVER_PRESETS.length;
  return COVER_PRESETS[idx].id;
}

export function getCoverPreset(id?: string): CoverPreset {
  return COVER_PRESETS.find((p) => p.id === id) ?? COVER_PRESETS[0];
}

export function buildPresetGradient(presetId?: string): string {
  const p = getCoverPreset(presetId);
  return `linear-gradient(145deg, ${p.from} 0%, ${p.via} 52%, ${p.to} 100%)`;
}

export function generatePresetSvgDataUrl(presetId?: string): string {
  const p = getCoverPreset(presetId);
  let pattern = '';
  if (p.motif === 'rings') {
    pattern = `
      <circle cx="150" cy="150" r="96" fill="none" stroke="${p.accent}" stroke-opacity="0.18" stroke-width="1.5"/>
      <circle cx="150" cy="150" r="64" fill="none" stroke="${p.accent}" stroke-opacity="0.28" stroke-width="1.5"/>
      <circle cx="150" cy="150" r="32" fill="${p.accent}" fill-opacity="0.16"/>
    `;
  } else if (p.motif === 'bars') {
    pattern = `
      <rect x="86" y="138" width="12" height="44" rx="6" fill="${p.accent}" fill-opacity="0.45"/>
      <rect x="114" y="106" width="12" height="108" rx="6" fill="${p.accent}" fill-opacity="0.62"/>
      <rect x="142" y="84" width="12" height="152" rx="6" fill="${p.accent}" fill-opacity="0.78"/>
      <rect x="170" y="114" width="12" height="92" rx="6" fill="${p.accent}" fill-opacity="0.58"/>
      <rect x="198" y="142" width="12" height="36" rx="6" fill="${p.accent}" fill-opacity="0.4"/>
    `;
  } else if (p.motif === 'waves') {
    pattern = `
      <path d="M0 175 Q 75 120 150 175 T 300 175" fill="none" stroke="${p.accent}" stroke-opacity="0.32" stroke-width="2"/>
      <path d="M0 198 Q 75 148 150 198 T 300 198" fill="none" stroke="${p.accent}" stroke-opacity="0.22" stroke-width="2"/>
      <path d="M0 222 Q 75 178 150 222 T 300 222" fill="none" stroke="${p.accent}" stroke-opacity="0.14" stroke-width="2"/>
    `;
  } else if (p.motif === 'horizon') {
    pattern = `
      <line x1="36" y1="168" x2="264" y2="168" stroke="${p.accent}" stroke-opacity="0.35" stroke-width="2"/>
      <circle cx="150" cy="148" r="46" fill="${p.accent}" fill-opacity="0.14"/>
      <line x1="68" y1="190" x2="232" y2="190" stroke="${p.accent}" stroke-opacity="0.2" stroke-width="1.5"/>
    `;
  } else {
    pattern = `
      <rect x="78" y="78" width="144" height="144" rx="18" fill="none" stroke="${p.accent}" stroke-opacity="0.2" stroke-width="1.5"/>
      <rect x="108" y="108" width="84" height="84" rx="12" fill="none" stroke="${p.accent}" stroke-opacity="0.28" stroke-width="1.5"/>
      <rect x="134" y="134" width="32" height="32" rx="6" fill="${p.accent}" fill-opacity="0.25"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.from}"/>
        <stop offset="52%" stop-color="${p.via}"/>
        <stop offset="100%" stop-color="${p.to}"/>
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="url(#g)"/>
    ${pattern}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
