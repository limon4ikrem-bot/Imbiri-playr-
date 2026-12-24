import {searchOnlineTracks} from './musicApi';
import type {TrackItem} from '../types';

export interface ParsedSpotifyEntry {
  raw: string;
  query: string;
  title?: string;
  artist?: string;
  album?: string;
  spotifyUrl?: string;
  playlistName?: string;
}

export interface MatchedSpotifyItem {
  id: string;
  entry: ParsedSpotifyEntry;
  resolvedTitle: string;
  resolvedArtist: string;
  spotifyCover?: string | null;
  match: TrackItem | null;
  selected: boolean;
  matchQuality: 'full' | 'preview' | 'none';
}

export interface ParsedSpotifyResult {
  entries: ParsedSpotifyEntry[];
  detectedPlaylistNames: string[];
}

const SPOTIFY_TRACK_URL_RE =
  /https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]+)(?:\?[^\s,"')]*)?/i;
const SPOTIFY_TRACK_URI_RE = /spotify:track:([A-Za-z0-9]+)/i;

function splitCsvRow(row: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '"') {
      if (inQuotes && row[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function cleanEntryLine(raw: string): string {
  return raw
    .replace(/^\s*\d+[.)]\s+/, '')
    .replace(/^\s*[-•*]\s+/, '')
    .trim();
}

function parseArtistTitle(line: string): {artist?: string; title: string} {
  const dashSplit = line.split(/\s+[—–-]\s+/);
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim(),
      title: dashSplit.slice(1).join(' - ').trim(),
    };
  }
  const byMatch = line.match(/^(.+?)\s+by\s+(.+)$/i);
  if (byMatch) {
    return {
      title: byMatch[1].trim(),
      artist: byMatch[2].trim(),
    };
  }
  return {title: line.trim()};
}

function finalizeResult(entries: ParsedSpotifyEntry[]): ParsedSpotifyResult {
  const seen = new Set<string>();
  const deduped: ParsedSpotifyEntry[] = [];
  const playlistNames = new Set<string>();

  for (const e of entries) {
    const key = (
      e.spotifyUrl ||
      `${e.playlistName ?? ''}::${e.query}`
    )
      .toLowerCase()
      .trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(e);
    if (e.playlistName) playlistNames.add(e.playlistName);
    if (deduped.length >= 80) break;
  }

  return {
    entries: deduped,
    detectedPlaylistNames: Array.from(playlistNames),
  };
}

export function parseSpotifyImportText(
  input: string,
  defaultPlaylistName?: string,
): ParsedSpotifyResult {
  const trimmed = input.trim();
  if (!trimmed) return {entries: [], detectedPlaylistNames: []};

  // 1. Spotify official GDPR JSON exports (YourLibrary.json & Playlist*.json) or generic JSON arrays
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const entries: ParsedSpotifyEntry[] = [];

      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;

        // Spotify Playlist1.json format: { playlists: [{ name, items: [{ track: { trackName, artistName, albumName, trackUri } }] }] }
        if (Array.isArray(obj.playlists)) {
          for (const pl of obj.playlists) {
            if (!pl || typeof pl !== 'object') continue;
            const plRec = pl as Record<string, unknown>;
            const plName = String(plRec.name ?? defaultPlaylistName ?? 'Spotify Плейлист').trim();
            const items = Array.isArray(plRec.items)
              ? plRec.items
              : Array.isArray(plRec.tracks)
                ? plRec.tracks
                : [];
            for (const row of items) {
              if (!row || typeof row !== 'object') continue;
              const r = row as Record<string, unknown>;
              const t = (r.track && typeof r.track === 'object'
                ? r.track
                : r) as Record<string, unknown>;
              const title = String(t.trackName ?? t.title ?? t.name ?? '').trim();
              const artist = String(t.artistName ?? t.artist ?? '').trim();
              const album = String(t.albumName ?? t.album ?? '').trim();
              const uri = String(t.trackUri ?? t.uri ?? '').trim();
              const uriMatch = uri.match(SPOTIFY_TRACK_URI_RE);
              const spotifyUrl = uriMatch
                ? `https://open.spotify.com/track/${uriMatch[1]}`
                : undefined;
              if (!title) continue;
              entries.push({
                raw: [artist, title].filter(Boolean).join(' - '),
                title,
                artist: artist || undefined,
                album: album || undefined,
                spotifyUrl,
                playlistName: plName,
                query: [artist, title].filter(Boolean).join(' '),
              });
            }
          }
          if (entries.length > 0) return finalizeResult(entries);
        }

        // Spotify YourLibrary.json format: { tracks: [{ artist, album, track, uri }] }
        if (Array.isArray(obj.tracks)) {
          for (const row of obj.tracks) {
            if (!row || typeof row !== 'object') continue;
            const r = row as Record<string, unknown>;
            const title = String(r.track ?? r.trackName ?? r.title ?? r.name ?? '').trim();
            const artist = String(r.artist ?? r.artistName ?? '').trim();
            const album = String(r.album ?? r.albumName ?? '').trim();
            const uri = String(r.uri ?? r.trackUri ?? r.url ?? '').trim();
            const uriMatch = uri.match(SPOTIFY_TRACK_URI_RE);
            const urlMatch = uri.match(SPOTIFY_TRACK_URL_RE);
            const spotifyUrl = urlMatch
              ? `https://open.spotify.com/track/${urlMatch[1]}`
              : uriMatch
                ? `https://open.spotify.com/track/${uriMatch[1]}`
                : undefined;
            if (!title) continue;
            entries.push({
              raw: [artist, title].filter(Boolean).join(' - '),
              title,
              artist: artist || undefined,
              album: album || undefined,
              spotifyUrl,
              playlistName: defaultPlaylistName,
              query: [artist, title].filter(Boolean).join(' '),
            });
          }
          if (entries.length > 0) return finalizeResult(entries);
        }
      }

      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string') {
            entries.push(...parseSpotifyImportText(item, defaultPlaylistName).entries);
            continue;
          }
          if (!item || typeof item !== 'object') continue;
          const r = item as Record<string, unknown>;
          const title = String(r.trackName ?? r.track ?? r.title ?? r.name ?? '').trim();
          const artist = String(r.artistName ?? r.artist ?? '').trim();
          const album = String(r.albumName ?? r.album ?? '').trim();
          const playlistName = String(r.playlist ?? r.playlistName ?? defaultPlaylistName ?? '').trim();
          if (!title) continue;
          entries.push({
            raw: [artist, title].filter(Boolean).join(' - '),
            title,
            artist: artist || undefined,
            album: album || undefined,
            playlistName: playlistName || undefined,
            query: [artist, title].filter(Boolean).join(' '),
          });
        }
        if (entries.length > 0) return finalizeResult(entries);
      }
    } catch {
      // Fall through to CSV/text parsing
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return {entries: [], detectedPlaylistNames: []};

  // 2. CSV export format (Exportify, TuneMyMusic, Soundiiz, etc.)
  const firstLine = lines[0];
  const delim = firstLine.includes(';') ? ';' : firstLine.includes('\t') ? '\t' : ',';
  const headerCols = splitCsvRow(firstLine, delim).map((c) => c.toLowerCase());
  const titleIdx = headerCols.findIndex((c) =>
    /^(track name|track|title|name|song|название|трек)$/.test(c),
  );
  const artistIdx = headerCols.findIndex((c) =>
    /^(artist name\(s\)|artist name|artist|artists|author|исполнитель|автор)$/.test(c),
  );
  const albumIdx = headerCols.findIndex((c) => /^(album name|album|альбом)$/.test(c));
  const uriIdx = headerCols.findIndex((c) => /^(track uri|spotify uri|uri|url|link|track id)$/.test(c));
  const plIdx = headerCols.findIndex((c) => /^(playlist|playlist name|плейлист)$/.test(c));

  if (lines.length >= 2 && titleIdx !== -1) {
    const entries: ParsedSpotifyEntry[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvRow(lines[i], delim);
      const title = (cols[titleIdx] ?? '').trim();
      const artistRaw = artistIdx !== -1 ? (cols[artistIdx] ?? '').trim() : '';
      // Exportify separates multiple artists with ";" or ","
      const artist = artistRaw.replace(/;/g, ', ').trim();
      const album = albumIdx !== -1 ? (cols[albumIdx] ?? '').trim() : '';
      const uriRaw = uriIdx !== -1 ? (cols[uriIdx] ?? '').trim() : '';
      const plRaw = plIdx !== -1 ? (cols[plIdx] ?? '').trim() : defaultPlaylistName || '';

      const uriMatch = uriRaw.match(SPOTIFY_TRACK_URI_RE);
      const urlMatch = uriRaw.match(SPOTIFY_TRACK_URL_RE);
      const spotifyUrl = urlMatch
        ? `https://open.spotify.com/track/${urlMatch[1]}`
        : uriMatch
          ? `https://open.spotify.com/track/${uriMatch[1]}`
          : undefined;

      if (!title && !spotifyUrl) continue;
      entries.push({
        raw: [artist, title].filter(Boolean).join(' - ') || uriRaw,
        title: title || undefined,
        artist: artist || undefined,
        album: album || undefined,
        spotifyUrl,
        playlistName: plRaw || undefined,
        query: [artist.split(',')[0]?.trim() || artist, title].filter(Boolean).join(' ') || uriRaw,
      });
    }
    if (entries.length > 0) return finalizeResult(entries);
  }

  // 3. Plain text lines / Spotify track URLs / spotify:track: URIs
  const entries: ParsedSpotifyEntry[] = [];
  for (const rawLine of lines) {
    const urlMatch = rawLine.match(SPOTIFY_TRACK_URL_RE);
    const uriMatch = rawLine.match(SPOTIFY_TRACK_URI_RE);
    if (urlMatch || uriMatch) {
      const trackId = urlMatch ? urlMatch[1] : uriMatch![1];
      const spotifyUrl = `https://open.spotify.com/track/${trackId}`;
      entries.push({
        raw: rawLine,
        spotifyUrl,
        playlistName: defaultPlaylistName,
        query: '',
      });
      continue;
    }

    const cleaned = cleanEntryLine(rawLine);
    if (!cleaned || cleaned.length < 2) continue;
    const {artist, title} = parseArtistTitle(cleaned);
    entries.push({
      raw: cleaned,
      artist,
      title,
      playlistName: defaultPlaylistName,
      query: [artist, title].filter(Boolean).join(' '),
    });
  }

  return finalizeResult(entries);
}

