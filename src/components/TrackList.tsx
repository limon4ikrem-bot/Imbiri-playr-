import {
  ArrowDown,
  ArrowUp,
  Check,
  Heart,
  ImagePlus,
  ListPlus,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {formatTime} from '../lib/format';
import type {
  ListDensityOption,
  PlaylistItem,
  SortDirection,
  SortField,
  TrackItem,
} from '../types';
import {CoverArt} from './CoverArt';

interface TrackListProps {
  tracks: TrackItem[];
  currentTrackId: string | null;
  isPlaying: boolean;
  playlists: PlaylistItem[];
  playlistContextId?: string;
  sortField?: SortField;
  sortDirection?: SortDirection;
  onSort?: (field: SortField) => void;
  onPlayTrack: (trackId: string) => void;
  onTogglePlayPause: () => void;
  onToggleFavorite: (trackId: string) => void;
  onEditCover: (track: TrackItem) => void;
  onEditTrack: (track: TrackItem) => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  onRemoveFromPlaylist?: (trackId: string) => void;
  onMoveTrackInPlaylist?: (index: number, direction: -1 | 1) => void;
  emptyTitle?: string;
  emptyHint?: string;
  onEmptyAction?: () => void;
  emptyActionLabel?: string;
  density?: ListDensityOption;
}

export function TrackList({
  tracks,
  currentTrackId,
  isPlaying,
  playlists,
  playlistContextId,
  sortField,
  sortDirection,
  onSort,
  onPlayTrack,
  onTogglePlayPause,
  onToggleFavorite,
  onEditCover,
  onEditTrack,
  onToggleTrackInPlaylist,
  onCreatePlaylistWithTrack,
  onDeleteTrack,
  onRemoveFromPlaylist,
  onMoveTrackInPlaylist,
  emptyTitle = 'Здесь пока нет треков',
  emptyHint = 'Перетащите аудиофайлы в окно Imbiri или нажмите «Добавить треки».',
  onEmptyAction,
  emptyActionLabel = 'Добавить треки',
  density = 'normal',
}: TrackListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuTab, setMenuTab] = useState<'actions' | 'playlists'>('actions');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
        setConfirmDeleteId(null);
        setMenuTab('actions');
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setConfirmDeleteId(null);
        setMenuTab('actions');
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId]);

  if (tracks.length === 0) {
    return (
      <div className="py-14 px-6 text-center rounded-xl bg-[#20262d]/65 border border-white/[0.06]">
        <p className="text-[15px] font-semibold text-[#edf1f5]">{emptyTitle}</p>
        <p className="text-[13px] text-[#a6b2be] mt-1.5 max-w-md mx-auto">{emptyHint}</p>
        {onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-5 h-9 px-4 rounded-md bg-[#1c85e2] hover:bg-[#2b94f0] text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  const renderSortLabel = (label: string, field: SortField, alignRight = false) => {
    if (!onSort) {
      return <span className={alignRight ? 'text-right block' : ''}>{label}</span>;
    }
    const active = sortField === field;
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 hover:text-[#edf1f5] transition-colors cursor-pointer ${
          active ? 'text-[#7cd9fc]' : 'text-[#6d7885]'
        } ${alignRight ? 'ml-auto' : ''}`}
      >
        <span>{label}</span>
        {active &&
          (sortDirection === 'asc' ? (
            <ArrowUp className="w-3 h-3" />
          ) : (
            <ArrowDown className="w-3 h-3" />
          ))}
      </button>
    );
  };

  return (
    <div className="w-full">
      {/* Header row */}
      <div className="grid grid-cols-[28px_minmax(0,1fr)_auto] sm:grid-cols-[32px_minmax(0,1.6fr)_minmax(0,1fr)_64px_auto] xl:grid-cols-[32px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_64px_auto] gap-3 items-center px-3 py-2 text-[12px] font-medium text-[#6d7885] border-b border-white/[0.06] select-none">
        <span className="text-center">#</span>
        <div>{renderSortLabel('Название', 'title')}</div>
        <div className="hidden sm:block">{renderSortLabel('Исполнитель', 'artist')}</div>
        <div className="hidden xl:block">Альбом</div>
        <div className="hidden sm:block text-right">{renderSortLabel('Время', 'duration', true)}</div>
        <span className="w-[88px] sm:w-[104px] text-right pr-1">Действия</span>
      </div>

      {/* Rows */}
      <div className="divide-y divide-white/[0.035]">
        {tracks.map((track, idx) => {
          const isCurrent = track.id === currentTrackId;
          const isRowPlaying = isCurrent && isPlaying;
          const isMenuOpen = openMenuId === track.id;

          return (
            <div
              key={`${playlistContextId ?? 'lib'}-${track.id}-${idx}`}
              onDoubleClick={() => {
                if (isCurrent) {
                  onTogglePlayPause();
                } else {
                  onPlayTrack(track.id);
                }
              }}
              className={`group grid grid-cols-[28px_minmax(0,1fr)_auto] sm:grid-cols-[32px_minmax(0,1.6fr)_minmax(0,1fr)_64px_auto] xl:grid-cols-[32px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_64px_auto] gap-3 items-center px-3 ${
                density === 'compact'
                  ? 'py-1 min-h-[40px]'
                  : density === 'spacious'
                    ? 'py-3 min-h-[66px]'
                    : 'py-2 min-h-[54px]'
              } rounded-md transition-colors duration-100 ${
                isCurrent ? 'bg-[#1d2530]' : 'hover:bg-[#20262d]'
              }`}
            >
              {/* Index / Play button */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => (isCurrent ? onTogglePlayPause() : onPlayTrack(track.id))}
                  aria-label={isRowPlaying ? `Пауза ${track.title}` : `Играть ${track.title}`}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2]"
                >
                  {isRowPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-[#7cd9fc] fill-[#7cd9fc]" />
                  ) : isCurrent ? (
                    <Play className="w-3.5 h-3.5 text-[#7cd9fc] fill-[#7cd9fc] ml-0.5" />
                  ) : (
                    <>
                      <span className="font-mono tabular-nums text-[12px] text-[#6d7885] group-hover:hidden">
                        {idx + 1}
                      </span>
                      <Play className="w-3.5 h-3.5 hidden group-hover:block fill-current ml-0.5" />
                    </>
                  )}
                </button>
              </div>

              {/* Cover + Title (+ artist fallback on mobile) */}
              <div className="flex items-center gap-3 min-w-0">
                <CoverArt
                  src={track.coverUrl}
                  presetId={track.coverPreset}
                  alt={track.title}
                  className={
                    density === 'compact'
                      ? 'w-7 h-7'
                      : density === 'spacious'
                        ? 'w-11 h-11'
                        : 'w-9 h-9'
                  }
                  roundedClass="rounded"
                  onEditClick={() => onEditCover(track)}
                  editLabel="Обложка"
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => (isCurrent ? onTogglePlayPause() : onPlayTrack(track.id))}
                    className={`block max-w-full truncate text-left text-[13px] font-medium cursor-pointer ${
                      isCurrent ? 'text-[#7cd9fc]' : 'text-[#edf1f5]'
                    }`}
                  >
                    {track.title}
                  </button>
                  <p className="sm:hidden text-[12px] text-[#a6b2be] truncate">
                    {track.artist} · <span className="font-mono tabular-nums">{formatTime(track.duration)}</span>
                  </p>
                </div>
              </div>

              {/* Artist */}
              <div className="hidden sm:block text-[13px] text-[#a6b2be] truncate">
                {track.artist}
              </div>

              {/* Album */}
              <div className="hidden xl:block text-[13px] text-[#6d7885] truncate">
                {track.album}
              </div>

              {/* Duration */}
              <div className="hidden sm:block text-right font-mono tabular-nums text-[12px] text-[#a6b2be]">
                {formatTime(track.duration)}
              </div>

              {/* Actions */}
              <div className="relative flex items-center justify-end gap-0.5 w-[88px] sm:w-[104px]">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.id)}
                  title={track.favorite ? 'Убрать из избранного' : 'В избранное'}
                  aria-label={track.favorite ? 'Убрать из избранного' : 'В избранное'}
                  className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                    track.favorite
                      ? 'text-[#e3a1a8]'
                      : 'text-[#6d7885] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#edf1f5]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${track.favorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onEditCover(track)}
                  title="Сменить обложку"
                  aria-label="Сменить обложку"
                  className="hidden sm:flex w-7 h-7 items-center justify-center rounded-md text-[#6d7885] opacity-0 group-hover:opacity-100 hover:text-[#7cd9fc] hover:bg-[#1a222c] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isMenuOpen) {
                      setOpenMenuId(null);
                      setConfirmDeleteId(null);
                      setMenuTab('actions');
                    } else {
                      setOpenMenuId(track.id);
                      setConfirmDeleteId(null);
                      setMenuTab('actions');
                    }
                  }}
                  title="Действия"
                  aria-label="Действия с треком"
                  className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                    isMenuOpen
                      ? 'bg-[#1a222c] text-[#edf1f5]'
                      : 'text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1a222c]'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {/* Context popover */}
                {isMenuOpen && (
                  <div
                    ref={menuRef}
                    className="absolute right-0 top-8 z-40 w-56 rounded-lg bg-[#131a24] border border-white/[0.1] shadow-2xl py-1.5 text-[13px]"
                  >
                    {menuTab === 'actions' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuTab('playlists');
                          }}
                          className="w-full px-3 py-2 flex items-center gap-2.5 text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                        >
                          <ListPlus className="w-4 h-4 text-[#7cd9fc]" />
                          <span>В плейлист…</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditCover(track);
                          }}
                          className="w-full px-3 py-2 flex items-center gap-2.5 text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4 text-[#a6b2be]" />
                          <span>Сменить обложку</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditTrack(track);
                          }}
                          className="w-full px-3 py-2 flex items-center gap-2.5 text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                        >
                          <Pencil className="w-4 h-4 text-[#a6b2be]" />
                          <span>Изменить теги</span>
                        </button>

                        {playlistContextId && onMoveTrackInPlaylist && (
                          <div className="flex items-center gap-1 px-2 py-1 border-t border-white/[0.06] mt-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                onMoveTrackInPlaylist(idx, -1);
                                setOpenMenuId(null);
                              }}
                              className="flex-1 h-7 flex items-center justify-center gap-1 rounded text-[12px] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                              <span>Выше</span>
                            </button>
                            <button
                              type="button"
                              disabled={idx === tracks.length - 1}
                              onClick={() => {
                                onMoveTrackInPlaylist(idx, 1);
                                setOpenMenuId(null);
                              }}
                              className="flex-1 h-7 flex items-center justify-center gap-1 rounded text-[12px] text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                              <span>Ниже</span>
                            </button>
                          </div>
                        )}

                        <div className="border-t border-white/[0.06] mt-1 pt-1">
                          {playlistContextId && onRemoveFromPlaylist && (
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveFromPlaylist(track.id);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3 py-2 flex items-center gap-2.5 text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Убрать из плейлиста</span>
                            </button>
                          )}

                          {confirmDeleteId === track.id ? (
                            <div className="px-3 py-1.5 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteTrack(track.id);
                                  setOpenMenuId(null);
                                  setConfirmDeleteId(null);
                                }}
                                className="flex-1 h-7 rounded bg-[#a43a42] hover:bg-[#bd4750] text-white text-[12px] font-medium cursor-pointer"
                              >
                                Удалить навсегда
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-7 px-2 rounded text-[12px] text-[#a6b2be] hover:text-[#edf1f5] cursor-pointer"
                              >
                                Нет
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(track.id)}
                              className="w-full px-3 py-2 flex items-center gap-2.5 text-[#e3a1a8] hover:bg-[#3a1f24] text-left cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Удалить из медиатеки</span>
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.06] mb-1">
                          <span className="text-[12px] font-medium text-[#a6b2be]">Плейлисты</span>
                          <button
                            type="button"
                            onClick={() => setMenuTab('actions')}
                            className="text-[11px] text-[#7cd9fc] hover:underline cursor-pointer"
                          >
                            Назад
                          </button>
                        </div>

                        <div className="max-h-48 overflow-y-auto">
                          {playlists.map((pl) => {
                            const included = pl.trackIds.includes(track.id);
                            return (
                              <button
                                key={pl.id}
                                type="button"
                                onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-[#edf1f5] hover:bg-[#1d2530] text-left cursor-pointer"
                              >
                                <span className="truncate">{pl.name}</span>
                                {included && <Check className="w-3.5 h-3.5 text-[#7cd9fc] shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        <div className="border-t border-white/[0.06] mt-1 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setMenuTab('actions');
                              onCreatePlaylistWithTrack(track.id);
                            }}
                            className="w-full px-3 py-2 flex items-center gap-2 text-[#7cd9fc] hover:bg-[#1d2530] text-left cursor-pointer text-[12px] font-medium"
                          >
                            <ListPlus className="w-4 h-4" />
                            <span>Создать новый плейлист</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
