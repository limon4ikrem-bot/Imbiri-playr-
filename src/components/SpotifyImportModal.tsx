import {
  Check,
  Copy,
  FileUp,
  Loader2,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import {
  matchSpotifyEntries,
  parseSpotifyImportText,
  type MatchedSpotifyItem,
} from '../lib/spotifyImport';
import type {TrackItem} from '../types';
import {CoverArt} from './CoverArt';

export interface SpotifyImportPayload {
  items: {track: TrackItem; playlistName?: string}[];
  addToFavorites: boolean;
  playlistMode: 'none' | 'single' | 'preserve';
  singlePlaylistName: string;
}

interface SpotifyImportModalProps {
  open: boolean;
  onClose: () => void;
  onPreviewTrack: (track: TrackItem) => void;
  onImportSelected: (payload: SpotifyImportPayload) => Promise<void>;
}

export function SpotifyImportModal({
  open,
  onClose,
  onPreviewTrack,
  onImportSelected,
}: SpotifyImportModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [step, setStep] = useState<'input' | 'matching' | 'review'>('input');
  const [progress, setProgress] = useState({done: 0, total: 0});
  const [results, setResults] = useState<MatchedSpotifyItem[]>([]);
  const [detectedPlaylists, setDetectedPlaylists] = useState<string[]>([]);
  const [addToFavorites, setAddToFavorites] = useState(true);
  const [playlistMode, setPlaylistMode] = useState<'none' | 'single' | 'preserve'>('single');
  const [playlistName, setPlaylistName] = useState('Spotify Избранное');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUnmatched, setCopiedUnmatched] = useState(false);

  if (!open) return null;

  const resetModal = () => {
    setStep('input');
    setProgress({done: 0, total: 0});
    setResults([]);
    setDetectedPlaylists([]);
    setError(null);
    setCopiedUnmatched(false);
  };

  const handleClose = () => {
    if (step === 'matching' || saving) return;
    onClose();
  };

  const handleFilePicked = async (file: File) => {
    try {
      const content = await file.text();
      const baseName = file.name.replace(/\.(csv|json|txt)$/i, '').replace(/_/g, ' ').trim();
      setUploadedFileName(baseName || null);
      if (baseName && !/yourlibrary/i.test(baseName)) {
        setPlaylistName(baseName);
      }
      setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${content}` : content));
      setError(null);
    } catch {
      setError('Не удалось прочитать файл.');
    }
  };

  const handleAnalyze = async () => {
    const parsed = parseSpotifyImportText(rawText, uploadedFileName ?? undefined);
    if (parsed.entries.length === 0) {
      setError(
        'Вставьте ссылки open.spotify.com/track/…, список «Автор - Название» или загрузите экспорт Spotify (CSV / YourLibrary.json / Playlist1.json).',
      );
      return;
    }

    setError(null);
    setDetectedPlaylists(parsed.detectedPlaylistNames);
    if (parsed.detectedPlaylistNames.length > 1) {
      setPlaylistMode('preserve');
    } else if (parsed.detectedPlaylistNames.length === 1) {
      setPlaylistMode('single');
      setPlaylistName(parsed.detectedPlaylistNames[0]);
    } else {
      setPlaylistMode('single');
    }

    setStep('matching');
    setProgress({done: 0, total: parsed.entries.length});

    try {
      const matched = await matchSpotifyEntries(parsed.entries, (done, total) => {
        setProgress({done, total});
      });
      setResults(matched);
      setStep('review');
    } catch {
      setError('Не удалось сопоставить треки. Проверьте подключение к интернету.');
      setStep('input');
    }
  };

  const toggleItem = (id: string) => {
    setResults((prev) =>
      prev.map((item) => (item.id === id && item.match ? {...item, selected: !item.selected} : item)),
    );
  };

  const matchedItems = results.filter((r) => r.match);
  const unmatchedItems = results.filter((r) => !r.match);
  const selectedItems = results.filter((r) => r.selected && r.match);

  const handleCopyUnmatched = async () => {
    const text = unmatchedItems
      .map((u) => [u.resolvedArtist, u.resolvedTitle].filter(Boolean).join(' - ') || u.entry.raw)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUnmatched(true);
      window.setTimeout(() => setCopiedUnmatched(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleCommit = async () => {
    if (selectedItems.length === 0) return;
    setSaving(true);
    try {
      await onImportSelected({
        items: selectedItems.map((r) => ({
          track: r.match!,
          playlistName: r.entry.playlistName,
        })),
        addToFavorites,
        playlistMode,
        singlePlaylistName: playlistName.trim() || 'Spotify Избранное',
      });
      resetModal();
      setRawText('');
      setUploadedFileName(null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Перенести треки и плейлисты из Spotify"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#041118]/80 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#131a24] border border-white/[0.08] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06] shrink-0">
          <div>
            <h2 className="text-[16px] font-semibold text-[#edf1f5]">
              Перенос из Spotify
            </h2>
            <p className="text-[12px] text-[#a6b2be] mt-0.5">
              Поддерживаются CSV из Exportify, JSON из архива Spotify (YourLibrary / Playlist1), ссылки и текст.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрыть"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 'input' && (
            <>
              <div className="rounded-lg bg-[#0b1721] border border-white/[0.06] p-3.5 text-[12px] text-[#a6b2be] space-y-1">
                <p className="font-medium text-[#edf1f5]">Как перенести любимые треки и плейлисты без пароля:</p>
                <p>
                  1. Экспортируйте плейлист или «Любимые треки» в CSV через Exportify / TuneMyMusic, либо загрузите <span className="text-[#edf1f5]">YourLibrary.json</span> / <span className="text-[#edf1f5]">Playlist1.json</span> из настроек аккаунта Spotify — или просто вставьте ссылки <span className="text-[#edf1f5]">open.spotify.com/track/…</span> / список «Исполнитель - Название» (до 80 за раз).
                </p>
                <p>
                  2. Imbiri подтянет обложки через открытый oEmbed Spotify и найдёт доступные потоки в легальных каталогах (Audius, Archive.org, Creative Commons и превью iTunes).
                </p>
              </div>

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={9}
                placeholder={`Пример:\nhttps://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC\nDaft Punk - One More Time\nThe Weeknd - Blinding Lights`}
                className="w-full p-3 rounded-lg bg-[#07101b] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] font-mono text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.json,.txt,text/csv,application/json,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFilePicked(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="h-9 px-3 flex items-center gap-2 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[12px] font-medium text-[#edf1f5] cursor-pointer"
                  >
                    <FileUp className="w-4 h-4 text-[#7cd9fc]" />
                    <span>Загрузить CSV / JSON / TXT</span>
                  </button>
                </div>

                {error && <p className="text-[12px] text-[#f08b8b]">{error}</p>}
              </div>
            </>
          )}

          {step === 'matching' && (
            <div className="py-12 flex flex-col items-center gap-4 text-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#7cd9fc]" />
              <div>
                <p className="text-[14px] font-medium text-[#edf1f5]">
                  Подбираем треки из открытых каталогов…
                </p>
                <p className="text-[12px] text-[#a6b2be] font-mono tabular-nums mt-1">
                  {progress.done} / {progress.total}
                </p>
              </div>
              <div className="w-full max-w-sm h-1.5 rounded-full bg-[#2e333a] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1c85e2] transition-all duration-200"
                  style={{
                    width: `${progress.total > 0 ? (progress.done / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-[#edf1f5] font-medium">
                  Найдено: {matchedItems.length} из {results.length}
                  {unmatchedItems.length > 0 && (
                    <span className="text-[#a6b2be] font-normal">
                      {' '}
                      · не найдено: {unmatchedItems.length}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={resetModal}
                  className="inline-flex items-center gap-1.5 text-[#7cd9fc] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Загрузить другой список</span>
                </button>
              </div>

              {matchedItems.length > 0 && (
                <div className="space-y-1.5">
                  {matchedItems.map((item) => {
                    const m = item.match!;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-3 p-2 rounded-lg border transition-colors ${
                          item.selected
                            ? 'bg-[#1a222c] border-[#1c85e2]/40'
                            : 'bg-[#0b1721]/60 border-white/[0.04] opacity-65'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          aria-label={item.selected ? 'Снять выбор' : 'Выбрать'}
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            item.selected
                              ? 'bg-[#1c85e2] text-white'
                              : 'border border-white/20 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>

                        <CoverArt
                          src={m.coverUrl}
                          presetId={m.coverPreset}
                          alt={m.title}
                          className="w-9 h-9 shrink-0"
                          roundedClass="rounded"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium text-[#edf1f5] truncate">
                            {m.title}
                          </p>
                          <p className="text-[11px] text-[#a6b2be] truncate">
                            {m.artist}
                            {' · '}
                            <span className="text-[#6d7885]">
                              {m.isPreview ? 'iTunes · превью 30 с' : m.album}
                            </span>
                            {item.entry.playlistName && (
                              <span className="text-[#6d7885]"> · {item.entry.playlistName}</span>
                            )}
                          </p>
                        </div>

                        <span className="hidden sm:block font-mono tabular-nums text-[11px] text-[#6d7885] shrink-0">
                          {formatTime(m.duration)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onPreviewTrack(m)}
                          title="Прослушать"
                          aria-label="Прослушать"
                          className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#7cd9fc] hover:bg-[#131a24] cursor-pointer shrink-0"
                        >
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {unmatchedItems.length > 0 && (
                <div className="rounded-lg bg-[#0b1721] border border-white/[0.06] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#a6b2be]">
                      Не найдены в открытых каталогах ({unmatchedItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUnmatched}
                      className="inline-flex items-center gap-1.5 text-[11px] text-[#7cd9fc] hover:underline cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedUnmatched ? 'Скопировано' : 'Скопировать список'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6d7885]">
                    {unmatchedItems
                      .map((u) =>
                        [u.resolvedArtist, u.resolvedTitle].filter(Boolean).join(' - ') || u.entry.raw,
                      )
                      .join(', ')}
                  </p>
                </div>
              )}

              {/* Destination options */}
              <div className="pt-2 border-t border-white/[0.06] space-y-2.5 text-[13px]">
                <label className="flex items-center gap-2.5 cursor-pointer text-[#edf1f5]">
                  <input
                    type="checkbox"
                    checked={addToFavorites}
                    onChange={(e) => setAddToFavorites(e.target.checked)}
                    className="accent-[#1c85e2] w-4 h-4 rounded"
                  />
                  <span>Добавить перенесённые треки в «Избранное»</span>
                </label>

                <div className="space-y-2">
                  {detectedPlaylists.length > 1 && (
                    <label className="flex items-center gap-2.5 cursor-pointer text-[#edf1f5]">
                      <input
                        type="radio"
                        name="sp-pl-mode"
                        checked={playlistMode === 'preserve'}
                        onChange={() => setPlaylistMode('preserve')}
                        className="accent-[#1c85e2]"
                      />
                      <span>
                        Сохранить исходные плейлисты ({detectedPlaylists.length})
                      </span>
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer text-[#edf1f5]">
                      <input
                        type="radio"
                        name="sp-pl-mode"
                        checked={playlistMode === 'single'}
                        onChange={() => setPlaylistMode('single')}
                        className="accent-[#1c85e2]"
                      />
                      <span>Создать плейлист:</span>
                    </label>
                    <input
                      type="text"
                      value={playlistName}
                      disabled={playlistMode !== 'single'}
                      onChange={(e) => setPlaylistName(e.target.value)}
                      className="h-8 px-2.5 rounded-md bg-[#07101b] border border-white/[0.08] text-[12px] text-[#edf1f5] disabled:opacity-45 focus:outline-none focus:border-[#1c85e2]"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer text-[#a6b2be]">
                    <input
                      type="radio"
                      name="sp-pl-mode"
                      checked={playlistMode === 'none'}
                      onChange={() => setPlaylistMode('none')}
                      className="accent-[#1c85e2]"
                    />
                    <span>Не создавать плейлист</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-white/[0.06] bg-[#07101b]/60 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={step === 'matching' || saving}
            className="h-9 px-3.5 rounded-md bg-[#1a222c] hover:bg-[#262d36] text-[13px] text-[#a6b2be] disabled:opacity-40 cursor-pointer"
          >
            Отмена
          </button>

          {step === 'input' && (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!rawText.trim()}
              className="h-9 px-4 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-45 text-[13px] font-medium text-white cursor-pointer"
            >
              Найти треки
            </button>
          )}

          {step === 'review' && (
            <button
              type="button"
              onClick={handleCommit}
              disabled={selectedItems.length === 0 || saving}
              className="h-9 px-4 flex items-center gap-2 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-45 text-[13px] font-medium text-white cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Перенести ({selectedItems.length})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
