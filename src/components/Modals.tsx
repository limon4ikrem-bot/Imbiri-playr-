import {RotateCcw, Upload, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {COVER_PRESETS, buildPresetGradient} from '../lib/covers';
import type {PlaylistItem, TrackItem} from '../types';
import {CoverArt} from './CoverArt';

interface CoverPickerValue {
  coverBlob: Blob | null | undefined; // undefined = unchanged, null = cleared to preset
  coverPreset: string;
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#041118]/78 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="imbiri-glass-modal w-full max-w-lg max-h-[88dvh] flex flex-col rounded-xl bg-[#131a24] border border-white/[0.08] shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06]">
          <h2 className="text-[15px] font-semibold text-[#edf1f5] truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface CoverEditorModalProps {
  title: string;
  subtitle: string;
  currentCoverUrl: string | null;
  currentPreset: string;
  hasCustomCover: boolean;
  onSave: (value: CoverPickerValue) => void;
  onClose: () => void;
}

export function CoverEditorModal({
  title,
  subtitle,
  currentCoverUrl,
  currentPreset,
  hasCustomCover,
  onSave,
  onClose,
}: CoverEditorModalProps) {
  const [preset, setPreset] = useState(currentPreset);
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentCoverUrl);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl !== currentCoverUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl, currentCoverUrl]);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Выберите файл изображения (PNG, JPG, WebP или GIF).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Файл слишком большой. Максимальный размер — 15 МБ.');
      return;
    }
    setError(null);
    if (previewUrl && previewUrl !== currentCoverUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setBlob(file);
    setPreviewUrl(nextUrl);
  };

  const handleResetToPreset = (presetId: string) => {
    if (previewUrl && previewUrl !== currentCoverUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreset(presetId);
    setBlob(null);
    setPreviewUrl(null);
    setError(null);
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-[13px] text-[#a6b2be] truncate">{subtitle}</p>

        <div className="flex items-center gap-4">
          <CoverArt
            src={previewUrl}
            presetId={preset}
            alt={subtitle}
            className="w-28 h-28"
            roundedClass="rounded-lg"
            iconClassName="w-8 h-8"
          />

          <div className="flex-1 space-y-2.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full h-9 px-3 flex items-center justify-center gap-2 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Загрузить с диска</span>
            </button>

            {(hasCustomCover || blob instanceof Blob) && (
              <button
                type="button"
                onClick={() => handleResetToPreset(preset)}
                className="w-full h-8 px-3 flex items-center justify-center gap-1.5 rounded-md bg-[#20262d] hover:bg-[#262d36] text-[#a6b2be] hover:text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сбросить к фону</span>
              </button>
            )}

            <p className="text-[11px] text-[#6d7885]">PNG, JPG, WebP или GIF до 15 МБ</p>
          </div>
        </div>

        {error && <p className="text-[12px] text-[#f08b8b]">{error}</p>}

        <div>
          <p className="text-[12px] font-medium text-[#a6b2be] mb-2">Встроенные обложки</p>
          <div className="grid grid-cols-4 gap-2">
            {COVER_PRESETS.map((item) => {
              const selected = !previewUrl && preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleResetToPreset(item.id)}
                  title={item.label}
                  className={`h-11 rounded-md cursor-pointer transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none ${
                    selected ? 'ring-2 ring-[#7cd9fc] ring-offset-2 ring-offset-[#131a24]' : 'ring-1 ring-white/[0.08]'
                  }`}
                  style={{background: buildPresetGradient(item.id)}}
                >
                  <span className="sr-only">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-md text-[13px] font-medium text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({coverBlob: blob, coverPreset: preset});
              onClose();
            }}
            className="h-9 px-4 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            Сохранить
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

interface PlaylistModalProps {
  playlist?: PlaylistItem;
  onSave: (data: {
    name: string;
    description: string;
    coverPreset: string;
    coverBlob: Blob | null | undefined;
  }) => void;
  onClose: () => void;
}

export function PlaylistModal({playlist, onSave, onClose}: PlaylistModalProps) {
  const [name, setName] = useState(playlist?.name ?? '');
  const [description, setDescription] = useState(playlist?.description ?? '');
  const [preset, setPreset] = useState(playlist?.coverPreset ?? COVER_PRESETS[0].id);
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(playlist?.coverUrl ?? null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl !== playlist?.coverUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl, playlist?.coverUrl]);

  const handleFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (previewUrl && previewUrl !== playlist?.coverUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setBlob(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const canSave = name.trim().length > 0;

  return (
    <ModalShell title={playlist ? 'Изменить плейлист' : 'Новый плейлист'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSave) return;
          onSave({
            name: name.trim(),
            description: description.trim(),
            coverPreset: preset,
            coverBlob: blob,
          });
          onClose();
        }}
      >
        <div className="flex items-start gap-4">
          <div className="shrink-0 space-y-1.5">
            <CoverArt
              src={previewUrl}
              presetId={preset}
              alt={name || 'Обложка плейлиста'}
              className="w-24 h-24"
              roundedClass="rounded-lg"
              onEditClick={() => fileRef.current?.click()}
              editLabel="Выбрать"
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <label className="block text-[12px] text-[#a6b2be] mb-1">Название</label>
              <input
                type="text"
                autoFocus
                maxLength={64}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например, Ночная дорога"
                className="w-full h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#a6b2be] mb-1">Описание</label>
              <input
                type="text"
                maxLength={140}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Необязательно"
                className="w-full h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] placeholder:text-[#6d7885] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <p className="text-[12px] text-[#a6b2be] mb-2">Цвет обложки</p>
          <div className="grid grid-cols-8 gap-1.5">
            {COVER_PRESETS.map((item) => {
              const selected = !previewUrl && preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    if (previewUrl && previewUrl !== playlist?.coverUrl && previewUrl.startsWith('blob:')) {
                      URL.revokeObjectURL(previewUrl);
                    }
                    setPreset(item.id);
                    setBlob(null);
                    setPreviewUrl(null);
                  }}
                  className={`h-7 rounded cursor-pointer ${
                    selected ? 'ring-2 ring-[#7cd9fc]' : 'ring-1 ring-white/[0.08]'
                  }`}
                  style={{background: buildPresetGradient(item.id)}}
                >
                  <span className="sr-only">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-md text-[13px] font-medium text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="h-9 px-4 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            {playlist ? 'Сохранить' : 'Создать'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface TrackEditModalProps {
  track: TrackItem;
  onSave: (updates: {
    title: string;
    artist: string;
    album: string;
    coverPreset: string;
    coverBlob: Blob | null | undefined;
  }) => void;
  onClose: () => void;
}

export function TrackEditModal({track, onSave, onClose}: TrackEditModalProps) {
  const [title, setTitle] = useState(track.title);
  const [artist, setArtist] = useState(track.artist);
  const [album, setAlbum] = useState(track.album);
  const [preset, setPreset] = useState(track.coverPreset);
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(track.coverUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl !== track.coverUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl, track.coverUrl]);

  const handleFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (previewUrl && previewUrl !== track.coverUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setBlob(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  return (
    <ModalShell title="Информация о треке" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onSave({
            title: title.trim(),
            artist: artist.trim() || 'Неизвестный исполнитель',
            album: album.trim() || 'Локальная медиатека',
            coverPreset: preset,
            coverBlob: blob,
          });
          onClose();
        }}
      >
        <div className="flex items-start gap-4">
          <CoverArt
            src={previewUrl}
            presetId={preset}
            alt={title}
            className="w-24 h-24"
            roundedClass="rounded-lg"
            onEditClick={() => fileRef.current?.click()}
            editLabel="Сменить"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div className="flex-1 space-y-2.5">
            <div>
              <label className="block text-[12px] text-[#a6b2be] mb-1">Название</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#a6b2be] mb-1">Исполнитель</label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#a6b2be] mb-1">Альбом</label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#1a222c] border border-white/[0.08] focus:border-[#1c85e2] text-[13px] text-[#edf1f5] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-md text-[13px] font-medium text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="h-9 px-4 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] disabled:opacity-40 text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            Сохранить
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
