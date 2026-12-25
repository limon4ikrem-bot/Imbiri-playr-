import type {StreamProvider, TrackItem, WaveFilters, WaveTasteProfile} from '../types';
import {pickPresetForSeed} from './covers';
import {hasCyrillic, transliterateRuToLatin} from './translit';

const AUDIUS_BASE = 'https://api.audius.co/v1';
const OPENVERSE_BASE = 'https://api.openverse.org/v1/audio/';
const ITUNES_BASE = 'https://itunes.apple.com/search';
const ARCHIVE_SEARCH_BASE = 'https://archive.org/advancedsearch.php';
const ARCHIVE_META_BASE = 'https://archive.org/metadata';
const RADIO_BROWSER_BASE = 'https://de1.api.radio-browser.info/json/stations/search';
const APP_NAME = 'imbiri';

interface AudiusTrack {
  id: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  tags?: string | null;
  description?: string | null;
  is_stream_gated?: boolean;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  } | null;
  user?: {
    name?: string;
    handle?: string;
  };
}

interface OpenverseAudio {
  id: string;
  title?: string;
  creator?: string;
  duration?: number; // milliseconds
  url?: string;
  thumbnail?: string | null;
  license?: string;
  license_url?: string;
  source?: string;
  genres?: string[];
  tags?: Array<{name?: string}>;
}

interface ItunesTrack {
  trackId: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  primaryGenreName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
}

function mapAudiusTrack(t: AudiusTrack): TrackItem | null {
  if (!t || !t.id || t.is_stream_gated) return null;
  const title = (t.title || '').trim();
  const artist = (t.user?.name || t.user?.handle || 'Неизвестный исполнитель').trim();
  if (!title) return null;
  const duration = Number.isFinite(t.duration) && (t.duration ?? 0) > 0 ? Number(t.duration) : 0;
  // Skip ultra-short sound snippets (< 45s) so every result is a real full-length track
  if (duration > 0 && duration < 45) return null;

  const coverUrl =
    t.artwork?.['480x480'] || t.artwork?.['1000x1000'] || t.artwork?.['150x150'] || null;

  const tags = t.tags
    ? t.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
    : undefined;

  if (
    hasAiTrackMarker({
      title,
      artist,
      album: t.genre,
      genre: t.genre,
      mood: t.mood,
      tags,
      description: t.description,
    })
  ) {
    return null;
  }

  return {
    id: `aud-${t.id}`,
    title,
    artist,
    album: t.genre || 'Audius',
    duration,
    size: 0,
    mimeType: 'audio/mpeg',
    fileName: `${artist} - ${title}.mp3`,
    addedAt: Date.now(),
    favorite: false,
    coverPreset: pickPresetForSeed(`${title}-${artist}`),
    source: 'stream',
    streamProvider: 'audius',
    streamUrl: `${AUDIUS_BASE}/tracks/${encodeURIComponent(t.id)}/stream?app_name=${APP_NAME}`,
    externalCoverUrl: coverUrl,
    coverUrl,
    hasCustomCover: false,
    genre: t.genre || undefined,
    mood: t.mood || undefined,
    tags,
    isPreview: false,
  };
}

function formatLicenseLabel(code?: string): string | undefined {
  if (!code) return undefined;
  const upper = code.toUpperCase();
  if (upper === 'CC0' || upper === 'PDM') return upper;
  return `CC ${upper}`;
}

function mapOpenverseTrack(t: OpenverseAudio): TrackItem | null {
  if (!t || !t.id || !t.url || !t.title) return null;
  const durationSec = Number.isFinite(t.duration) ? Math.round((t.duration ?? 0) / 1000) : 0;
  // Strictly skip short sound effects / 30s clips
  if (durationSec < 45) return null;

  const title = t.title.trim();
  const artist = (t.creator || 'Неизвестный автор').trim();
  const genre = Array.isArray(t.genres) && t.genres.length > 0 ? t.genres[0] : undefined;
  const coverUrl = t.thumbnail || null;

  const tags = Array.isArray(t.tags)
    ? t.tags
        .map((tag) => (tag?.name || '').trim())
        .filter(Boolean)
    : undefined;
  const album = t.source === 'jamendo' ? 'Jamendo · CC' : 'Creative Commons';

  if (hasAiTrackMarker({title, artist, album, genre, tags})) {
    return null;
  }

  return {
    id: `ov-${t.id}`,
    title,
    artist,
    album,
    duration: durationSec,
    size: 0,
    mimeType: 'audio/mpeg',
    fileName: `${artist} - ${title}.mp3`,
    addedAt: Date.now(),
    favorite: false,
    coverPreset: pickPresetForSeed(`${title}-${artist}`),
    source: 'stream',
    streamProvider: 'openverse',
    streamUrl: t.url,
    externalCoverUrl: coverUrl,
    coverUrl,
    hasCustomCover: false,
    genre,
    tags,
    license: formatLicenseLabel(t.license),
    licenseUrl: t.license_url,
    isPreview: false,
  };
}

function mapItunesTrack(t: ItunesTrack): TrackItem | null {
  if (!t || !t.trackId || !t.previewUrl || !t.trackName) return null;
  const title = t.trackName.trim();
  const artist = (t.artistName || 'Неизвестный исполнитель').trim();
  const coverUrl = t.artworkUrl100
    ? t.artworkUrl100.replace('100x100bb', '600x600bb')
    : null;

  return {
    id: `itu-${t.trackId}`,
    title,
    artist,
    album: t.collectionName || 'iTunes',
    duration: 30,
    size: 0,
    mimeType: 'audio/mp4',
    fileName: `${artist} - ${title}.m4a`,
    addedAt: Date.now(),
    favorite: false,
    coverPreset: pickPresetForSeed(`${title}-${artist}`),
    source: 'stream',
    streamProvider: 'itunes',
    streamUrl: t.previewUrl,
    externalCoverUrl: coverUrl,
    coverUrl,
    hasCustomCover: false,
    genre: t.primaryGenreName || undefined,
    license: 'Превью 30 с',
    isPreview: true,
  };
}

