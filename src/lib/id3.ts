export interface ExtractedMetadata {
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverBlob: Blob | null;
}

function decodeText(bytes: Uint8Array, encoding: number): string {
  try {
    if (encoding === 1) {
      return new TextDecoder('utf-16').decode(bytes);
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes);
    }
    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(bytes);
    }
    // ISO-8859-1 fallback (some legacy Russian MP3s store windows-1251)
    return new TextDecoder('windows-1251').decode(bytes);
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

function readSynchsafeInt(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function parseId3v2(buffer: ArrayBuffer): Partial<ExtractedMetadata> {
  if (buffer.byteLength < 10) return {};
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // Check "ID3" header
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return {};
  }

  const version = bytes[3];
  if (version !== 3 && version !== 4) {
    return {};
  }

  const tagSize = readSynchsafeInt(view, 6);
  const limit = Math.min(buffer.byteLength, 10 + tagSize);
  let pos = 10;

  // Skip extended header if present
  const flags = bytes[5];
  if (flags & 0x40 && pos + 4 <= limit) {
    const extSize = version === 4 ? readSynchsafeInt(view, pos) : view.getUint32(pos, false);
    pos += version === 4 ? extSize : 4 + extSize;
  }

  const result: Partial<ExtractedMetadata> = {};

  while (pos + 10 <= limit) {
    const frameId = String.fromCharCode(
      bytes[pos],
      bytes[pos + 1],
      bytes[pos + 2],
      bytes[pos + 3],
    );
    if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

    const frameSize =
      version === 4 ? readSynchsafeInt(view, pos + 4) : view.getUint32(pos + 4, false);
    if (frameSize <= 0 || pos + 10 + frameSize > buffer.byteLength) break;

    const frameStart = pos + 10;
    const frameBytes = bytes.subarray(frameStart, frameStart + frameSize);

    if (frameId === 'TIT2' || frameId === 'TPE1' || frameId === 'TALB') {
      const encoding = frameBytes[0];
      const text = decodeText(frameBytes.subarray(1), encoding).replace(/\0+$/g, '').trim();
      if (text) {
        if (frameId === 'TIT2') result.title = text;
        if (frameId === 'TPE1') result.artist = text;
        if (frameId === 'TALB') result.album = text;
      }
    } else if (frameId === 'APIC' && !result.coverBlob && frameBytes.length > 4) {
      const encoding = frameBytes[0];
      let cursor = 1;
      let mimeEnd = cursor;
      while (mimeEnd < frameBytes.length && frameBytes[mimeEnd] !== 0) {
        mimeEnd++;
      }
      const mimeRaw = new TextDecoder('latin1').decode(frameBytes.subarray(cursor, mimeEnd)).trim();
      cursor = mimeEnd + 1; // skip null
      cursor += 1; // skip picture type

      // Skip description null-terminated string
      if (encoding === 1 || encoding === 2) {
        while (cursor + 1 < frameBytes.length) {
          if (frameBytes[cursor] === 0 && frameBytes[cursor + 1] === 0) {
            cursor += 2;
            break;
          }
          cursor += 2;
        }
      } else {
        while (cursor < frameBytes.length && frameBytes[cursor] !== 0) {
          cursor++;
        }
        cursor += 1;
      }

      if (cursor < frameBytes.length) {
        const imgBytes = frameBytes.slice(cursor);
        const mimeType =
          mimeRaw && mimeRaw.startsWith('image/')
            ? mimeRaw
            : imgBytes[0] === 0x89 && imgBytes[1] === 0x50
              ? 'image/png'
              : 'image/jpeg';
        if (imgBytes.byteLength > 100) {
          result.coverBlob = new Blob([imgBytes], {type: mimeType});
        }
      }
    }

    pos += 10 + frameSize;
  }

  return result;
}

function parseFileName(fileName: string): {title: string; artist: string} {
  const withoutExt = fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  const dashIdx = withoutExt.indexOf(' - ');
  if (dashIdx > 0 && dashIdx < withoutExt.length - 3) {
    return {
      artist: withoutExt.slice(0, dashIdx).trim(),
      title: withoutExt.slice(dashIdx + 3).trim(),
    };
  }
  return {
    artist: 'Неизвестный исполнитель',
    title: withoutExt || 'Без названия',
  };
}

function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const url = URL.createObjectURL(file);
    let settled = false;
    const finish = (duration: number) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(duration) && duration > 0 ? duration : 0);
    };
    const timer = window.setTimeout(() => finish(0), 5000);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
    audio.src = url;
  });
}

export async function extractAudioMetadata(file: File): Promise<ExtractedMetadata> {
  const fallback = parseFileName(file.name);
  let tags: Partial<ExtractedMetadata> = {};

  try {
    // Only read up to first 1.5MB so large lossless files stay snappy
    const slice = file.slice(0, Math.min(file.size, 1_500_000));
    const buffer = await slice.arrayBuffer();
    tags = parseId3v2(buffer);
  } catch {
    tags = {};
  }

  const duration = await readAudioDuration(file);

  return {
    title: tags.title || fallback.title,
    artist: tags.artist || fallback.artist,
    album: tags.album || 'Локальная медиатека',
    duration,
    coverBlob: tags.coverBlob ?? null,
  };
}