async function resolveSpotifyOembed(
  url: string,
): Promise<{title?: string; coverUrl?: string | null} | null> {
  try {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      title?: string;
      thumbnail_url?: string;
    };
    return {
      title: json.title?.trim() || undefined,
      coverUrl: json.thumbnail_url || null,
    };
  } catch {
    return null;
  }
}

function normalizeWords(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function pickBestMatch(
  candidates: TrackItem[],
  targetTitle: string,
  targetArtist: string,
): TrackItem | null {
  if (candidates.length === 0) return null;

  const titleWords = normalizeWords(targetTitle);
  const artistWords = normalizeWords(targetArtist);

  let best: TrackItem | null = null;
  let bestScore = -999;

  for (const c of candidates) {
    const cTitle = c.title.toLowerCase();
    const cArtist = c.artist.toLowerCase();
    let score = 0;

    for (const w of titleWords) {
      if (cTitle.includes(w)) score += 3;
      else if (cArtist.includes(w)) score += 0.5;
    }
    for (const w of artistWords) {
      if (cArtist.includes(w)) score += 3;
      else if (cTitle.includes(w)) score += 1.5;
    }

    // Prefer full-length streams over 30s previews when relevance is similar
    if (!c.isPreview) score += 2.2;
    if (c.streamProvider === 'audius') score += 0.6;
    if (c.coverUrl) score += 0.2;

    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return bestScore >= 2 ? best : candidates[0];
}

export async function matchSpotifyEntries(
  entries: ParsedSpotifyEntry[],
  onProgress?: (done: number, total: number) => void,
): Promise<MatchedSpotifyItem[]> {
  const results: MatchedSpotifyItem[] = [];
  const total = entries.length;

  for (let i = 0; i < total; i++) {
    const entry = entries[i];
    let resolvedTitle = entry.title || entry.query || 'Spotify трек';
    let resolvedArtist = entry.artist || '';
    let spotifyCover: string | null = null;

    if (entry.spotifyUrl) {
      const oembed = await resolveSpotifyOembed(entry.spotifyUrl);
      if (oembed) {
        if (oembed.title && (!entry.title || entry.title.length < 2)) {
          resolvedTitle = oembed.title;
        }
        spotifyCover = oembed.coverUrl ?? null;
      }
    }

    const primaryArtist = resolvedArtist.split(',')[0]?.trim() || resolvedArtist;
    const searchQuery = [primaryArtist, resolvedTitle].filter(Boolean).join(' ').trim();
    let match: TrackItem | null = null;

    if (searchQuery && searchQuery !== 'Spotify трек') {
      try {
        const candidates = await searchOnlineTracks(searchQuery, 'all');
        match = pickBestMatch(candidates, resolvedTitle, primaryArtist);
        if (match && spotifyCover && !match.externalCoverUrl) {
          match = {...match, externalCoverUrl: spotifyCover, coverUrl: spotifyCover};
        }
      } catch {
        match = null;
      }
    }

    const matchQuality: MatchedSpotifyItem['matchQuality'] = !match
      ? 'none'
      : match.isPreview
        ? 'preview'
        : 'full';

    results.push({
      id: `sp-${i}-${Math.random().toString(36).slice(2, 7)}`,
      entry,
      resolvedTitle,
      resolvedArtist,
      spotifyCover,
      match,
      selected: Boolean(match),
      matchQuality,
    });

    onProgress?.(i + 1, total);
  }

  return results;
}
