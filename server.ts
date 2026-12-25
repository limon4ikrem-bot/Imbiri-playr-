import {GoogleGenAI} from '@google/genai';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function formatLrcTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe - Math.floor(safe)) * 100);
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}]`;
}

function stripLrcTimestamps(lrc: string): string {
  return lrc
    .split(/\r?\n/)
    .map((line) => line.replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, '').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hasValidLrc(text: string): boolean {
  return /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/.test(text);
}

function buildEvenLrc(plainText: string, durationSec: number): string {
  const lines = plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\[.*\]$/.test(l));
  if (lines.length === 0) return '';

  const total = durationSec > 20 ? durationSec : Math.max(90, lines.length * 4.2);
  const startOffset = Math.min(8, Math.max(2, total * 0.04));
  const endOffset = Math.max(startOffset + 10, total * 0.92);
  const step = lines.length > 1 ? (endOffset - startOffset) / (lines.length - 1) : 0;

  return lines.map((line, idx) => `${formatLrcTime(startOffset + idx * step)} ${line}`).join('\n');
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({limit: '64kb'}));

app.get('/api/netcheck', async (_req, res) => {
  const checks = [
    {
      id: 'audius',
      name: 'Audius',
      note: 'Полные треки',
      url: 'https://api.audius.co/v1/tracks/search?query=lofi&limit=1&app_name=imbiri',
    },
    {
      id: 'openverse',
      name: 'Openverse / Jamendo CC',
      note: 'Полные CC-треки',
      url: 'https://api.openverse.org/v1/audio/?q=lofi&category=music&page_size=1',
    },
    {
      id: 'ccmixter',
      name: 'ccMixter',
      note: 'Полные CC-ремиксы',
      url: 'https://ccmixter.org/api/query?f=json&search=chill&limit=1',
    },
    {
      id: 'archive',
      name: 'Archive.org',
      note: 'Открытый архив',
      url: 'https://archive.org/advancedsearch.php?q=mediatype:audio&rows=1&output=json',
    },
    {
      id: 'deezer',
      name: 'Deezer',
      note: 'Превью 30 с (RU/Global)',
      url: 'https://api.deezer.com/search?q=lofi&limit=1',
    },
    {
      id: 'itunes',
      name: 'iTunes',
      note: 'Офиц. превью 30 с',
      url: 'https://itunes.apple.com/search?term=lofi&media=music&entity=song&limit=1',
    },
    {
      id: 'radio',
      name: 'Radio Browser',
      note: 'Онлайн-радиостанции',
      url: 'https://de1.api.radio-browser.info/json/stations/search?name=lofi&limit=1&hidebroken=true',
    },
  ];

  const results = await Promise.all(
    checks.map(async (c) => {
      const start = Date.now();
      try {
        const r = await fetch(c.url, {signal: AbortSignal.timeout(5500)});
        const latencyMs = Date.now() - start;
        return {
          id: c.id,
          name: c.name,
          note: c.note,
          ok: r.ok,
          status: r.status,
          latencyMs,
        };
      } catch {
        return {
          id: c.id,
          name: c.name,
          note: c.note,
          ok: false,
          status: 0,
          latencyMs: Date.now() - start,
        };
      }
    }),
  );

  res.json({
    ok: results.some((r) => r.ok),
    checkedAt: Date.now(),
    services: results,
    soundcloudNote: 'SoundCloud требует официальный API-ключ/OAuth (без него возвращает 401).',
  });
});

app.get('/api/deezer/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const limitRaw = Number(req.query.limit || 20);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(40, Math.round(limitRaw))) : 20;
  if (!q) {
    res.json({data: []});
    return;
  }

  try {
    const upstream = new URL('https://api.deezer.com/search');
    upstream.searchParams.set('q', q);
    upstream.searchParams.set('limit', String(limit));
    const r = await fetch(upstream.toString(), {signal: AbortSignal.timeout(7000)});
    if (!r.ok) {
      res.status(502).json({error: `Deezer вернул ${r.status}`});
      return;
    }
    const json = await r.json();
    res.json(json);
  } catch {
    res.status(502).json({error: 'Не удалось связаться с Deezer'});
  }
});

app.get('/api/ccmixter/search', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const limitRaw = Number(req.query.limit || 16);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(30, Math.round(limitRaw))) : 16;
  if (!q) {
    res.json([]);
    return;
  }

  try {
    const upstream = new URL('https://ccmixter.org/api/query');
    upstream.searchParams.set('f', 'json');
    upstream.searchParams.set('search', q);
    upstream.searchParams.set('limit', String(limit));
    const r = await fetch(upstream.toString(), {signal: AbortSignal.timeout(7000)});
    if (!r.ok) {
      res.status(502).json({error: `ccMixter вернул ${r.status}`});
      return;
    }
    const json = await r.json();
    res.json(json);
  } catch {
    res.status(502).json({error: 'Не удалось связаться с ccMixter'});
  }
});

app.post('/api/lyrics/generate', async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
  const artist = typeof req.body?.artist === 'string' ? req.body.artist.trim().slice(0, 120) : '';
  const genre = typeof req.body?.genre === 'string' ? req.body.genre.trim().slice(0, 60) : '';
  const mood = typeof req.body?.mood === 'string' ? req.body.mood.trim().slice(0, 60) : '';
  const durationRaw = Number(req.body?.duration || 0);
  const duration = Number.isFinite(durationRaw) && durationRaw > 0 ? Math.min(900, Math.round(durationRaw)) : 0;

  if (!title) {
    res.status(400).json({error: 'Не указано название трека.'});
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Генерация текста через ИИ недоступна: ключ Gemini не настроен на сервере (Settings > Secrets).',
    });
    return;
  }

  const isRussian = /[а-яё]/i.test(`${title} ${artist}`);
  const targetLang = isRussian ? 'русском языке' : 'языке, соответствующем названию песни (если оно на русском — на русском, если на английском — на английском)';
  const approxDuration = duration > 20 ? `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}` : 'около 3:00';

  const systemInstruction = [
    'Ты — талантливый автор песен и поэт-песенник.',
    'Напиши ОРИГИНАЛЬНЫЙ текст песни, вдохновлённый названием, атмосферой исполнителя, жанром и настроением.',
    'Не копируй дословно защищённые авторским правом тексты существующих коммерческих песен — создавай свежие, запоминающиеся, ритмичные оригинальные строки.',
    `Пиши на ${targetLang}.`,
    'Оформи ответ ТОЛЬКО в виде строк текста песни с метками времени в формате LRC [мм:сс.сс] в начале каждой строки, без пояснений, заголовков вроде «Куплет 1» и без markdown-разметки.',
    'Сделай 20–28 строк, равномерно распределённых по длительности трека (несколько куплетов и запоминающийся припев).',
  ].join(' ');

  const promptParts = [
    `Название трека: ${title}`,
    artist ? `Исполнитель / атмосфера: ${artist}` : null,
    genre ? `Жанр: ${genre}` : null,
    mood ? `Настроение: ${mood}` : null,
    `Длительность: ${approxDuration}`,
    'Верни только готовые строки формата [мм:сс.сс] Текст строки.',
  ].filter(Boolean);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: promptParts.join('\n'),
      generation_config: {thinking_level: 'low'},
      store: false,
    });

    const rawText = (interaction.output_text || '')
      .replace(/```[a-z]*\n?/gi, '')
      .replace(/```/g, '')
      .trim();

    if (!rawText) {
      res.status(502).json({error: 'ИИ не смог сгенерировать текст для этого трека.'});
      return;
    }

    const syncedLyrics = hasValidLrc(rawText)
      ? rawText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/.test(l))
          .join('\n')
      : buildEvenLrc(rawText, duration);

    const plainLyrics = stripLrcTimestamps(syncedLyrics || rawText);

    res.json({
      plainLyrics,
      syncedLyrics,
      source: 'ai',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/403|PERMISSION_DENIED|API_KEY_INVALID|400/i.test(msg)) {
      res.status(502).json({
        error: 'Проверьте ключ GEMINI_API_KEY в разделе Settings > Secrets.',
      });
      return;
    }
    if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
      res.status(429).json({
        error: 'Превышен лимит запросов к ИИ. Попробуйте чуть позже.',
      });
      return;
    }
    res.status(502).json({error: 'Не удалось сгенерировать текст через ИИ.'});
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Imbiri server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