async function searchAudiusRaw(query: string, limit = 24): Promise<TrackItem[]> {
  const url = `${AUDIUS_BASE}/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=${APP_NAME}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Audius search failed');
  const json = (await res.json()) as {data?: AudiusTrack[]};
  return (json.data ?? []).map(mapAudiusTrack).filter((t): t is TrackItem => Boolean(t));
}

export async function searchAudius(query: string, limit = 24): Promise<TrackItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  if (!hasCyrillic(trimmed)) {
    return searchAudiusRaw(trimmed, limit);
  }
  // Audius barely indexes Cyrillic; query both original and Latin transliteration
  const latin = transliterateRuToLatin(trimmed);
  const settled = await Promise.allSettled([
    searchAudiusRaw(trimmed, limit),
    searchAudiusRaw(latin, limit),
  ]);
  const merged = new Map<string, TrackItem>();
  for (const r of settled) {
    if (r.status === 'fulfilled') {
      r.value.forEach((t) => merged.set(t.id, t));
    }
  }
  if (merged.size === 0 && settled.every((r) => r.status === 'rejected')) {
    throw new Error('Audius search failed');
  }
  return Array.from(merged.values());
}

export async function searchOpenverse(query: string, limit = 20): Promise<TrackItem[]> {
  const params = new URLSearchParams({
    q: query,
    category: 'music',
    page_size: String(limit),
    length: 'medium',
  });
  // First fetch medium tracks (full song length); fallback without length filter if few results
  const url = `${OPENVERSE_BASE}?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Openverse search failed');
  const json = (await res.json()) as {results?: OpenverseAudio[]};
  const primary = (json.results ?? [])
    .map(mapOpenverseTrack)
    .filter((t): t is TrackItem => Boolean(t));

  if (primary.length >= 4) {
    return primary;
  }

  const fallbackParams = new URLSearchParams({
    q: query,
    category: 'music',
    page_size: String(limit),
  });
  const fbRes = await fetch(`${OPENVERSE_BASE}?${fallbackParams.toString()}`);
  if (!fbRes.ok) return primary;
  const fbJson = (await fbRes.json()) as {results?: OpenverseAudio[]};
  const merged = new Map<string, TrackItem>();
  primary.forEach((t) => merged.set(t.id, t));
  (fbJson.results ?? [])
    .map(mapOpenverseTrack)
    .filter((t): t is TrackItem => Boolean(t))
    .forEach((t) => {
      if (!merged.has(t.id)) merged.set(t.id, t);
    });
  return Array.from(merged.values());
}

export async function searchItunes(query: string, limit = 20): Promise<TrackItem[]> {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    limit: String(limit),
  });
  const res = await fetch(`${ITUNES_BASE}?${params.toString()}`);
  if (!res.ok) throw new Error('iTunes search failed');
  const json = (await res.json()) as {results?: ItunesTrack[]};
  return (json.results ?? []).map(mapItunesTrack).filter((t): t is TrackItem => Boolean(t));
}

interface ArchiveDoc {
  identifier: string;
  title?: string;
  creator?: string | string[];
  licenseurl?: string;
}

interface ArchiveFile {
  name?: string;
  format?: string;
  title?: string;
  length?: string;
}

