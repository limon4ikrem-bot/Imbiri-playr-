export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface LyricsResult {
  plainLyrics?: string;
  syncedLyrics?: string;
  source?: 'lrclib' | 'ai';
}

const LRCLIB_BASE = 'https://lrclib.net/api';

function cleanMetaValue(value: string): string {
  return value
    .replace(/\.(mp3|wav|flac|ogg|m4a|aac|opus|webm|wma)$/i, '')
    .replace(/\s*\((official|lyric|audio|video|remaster|prod|feat|ft\.|explicit|live|visualizer)[^)]*\)/gi, '')
    .replace(/\s*\[(official|lyric|audio|video|remaster|prod|feat|ft\.|explicit|live|visualizer)[^\]]*\]/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isUnknownArtist(artist: string): boolean {
  const lower = artist.toLowerCase().trim();
  return (
    !lower ||
    lower === 'неизвестный исполнитель' ||
    lower === 'неизвестный автор' ||
    lower === 'unknown artist' ||
    lower === 'unknown'
  );
}

/**
 * Splits "Artist - Title" file names when offline audio files lacked ID3 tags.
 */
function inferArtistAndTitle(title: string, artist: string): {artist: string; title: string} {
  const cleanedTitle = cleanMetaValue(title);
  const cleanedArtist = isUnknownArtist(artist) ? '' : cleanMetaValue(artist);

  if (!cleanedArtist && cleanedTitle.includes(' - ')) {
    const parts = cleanedTitle.split(' - ');
    if (parts.length >= 2) {
      return {
        artist: parts[0].trim(),
        title: parts.slice(1).join(' - ').trim(),
      };
    }
  }

  return {artist: cleanedArtist, title: cleanedTitle};
}

interface LrcLibRecord {
  id?: number;
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function pickBestCandidate(
  candidates: LrcLibRecord[],
  targetDuration?: number,
): LyricsResult | null {
  const usable = candidates.filter(
    (c) => !c.instrumental && (c.syncedLyrics?.trim() || c.plainLyrics?.trim()),
  );
  if (usable.length === 0) return null;

  usable.sort((a, b) => {
    const aSynced = a.syncedLyrics?.trim() ? 1 : 0;
    const bSynced = b.syncedLyrics?.trim() ? 1 : 0;
    if (aSynced !== bSynced) return bSynced - aSynced;

    if (targetDuration && targetDuration > 0) {
      const aDiff = Math.abs((a.duration ?? targetDuration) - targetDuration);
      const bDiff = Math.abs((b.duration ?? targetDuration) - targetDuration);
      return aDiff - bDiff;
    }
    return 0;
  });

  const best = usable[0];
  return {
    plainLyrics: best.plainLyrics?.trim() || undefined,
    syncedLyrics: best.syncedLyrics?.trim() || undefined,
  };
}

export async function fetchLyrics(
  rawTitle: string,
  rawArtist: string,
  duration?: number,
): Promise<LyricsResult | null> {
  const {artist, title} = inferArtistAndTitle(rawTitle, rawArtist);
  if (!title) return null;

  let plainFallback: LyricsResult | null = null;

  // 1. Exact lookup when we have artist + title
  if (artist) {
    try {
      const params = new URLSearchParams({
        track_name: title,
        artist_name: artist,
      });
      if (duration && duration > 10) {
        params.set('duration', String(Math.round(duration)));
      }
      const res = await fetch(`${LRCLIB_BASE}/get?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as LrcLibRecord;
        if (data.syncedLyrics?.trim()) {
          return {
            plainLyrics: data.plainLyrics?.trim() || undefined,
            syncedLyrics: data.syncedLyrics.trim(),
          };
        }
        if (data.plainLyrics?.trim()) {
          plainFallback = {plainLyrics: data.plainLyrics.trim()};
        }
      }
    } catch {
      // Fall through to search endpoint
    }
  }

  // 2. Fuzzy search — prefers synced karaoke LRC over plain lyrics
  const queries = artist ? [`${artist} ${title}`, title] : [title];
  for (const q of queries) {
    try {
      const res = await fetch(`${LRCLIB_BASE}/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) continue;
      const list = (await res.json()) as LrcLibRecord[];
      if (!Array.isArray(list)) continue;
      const picked = pickBestCandidate(list, duration);
      if (picked?.syncedLyrics) return picked;
      if (picked && !plainFallback) plainFallback = picked;
    } catch {
      continue;
    }
  }

  return plainFallback;
}

export async function generateAiLyrics(params: {
  title: string;
  artist?: string;
  duration?: number;
  genre?: string;
  mood?: string;
}): Promise<{result: LyricsResult | null; error?: string}> {
  const {artist, title} = inferArtistAndTitle(params.title, params.artist || '');
  if (!title) return {result: null, error: 'Не удалось определить название трека.'};

  try {
    const res = await fetch('/api/lyrics/generate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        title,
        artist,
        duration: params.duration || 0,
        genre: params.genre || '',
        mood: params.mood || '',
      }),
      signal: AbortSignal.timeout(30000),
    });

    const data = (await res.json()) as {
      plainLyrics?: string;
      syncedLyrics?: string;
      error?: string;
    };

    if (!res.ok) {
      return {result: null, error: data.error || 'Не удалось создать текст через ИИ.'};
    }

    if (!data.plainLyrics && !data.syncedLyrics) {
      return {result: null, error: 'ИИ вернул пустой ответ.'};
    }

    return {
      result: {
        plainLyrics: data.plainLyrics?.trim() || undefined,
        syncedLyrics: data.syncedLyrics?.trim() || undefined,
        source: 'ai',
      },
    };
  } catch {
    return {
      result: null,
      error: 'Сервер генерации ИИ недоступен. Проверьте подключение к интернету.',
    };
  }
}

const LRC_LINE_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of lrc.split(/\r?\n/)) {
    LRC_LINE_RE.lastIndex = 0;
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = LRC_LINE_RE.exec(rawLine)) !== null) {
      const min = Number(match[1]);
      const sec = Number(match[2]);
      const fracRaw = match[3] ?? '0';
      const frac = Number(fracRaw) / Math.pow(10, fracRaw.length);
      timestamps.push(min * 60 + sec + frac);
    }

    if (timestamps.length === 0) continue;
    const text = rawLine.replace(LRC_LINE_RE, '').trim();
    for (const time of timestamps) {
      lines.push({time, text});
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export function findActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= currentTime + 0.15) {
      idx = i;
    } else {
      break;
    }
  }
  return idx;
}

export function formatLrcTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe - Math.floor(safe)) * 100);
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}]`;
}