function parseArchiveLength(length?: string): number {
  if (!length) return 0;
  if (/^\d+(\.\d+)?$/.test(length.trim())) {
    return Math.round(Number(length));
  }
  const parts = length.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatArchiveLicense(url?: string): string {
  if (!url) return 'Archive.org';
  const m = url.match(/licenses\/([a-z-]+)\//i);
  if (m) return `CC ${m[1].toUpperCase()}`;
  if (/publicdomain/i.test(url)) return 'CC0 / Public Domain';
  return 'Open License';
}

export async function searchArchive(query: string, limit = 6): Promise<TrackItem[]> {
  const rawSafe = query.replace(/[()"]/g, ' ').trim();
  if (!rawSafe) return [];
  const latin = hasCyrillic(rawSafe) ? transliterateRuToLatin(rawSafe) : '';
  const safeQuery = latin ? `${rawSafe} OR ${latin}` : rawSafe;
  const qExpr = `mediatype:audio AND (collection:opensource_audio OR collection:netlabels OR collection:jamendo OR collection:audio_music) AND (${safeQuery})`;
  const params = new URLSearchParams({
    q: qExpr,
    'fl[]': 'identifier',
    rows: String(Math.min(limit, 8)),
    output: 'json',
  });
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.append('fl[]', 'licenseurl');

  const res = await fetch(`${ARCHIVE_SEARCH_BASE}?${params.toString()}`);
  if (!res.ok) throw new Error('Archive.org search failed');
  const json = (await res.json()) as {response?: {docs?: ArchiveDoc[]}};
  const docs = (json.response?.docs ?? []).slice(0, limit);

  const resolved = await Promise.allSettled(
    docs.map(async (doc): Promise<TrackItem | null> => {
      const metaRes = await fetch(`${ARCHIVE_META_BASE}/${encodeURIComponent(doc.identifier)}`);
      if (!metaRes.ok) return null;
      const meta = (await metaRes.json()) as {
        files?: ArchiveFile[];
        metadata?: {
          subject?: string | string[];
          language?: string | string[];
          description?: string | string[];
        };
      };
      const files = meta.files ?? [];
      const mp3 = files.find((f) => {
        if (!f.name || !f.name.toLowerCase().endsWith('.mp3')) return false;
        const dur = parseArchiveLength(f.length);
        return dur === 0 || (dur >= 45 && dur <= 900);
      });
      if (!mp3 || !mp3.name) return null;

      const rawTitle = (mp3.title || doc.title || mp3.name.replace(/\.mp3$/i, '')).trim();
      const artist = (Array.isArray(doc.creator) ? doc.creator[0] : doc.creator || 'Archive.org').trim();
      const duration = parseArchiveLength(mp3.length);
      const streamUrl = `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${mp3.name
        .split('/')
        .map(encodeURIComponent)
        .join('/')}`;
      const coverUrl = `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`;
      const rawSubject = meta.metadata?.subject;
      const tags = Array.isArray(rawSubject)
        ? rawSubject.map((s) => String(s).trim()).filter(Boolean)
        : typeof rawSubject === 'string'
          ? rawSubject
              .split(/[,;]/)
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined;
      const rawLang = meta.metadata?.language;
      const language = Array.isArray(rawLang)
        ? rawLang.map((l) => String(l).trim()).filter(Boolean).join(', ')
        : typeof rawLang === 'string'
          ? rawLang.trim()
          : undefined;
      const rawDesc = meta.metadata?.description;
      const description = Array.isArray(rawDesc) ? rawDesc.join(' ') : rawDesc;

      if (hasAiTrackMarker({title: rawTitle, artist, tags, description})) {
        return null;
      }

      return {
        id: `arc-${doc.identifier}`,
        title: rawTitle,
        artist,
        album: 'Archive.org · CC',
        duration,
        size: 0,
        mimeType: 'audio/mpeg',
        fileName: `${artist} - ${rawTitle}.mp3`,
        addedAt: Date.now(),
        favorite: false,
        coverPreset: pickPresetForSeed(`${rawTitle}-${artist}`),
        source: 'stream',
        streamProvider: 'archive',
        streamUrl,
        externalCoverUrl: coverUrl,
        coverUrl,
        hasCustomCover: false,
        tags,
        language,
        license: formatArchiveLicense(doc.licenseurl),
        licenseUrl: doc.licenseurl,
        isPreview: false,
      };
    }),
  );

  return resolved
    .filter((r): r is PromiseFulfilledResult<TrackItem | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((t): t is TrackItem => Boolean(t));
}

interface DeezerTrack {
  id: number;
  title?: string;
  duration?: number;
  preview?: string;
  artist?: {name?: string};
  album?: {title?: string; cover_big?: string; cover_medium?: string; cover?: string};
}

export async function searchDeezer(query: string, limit = 16): Promise<TrackItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url = `/api/deezer/search?q=${encodeURIComponent(trimmed)}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Deezer search failed');
  const json = (await res.json()) as {data?: DeezerTrack[]};
  return (json.data ?? [])
    .filter((t) => t && t.id && t.preview && t.title)
    .map((t): TrackItem => {
      const title = (t.title || '').trim();
      const artist = (t.artist?.name || 'Неизвестный исполнитель').trim();
      const coverUrl = t.album?.cover_big || t.album?.cover_medium || t.album?.cover || null;
      return {
        id: `dz-${t.id}`,
        title,
        artist,
        album: t.album?.title || 'Deezer',
        duration: 30,
        size: 0,
        mimeType: 'audio/mpeg',
        fileName: `${artist} - ${title}.mp3`,
        addedAt: Date.now(),
        favorite: false,
        coverPreset: pickPresetForSeed(`${title}-${artist}`),
        source: 'stream',
        streamProvider: 'deezer',
        streamUrl: t.preview,
        externalCoverUrl: coverUrl,
        coverUrl,
        hasCustomCover: false,
        license: 'Deezer · 30 с',
        isPreview: true,
      };
    });
}

interface CcMixterFile {
  download_url?: string;
  file_format_info?: {
    mime_type?: string;
    ps?: string;
  };
}

interface CcMixterItem {
  upload_id?: number;
  upload_name?: string;
  upload_tags?: string;
  user_real_name?: string;
  user_name?: string;
  license_name?: string;
  license_url?: string;
  files?: CcMixterFile[];
}

export async function searchCcMixter(query: string, limit = 14): Promise<TrackItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const effectiveQuery = hasCyrillic(trimmed) ? transliterateRuToLatin(trimmed) : trimmed;
  const url = `/api/ccmixter/search?q=${encodeURIComponent(effectiveQuery)}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('ccMixter search failed');
  const json = (await res.json()) as CcMixterItem[];
  if (!Array.isArray(json)) return [];

  const tracks: TrackItem[] = [];
  for (const item of json) {
    const mp3File = item.files?.find(
      (f) => f.download_url && (f.file_format_info?.mime_type?.includes('mpeg') || /\.mp3$/i.test(f.download_url)),
    );
    if (!mp3File?.download_url || !item.upload_id) continue;
    const title = (item.upload_name || '').replace(/_+/g, ' ').trim();
    const artist = (item.user_real_name || item.user_name || 'ccMixter').trim();
    if (!title) continue;
    const duration = parseArchiveLength(mp3File.file_format_info?.ps);
    const tags = item.upload_tags
      ? item.upload_tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : undefined;
    if (hasAiTrackMarker({title, artist, album: 'ccMixter · CC', tags})) {
      continue;
    }
    tracks.push({
      id: `ccm-${item.upload_id}`,
      title,
      artist,
      album: 'ccMixter · CC',
      duration,
      size: 0,
      mimeType: 'audio/mpeg',
      fileName: `${artist} - ${title}.mp3`,
      addedAt: Date.now(),
      favorite: false,
      coverPreset: pickPresetForSeed(`${title}-${artist}`),
      source: 'stream',
      streamProvider: 'ccmixter',
      streamUrl: mp3File.download_url,
      externalCoverUrl: null,
      coverUrl: null,
      hasCustomCover: false,
      tags,
      license: item.license_name ? `CC · ${item.license_name}` : 'Creative Commons',
      licenseUrl: item.license_url,
      isPreview: false,
    });
  }
  return tracks;
}

interface RadioStation {
  stationuuid: string;
  name?: string;
  url_resolved?: string;
  url?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  bitrate?: number;
}

export async function searchRadioBrowser(query: string, limit = 12): Promise<TrackItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({
    name: trimmed,
    limit: String(limit),
    hidebroken: 'true',
    order: 'clickcount',
    reverse: 'true',
  });
  const res = await fetch(`${RADIO_BROWSER_BASE}?${params.toString()}`);
  if (!res.ok) throw new Error('Radio Browser search failed');
  const json = (await res.json()) as RadioStation[];
  if (!Array.isArray(json)) return [];

  return json
    .filter((s) => s.stationuuid && (s.url_resolved || s.url))
    .map((s): TrackItem => {
      const streamUrl = (s.url_resolved || s.url || '').trim();
      const title = (s.name || 'Онлайн-радио').trim();
      const artist = s.country ? `Радио · ${s.country}` : 'Онлайн-радио';
      const coverUrl = s.favicon && /^https?:\/\//i.test(s.favicon) ? s.favicon : null;
      return {
        id: `rb-${s.stationuuid}`,
        title,
        artist,
        album: s.tags ? s.tags.split(',').slice(0, 2).join(', ') : 'Live Stream',
        duration: 0,
        size: 0,
        mimeType: 'audio/mpeg',
        fileName: `${title}.mp3`,
        addedAt: Date.now(),
        favorite: false,
        coverPreset: pickPresetForSeed(`${title}-${artist}`),
        source: 'stream',
        streamProvider: 'radio',
        streamUrl,
        externalCoverUrl: coverUrl,
        coverUrl,
        hasCustomCover: false,
        license: s.bitrate ? `Live · ${s.bitrate} kbps` : 'Live Radio',
        isPreview: false,
      };
    });
}

export interface ServiceCheckResult {
  id: string;
  name: string;
  note: string;
  ok: boolean;
  status: number;
  latencyMs: number;
}

export interface NetCheckResponse {
  ok: boolean;
  browserOnline: boolean;
  checkedAt: number;
  services: ServiceCheckResult[];
  soundcloudNote: string;
}

export async function checkNetworkSources(): Promise<NetCheckResponse> {
  const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  try {
    const res = await fetch('/api/netcheck', {signal: AbortSignal.timeout(9000)});
    if (res.ok) {
      const json = (await res.json()) as {
        ok: boolean;
        checkedAt: number;
        services: ServiceCheckResult[];
        soundcloudNote: string;
      };
      return {
        ...json,
        browserOnline,
      };
    }
  } catch {
    // Fallback to direct browser probes (e.g. standalone Electron file://)
  }

  const directChecks = [
    {
      id: 'audius',
      name: 'Audius',
      note: 'Полные треки',
      url: `${AUDIUS_BASE}/tracks/search?query=lofi&limit=1&app_name=${APP_NAME}`,
    },
    {
      id: 'openverse',
      name: 'Openverse / Jamendo CC',
      note: 'Полные CC-треки',
      url: `${OPENVERSE_BASE}?q=lofi&category=music&page_size=1`,
    },
    {
      id: 'archive',
      name: 'Archive.org',
      note: 'Открытый архив',
      url: `${ARCHIVE_SEARCH_BASE}?q=mediatype:audio&rows=1&output=json`,
    },
    {
      id: 'itunes',
      name: 'iTunes',
      note: 'Офиц. превью 30 с',
      url: `${ITUNES_BASE}?term=lofi&media=music&entity=song&limit=1`,
    },
    {
      id: 'radio',
      name: 'Radio Browser',
      note: 'Онлайн-радиостанции',
      url: `${RADIO_BROWSER_BASE}?name=lofi&limit=1&hidebroken=true`,
    },
  ];

  const services = await Promise.all(
    directChecks.map(async (c): Promise<ServiceCheckResult> => {
      const t0 = Date.now();
      try {
        const r = await fetch(c.url, {signal: AbortSignal.timeout(5500)});
        return {
          id: c.id,
          name: c.name,
          note: c.note,
          ok: r.ok,
          status: r.status,
          latencyMs: Date.now() - t0,
        };
      } catch {
        return {
          id: c.id,
          name: c.name,
          note: c.note,
          ok: false,
          status: 0,
          latencyMs: Date.now() - t0,
        };
      }
    }),
  );

  return {
    ok: services.some((s) => s.ok),
    browserOnline,
    checkedAt: Date.now(),
    services,
    soundcloudNote: 'SoundCloud требует официальный API-ключ/OAuth (без него возвращает 401).',
  };
}

function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function extractTitleHint(query: string): string | null {
  const dashSplit = query.split(/\s+[-—–]\s+/);
  if (dashSplit.length >= 2) {
    const right = dashSplit.slice(1).join(' ').trim();
    if (right.length >= 3 && normalizeKey(right) !== normalizeKey(query)) {
      return right;
    }
  }
  const words = query.split(/\s+/).filter(Boolean);
  if (words.length >= 3) {
    // Take trailing 2 words as a relaxed title/phrase similarity query
    const tail = words.slice(Math.max(1, words.length - 2)).join(' ');
    if (tail.length >= 4 && normalizeKey(tail) !== normalizeKey(query)) {
      return tail;
    }
  }
  return null;
}

function isCoverOrRemix(track: TrackItem): boolean {
  return /\b(cover|remix|remake|acoustic|live|tribute|version|rework|slowed|sped\s?up|instrumental|кавер|ремикс|акустика|минус)\b/i.test(
    `${track.title} ${track.album}`,
  );
}

function scoreSearchRelevance(track: TrackItem, rawQuery: string): number {
  const qNorm = normalizeKey(rawQuery);
  const qWords = qNorm.split(' ').filter((w) => w.length >= 2);
  const titleNorm = normalizeKey(track.title);
  const artistNorm = normalizeKey(track.artist);
  const combinedNorm = `${artistNorm} ${titleNorm}`;

  let score = 0;

  // Exact or strong match in title/artist first
  if (titleNorm === qNorm || artistNorm === qNorm) score += 120;
  else if (combinedNorm === qNorm) score += 110;
  else if (titleNorm.includes(qNorm)) score += 75;
  else if (artistNorm.includes(qNorm)) score += 60;

  // Word overlap bonus for similar titles
  if (qWords.length > 0) {
    let matched = 0;
    for (const w of qWords) {
      if (titleNorm.includes(w)) {
        matched += 1.2;
      } else if (artistNorm.includes(w)) {
        matched += 0.9;
      }
    }
    score += Math.round((matched / qWords.length) * 45);
  }

  // Slight preference for full-length tracks over 30s previews when relevance ties
  if (!track.isPreview) score += 8;

  // Keep covers/remixes right behind exact originals
  if (isCoverOrRemix(track)) score -= 6;

  return score;
}

function deduplicateSearchResults(tracks: TrackItem[]): TrackItem[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: TrackItem[] = [];

  for (const t of tracks) {
    if (seenIds.has(t.id)) continue;
    // Include artist + full normalized title + preview flag so covers, remixes, and
    // different performers with the same song title are all preserved!
    const key = `${normalizeKey(t.artist)}::${normalizeKey(t.title)}::${t.isPreview ? 'p' : 'f'}`;
    if (seenKeys.has(key)) continue;
    seenIds.add(t.id);
    seenKeys.add(key);
    out.push(t);
  }
  return out;
}

function interleaveGroups(groups: TrackItem[][]): TrackItem[] {
  const out: TrackItem[] = [];
  const maxLen = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < maxLen; i++) {
    for (const g of groups) {
      if (i < g.length) out.push(g[i]);
    }
  }
  return out;
}

export async function searchOnlineTracks(
  query: string,
  providerFilter: 'all' | StreamProvider = 'all',
  includeRelated = true,
): Promise<TrackItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const titleHint = includeRelated ? extractTitleHint(trimmed) : null;
  const alreadyHasVariantWord =
    /\b(cover|remix|acoustic|instrumental|кавер|ремикс)\b/i.test(trimmed);

  const runForProvider = async (
    provider: StreamProvider,
    limit: number,
  ): Promise<TrackItem[]> => {
    const fn =
      provider === 'audius'
        ? searchAudius
        : provider === 'openverse'
          ? searchOpenverse
          : provider === 'itunes'
            ? searchItunes
            : provider === 'deezer'
              ? searchDeezer
              : provider === 'ccmixter'
                ? searchCcMixter
                : provider === 'radio'
                  ? searchRadioBrowser
                  : searchArchive;

    const tasks: Promise<TrackItem[]>[] = [fn(trimmed, limit)];

    if (includeRelated && provider !== 'radio') {
      const relatedLimit = Math.max(4, Math.round(limit * 0.65));
      if (!alreadyHasVariantWord && provider !== 'archive' && provider !== 'ccmixter') {
        tasks.push(fn(`${trimmed} cover`, relatedLimit));
        if (provider === 'audius' || provider === 'itunes' || provider === 'deezer') {
          tasks.push(fn(`${trimmed} remix`, Math.max(4, Math.round(limit * 0.5))));
        }
      }
      if (titleHint && provider !== 'archive') {
        tasks.push(fn(titleHint, relatedLimit));
      }
    }

    const settled = await Promise.allSettled(tasks);
    const fulfilledGroups = settled
      .filter((r): r is PromiseFulfilledResult<TrackItem[]> => r.status === 'fulfilled')
      .map((r) => r.value);

    if (fulfilledGroups.length === 0) {
      throw new Error(`${provider} search failed`);
    }

    return deduplicateSearchResults(interleaveGroups(fulfilledGroups));
  };

  if (
    providerFilter === 'audius' ||
    providerFilter === 'openverse' ||
    providerFilter === 'itunes' ||
    providerFilter === 'archive' ||
    providerFilter === 'deezer' ||
    providerFilter === 'ccmixter' ||
    providerFilter === 'radio'
  ) {
    const singleLimit = providerFilter === 'archive' ? 8 : providerFilter === 'radio' ? 20 : 24;
    const raw = await runForProvider(providerFilter, singleLimit);
    return includeRelated && providerFilter !== 'radio'
      ? raw
          .filter((t) => !isAiGeneratedTrack(t))
          .sort((a, b) => scoreSearchRelevance(b, trimmed) - scoreSearchRelevance(a, trimmed))
      : raw.filter((t) => !isAiGeneratedTrack(t));
  }

  const allSettled = await Promise.allSettled([
    runForProvider('audius', 12),
    runForProvider('deezer', 12),
    runForProvider('itunes', 10),
    runForProvider('openverse', 10),
    runForProvider('ccmixter', 10),
    runForProvider('archive', 5),
    runForProvider('radio', 6),
  ]);

  const groups = allSettled.map((r) => (r.status === 'fulfilled' ? r.value : []));

  if (allSettled.every((r) => r.status === 'rejected')) {
    throw new Error('Не удалось связаться с серверами поиска');
  }

  const combined = deduplicateSearchResults(interleaveGroups(groups)).filter(
    (t) => !isAiGeneratedTrack(t),
  );

  // Rank exact matches first, then covers, remixes, and similar titles
  return combined.sort(
    (a, b) => scoreSearchRelevance(b, trimmed) - scoreSearchRelevance(a, trimmed),
  );
}

export async function fetchTrendingAudius(genre?: string, limit = 30): Promise<TrackItem[]> {
  const params = new URLSearchParams({
    app_name: APP_NAME,
    limit: String(limit),
    time: Math.random() > 0.5 ? 'week' : 'month',
  });
  if (genre && genre !== 'any' && genre !== 'Lo-Fi') {
    params.set('genre', genre);
  }
  const url = `${AUDIUS_BASE}/tracks/trending?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Audius trending failed');
  const json = (await res.json()) as {data?: AudiusTrack[]};
  return (json.data ?? []).map(mapAudiusTrack).filter((t): t is TrackItem => Boolean(t));
}

const MOOD_QUERIES: Record<WaveFilters['mood'], string[]> = {
  any: ['chill electronic', 'indie vibe', 'synthwave', 'night drive'],
  happy: ['upbeat pop', 'feel good dance', 'summer house', 'funk groove'],
  chill: ['lofi chill', 'ambient sleep', 'downtempo', 'soft piano'],
  sad: ['sad indie', 'melancholic', 'acoustic emotional', 'dark ambient'],
  energetic: ['phonk', 'drum and bass', 'workout electronic', 'rock anthem'],
};

const CHARACTER_QUERIES: Partial<Record<WaveFilters['character'], string[]>> = {
  calm: ['ambient chill', 'lofi beats', 'peaceful acoustic'],
  energetic: ['bass house', 'cyberpunk synth', 'high energy'],
};

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const WAVE_MIN_DURATION_SEC = 40;
export const WAVE_MAX_DURATION_SEC = 360;

const BLOCKED_WAVE_PATTERNS: RegExp[] = [
  /\bbest\s+(?:russian|music|songs|hits|mix|of\s+russian)\b/i,
  /\brussian\s+(?:music|songs|hits|mix|compilation|playlist|beats\s+mix)\b/i,
  /\b(?:top\s*\d+|megamix|mega\s+mix|non-?stop|full\s+album|compilation|playlist|ringtone|sound\s*effects?|sfx|test\s+audio|podcast|audiobook|interview)\b/i,
  /(?:\bay\b[\s,!-]*){2,}/i,
  /(?:\bай\b[\s,!-]*){2,}/i,
  /(?:лучш(?:ая|ие|ий)\s+(?:русск\w+|музык\w+|песн\w+|хит\w+)|русск\w*\s+хит\w*|сборник|нон-?стоп|мега-?микс|аудиокниг\w*|подкаст|рингтон)/i,
  /\b(?:hardbass\s+compilation|slav\s+music|blyat|cyka|meme\s+song|earrape|bass\s+boosted\s+meme)\b/i,
];

const AI_TRACK_PATTERNS: RegExp[] = [
  /\b(?:suno(?:\s*ai)?|udio(?:\s*ai)?|boomy|riffusion|aiva|mubert|soundraw|beatoven|musicgen|audiocraft|stable\s*audio|lyria|sonauto|amper\s*music|loudly\s*ai|jukebox\s*ai|elevenlabs\s*music|chatgpt\s+song|midjourney\s+music|gemini\s+music)\b/i,
  /\b(?:ai[-_\s]?(?:generated|music|song|track|cover|remix|vocal|voice|beat|album|artist|band|composer|version)|generated\s+(?:by|with)\s+(?:ai|suno|udio|boomy|riffusion)|made\s+(?:by|with)\s+(?:ai|suno|udio|boomy|riffusion)|created\s+(?:by|with)\s+(?:ai|suno|udio|boomy|riffusion)|a\.i\.\s*(?:music|song|track|cover|remix|generated|made|vocal)|artificial\s+intelligence\s+music|neural\s+(?:network\s+)?(?:music|track|song)|neuro\s*(?:track|music|song|cover))\b/i,
  /(?:\((?:ai|a\.i\.|ии|нейро|нейросеть|suno|udio)\)|\[(?:ai|a\.i\.|ии|нейро|нейросеть|suno|udio)\]|#(?:ai|suno|sunoai|udio|udioai|aimusic|aisong|aitrack|aicover|ии|нейро|нейросеть|нейротрек)(?=$|[\s,;/|()[\]#_-]))/i,
  /(?:нейро\s*(?:трек\w*|музык\w*|песн\w*|кавер\w*|ремикс\w*|бит\w*|вокал\w*|сет\w*|артист\w*|групп\w*|альбом\w*)|нейросет\w*|сгенерирован\w*\s+(?:ии|нейросет\w*|ai)|создан\w*\s+(?:ии|нейросет\w*|ai)|сделан\w*\s+(?:ии|нейросет\w*|ai)|(?:^|[\s,;/|()[\]#_-])(?:суно|удио)(?:$|[\s,;/|()[\]#_-]))/i,
];

const AI_TAG_REGEX =
  /^(?:ai|a\.i\.|ai-music|aimusic|aisong|aitrack|aicover|ai-generated|aigenerated|suno|sunoai|udio|udioai|boomy|riffusion|musicgen|neurotrack|neurosounds|ии|нейро|нейросеть|нейротрек|нейромузыка|нейрокавер)$/i;

function hasAiTrackMarker(meta: {
  title?: string | null;
  artist?: string | null;
  album?: string | null;
  genre?: string | null;
  mood?: string | null;
  fileName?: string | null;
  tags?: string[] | null;
  description?: string | null;
}): boolean {
  const text = [
    meta.title,
    meta.artist,
    meta.album,
    meta.genre,
    meta.mood,
    meta.fileName,
    meta.description,
    meta.tags?.join(' '),
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text && AI_TRACK_PATTERNS.some((re) => re.test(text))) {
    return true;
  }
  if (meta.tags && meta.tags.some((tag) => AI_TAG_REGEX.test(tag.trim()))) {
    return true;
  }
  return false;
}

export function isAiGeneratedTrack(track: TrackItem): boolean {
  if (!track) return false;
  return hasAiTrackMarker({
    title: track.title,
    artist: track.artist,
    album: track.album,
    genre: track.genre,
    mood: track.mood,
    fileName: track.fileName,
    tags: track.tags,
  });
}

export function isBlockedWaveTrack(track: TrackItem): boolean {
  if (!track) return true;
  if (isAiGeneratedTrack(track)) return true;
  const hay = `${track.title || ''} ${track.artist || ''} ${track.album || ''}`
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!hay) return true;
  return BLOCKED_WAVE_PATTERNS.some((re) => re.test(hay));
}

export function isEligibleWaveTrack(track: TrackItem): boolean {
  if (!track) return false;
  if (track.streamProvider === 'radio') return false;
  if (track.isPreview) return false;
  if (isBlockedWaveTrack(track)) return false;
  if (typeof track.duration !== 'number' || !Number.isFinite(track.duration)) return false;
  return track.duration >= WAVE_MIN_DURATION_SEC && track.duration <= WAVE_MAX_DURATION_SEC;
}

function scoreTrackForTaste(track: TrackItem, taste: WaveTasteProfile): number {
  let score = Math.random() * 1.6;
  if (track.genre && taste.likedGenres[track.genre]) {
    score += taste.likedGenres[track.genre] * 2;
  }
  if (taste.likedArtists[track.artist]) {
    score += taste.likedArtists[track.artist] * 3;
  }
  if (taste.dislikedArtists[track.artist]) {
    score -= taste.dislikedArtists[track.artist] * 4;
  }
  // Prefer sweet-spot tracks (1:30 to 4:45) inside the strict 40s–6:00 window
  if (track.duration >= 90 && track.duration <= 285) {
    score += 1.6;
  }
  return score;
}

const RUSSIAN_META_REGEX =
  /(?:^|[\s,;/|()[\]#_-])(ru|rus|russian|russkiy|рус|русск\w*|russia)(?:$|[\s,;/|()[\]#_-])/i;

const RUSSIAN_WAVE_QUERIES: Record<WaveFilters['mood'], string[]> = {
  any: ['русский рок', 'russian post punk', 'русский инди', 'sovietwave', 'russian synthwave', 'русский рэп'],
  happy: ['русский поп', 'russian dance', 'русская электроника', 'russian indie pop'],
  chill: ['русский инди', 'русский lofi', 'sovietwave', 'русская акустика'],
  sad: ['russian post punk', 'русский рок', 'русский инди', 'sovietwave'],
  energetic: ['русский рэп', 'russian phonk', 'русский рок', 'russian rap'],
};

export function isRussianTrack(track: TrackItem): boolean {
  if (!track) return false;
  if (
    hasCyrillic(track.title) ||
    hasCyrillic(track.artist) ||
    hasCyrillic(track.album || '') ||
    hasCyrillic(track.fileName || '') ||
    hasCyrillic(track.genre || '') ||
    hasCyrillic(track.mood || '')
  ) {
    return true;
  }
  if (track.language && RUSSIAN_META_REGEX.test(track.language)) {
    return true;
  }
  if (track.tags && track.tags.some((tag) => hasCyrillic(tag) || RUSSIAN_META_REGEX.test(tag))) {
    return true;
  }
  if (
    (track.genre && RUSSIAN_META_REGEX.test(track.genre)) ||
    (track.mood && RUSSIAN_META_REGEX.test(track.mood)) ||
    (track.album && RUSSIAN_META_REGEX.test(track.album)) ||
    RUSSIAN_META_REGEX.test(track.title) ||
    RUSSIAN_META_REGEX.test(track.artist)
  ) {
    return true;
  }
  return false;
}

export async function fetchWaveBatch(
  filters: WaveFilters,
  taste: WaveTasteProfile,
  excludeIds: Set<string>,
): Promise<TrackItem[]> {
  const tasks: Promise<TrackItem[]>[] = [];
  const onlyRussian = Boolean(filters.onlyRussian);
  const matchesFilter = (track: TrackItem) =>
    isEligibleWaveTrack(track) && (!onlyRussian || isRussianTrack(track));

  const topGenre = Object.entries(taste.likedGenres).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topArtist = Object.entries(taste.likedArtists).sort((a, b) => b[1] - a[1])[0]?.[0];
  const anyPool = onlyRussian ? RUSSIAN_WAVE_QUERIES.any : MOOD_QUERIES.any;
  const anyPick = anyPool[Math.floor(Math.random() * anyPool.length)];

  if (onlyRussian) {
    const ruMoodList = RUSSIAN_WAVE_QUERIES[filters.mood] ?? RUSSIAN_WAVE_QUERIES.any;
    const ruPick = ruMoodList[Math.floor(Math.random() * ruMoodList.length)];
    const genreSuffix =
      filters.genre !== 'any' ? ` ${filters.genre === 'Hip-Hop/Rap' ? 'rap' : filters.genre.toLowerCase()}` : '';
    const queryPrimary = `${ruPick}${genreSuffix}`.trim();
    const queryAlt = anyPool[(anyPool.indexOf(anyPick) + 1) % anyPool.length];

    tasks.push(searchAudius(queryPrimary, 28));
    tasks.push(searchAudius(queryAlt, 24));
    tasks.push(searchOpenverse(queryPrimary, 20));
    tasks.push(searchOpenverse(queryAlt, 16));
    tasks.push(searchCcMixter(queryPrimary, 14));
    tasks.push(searchArchive(queryPrimary, 6));
    if (topArtist && (hasCyrillic(topArtist) || RUSSIAN_META_REGEX.test(topArtist))) {
      tasks.push(searchAudius(topArtist, 14));
    }
  } else if (filters.genre === 'Lo-Fi') {
    tasks.push(searchAudius('lofi beats chill', 24));
    tasks.push(searchOpenverse('lofi', 16));
    tasks.push(searchCcMixter('lofi chill', 12));
    tasks.push(searchArchive('lofi', 6));
  } else if (filters.genre !== 'any') {
    const genreQuery = filters.genre.toLowerCase();
    tasks.push(fetchTrendingAudius(filters.genre, 24));
    tasks.push(searchOpenverse(genreQuery, 16));
    tasks.push(searchCcMixter(genreQuery, 12));
    tasks.push(searchArchive(genreQuery, 6));
  } else if (filters.character === 'familiar' && (topArtist || topGenre)) {
    if (topArtist) {
      tasks.push(searchAudius(topArtist, 16));
      tasks.push(searchOpenverse(topArtist, 12));
      tasks.push(searchCcMixter(topArtist, 10));
      tasks.push(searchArchive(topArtist, 5));
    }
    if (topGenre) {
      tasks.push(fetchTrendingAudius(topGenre, 20));
      tasks.push(searchOpenverse(topGenre.toLowerCase(), 12));
    }
  } else if (filters.character === 'discovery') {
    tasks.push(fetchTrendingAudius(undefined, 28));
    tasks.push(searchOpenverse(anyPick, 16));
    tasks.push(searchCcMixter(anyPick, 14));
    tasks.push(searchArchive(anyPick, 6));
  } else if (filters.mood !== 'any') {
    const mList = MOOD_QUERIES[filters.mood];
    const pick = mList[Math.floor(Math.random() * mList.length)];
    tasks.push(searchAudius(pick, 24));
    tasks.push(searchOpenverse(pick, 16));
    tasks.push(searchCcMixter(pick, 12));
    tasks.push(searchArchive(pick, 6));
  } else if (CHARACTER_QUERIES[filters.character]) {
    const cList = CHARACTER_QUERIES[filters.character]!;
    const pick = cList[Math.floor(Math.random() * cList.length)];
    tasks.push(searchAudius(pick, 24));
    tasks.push(searchOpenverse(pick, 16));
    tasks.push(searchCcMixter(pick, 12));
    tasks.push(searchArchive(pick, 6));
  } else {
    tasks.push(fetchTrendingAudius(undefined, 26));
    tasks.push(searchOpenverse(anyPick, 16));
    tasks.push(searchCcMixter(anyPick, 12));
    tasks.push(searchArchive(anyPick, 6));
    if (topArtist) {
      tasks.push(searchAudius(topArtist, 12));
    }
  }

  const settled = await Promise.allSettled(tasks);
  const perSourceGroups = settled
    .filter((r): r is PromiseFulfilledResult<TrackItem[]> => r.status === 'fulfilled')
    .map((r) => r.value.filter(matchesFilter));

  const interleaved = interleaveGroups(perSourceGroups);
  const combined: TrackItem[] = [];
  const seen = new Set<string>();

  for (const track of interleaved) {
    if (seen.has(track.id)) continue;
    if (excludeIds.has(track.id)) continue;
    if (taste.dislikedIds.includes(track.id)) continue;
    seen.add(track.id);
    combined.push(track);
  }

  if (combined.length === 0) {
    const fallbackSettled = onlyRussian
      ? await Promise.allSettled([
          searchAudius('russian post punk', 32),
          searchAudius('sovietwave', 28),
          searchAudius('русский инди', 28),
          searchOpenverse('sovietwave', 20),
          searchArchive('русский рок', 6),
        ])
      : await Promise.allSettled([
          fetchTrendingAudius(undefined, 36),
          searchOpenverse(anyPick, 20),
          searchCcMixter('electronic', 14),
        ]);
    const fallbackTracks = interleaveGroups(
      fallbackSettled
        .filter((r): r is PromiseFulfilledResult<TrackItem[]> => r.status === 'fulfilled')
        .map((r) => r.value.filter(matchesFilter)),
    );
    const seenFb = new Set<string>();
    const cleanFb: TrackItem[] = [];
    for (const t of fallbackTracks) {
      if (seenFb.has(t.id) || taste.dislikedIds.includes(t.id)) continue;
      seenFb.add(t.id);
      cleanFb.push(t);
    }
    return shuffleArray(cleanFb).slice(0, 18);
  }

  return combined
    .sort((a, b) => scoreTrackForTaste(b, taste) - scoreTrackForTaste(a, taste))
    .slice(0, 24);
}
