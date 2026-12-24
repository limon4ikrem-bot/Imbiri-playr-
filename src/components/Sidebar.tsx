import {
  CloudDownload,
  Download,
  Heart,
  Home,
  ListMusic,
  Music,
  Plus,
  Radio,
  Search,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import {formatBytes} from '../lib/format';
import type {NavView, PlaylistItem} from '../types';
import {CoverArt} from './CoverArt';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  playlists: PlaylistItem[];
  totalTracks: number;
  favoriteCount: number;
  queueCount: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
  onOpenCreatePlaylist: () => void;
  onImportFiles: () => void;
  onOpenSpotifyImport: () => void;
  onOpenSettings: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function isViewEqual(a: NavView, b: NavView): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'playlist' && b.kind === 'playlist') {
    return a.playlistId === b.playlistId;
  }
  return true;
}

export function Sidebar({
  activeView,
  onSelectView,
  playlists,
  totalTracks,
  favoriteCount,
  queueCount,
  storageUsedBytes,
  storageQuotaBytes,
  onOpenCreatePlaylist,
  onImportFiles,
  onOpenSpotifyImport,
  onOpenSettings,
  canInstallPwa,
  onInstallPwa,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const usedPercent =
    storageQuotaBytes > 0
      ? Math.min(100, Math.max(storageUsedBytes > 0 ? 3 : 0, (storageUsedBytes / storageQuotaBytes) * 100))
      : 0;

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2] ${
      active
        ? 'bg-[#1d2530] text-[#edf1f5]'
        : 'text-[#a6b2be] hover:bg-[#131a24] hover:text-[#edf1f5]'
    }`;

  const handleNav = (view: NavView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="imbiri-glass-sidebar flex flex-col h-full w-60 bg-[#041118] border-r border-white/[0.06] select-none">
      {/* Mobile close button */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1 lg:hidden">
        <span className="text-[13px] font-semibold text-[#edf1f5]">Навигация</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Закрыть меню"
          className="w-8 h-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:bg-[#1d2530] hover:text-[#edf1f5] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable tree */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        <nav aria-label="Основная навигация" className="space-y-0.5">
          <button
            type="button"
            onClick={() => handleNav({kind: 'home'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'home'}))}
          >
            <Home className="w-4 h-4 shrink-0 text-[#7cd9fc]" />
            <span className="truncate">Главная</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({kind: 'wave'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'wave'}))}
          >
            <Radio className="w-4 h-4 shrink-0 text-[#1c85e2]" />
            <span className="truncate">Моя волна</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({kind: 'discover'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'discover'}))}
          >
            <Search className="w-4 h-4 shrink-0 text-[#a6b2be]" />
            <span className="truncate">Поиск онлайн</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({kind: 'all'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'all'}))}
          >
            <Music className="w-4 h-4 shrink-0 text-[#7ce0cf]" />
            <span className="flex-1 text-left truncate">Все треки</span>
            <span className="text-[11px] font-mono tabular-nums text-[#6d7885]">{totalTracks}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({kind: 'favorites'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'favorites'}))}
          >
            <Heart className="w-4 h-4 shrink-0 text-[#e3a1a8]" />
            <span className="flex-1 text-left truncate">Избранное</span>
            <span className="text-[11px] font-mono tabular-nums text-[#6d7885]">{favoriteCount}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav({kind: 'queue'})}
            className={navItemClass(isViewEqual(activeView, {kind: 'queue'}))}
          >
            <ListMusic className="w-4 h-4 shrink-0 text-[#a6b2be]" />
            <span className="flex-1 text-left truncate">Очередь</span>
            <span className="text-[11px] font-mono tabular-nums text-[#6d7885]">{queueCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSpotifyImport();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-[#a6b2be] hover:bg-[#131a24] hover:text-[#edf1f5] transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c85e2]"
          >
            <CloudDownload className="w-4 h-4 shrink-0 text-[#7cd9fc]" />
            <span className="truncate">Из Spotify</span>
          </button>
        </nav>

        {/* Playlists section */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-1.5">
            <span className="text-[12px] font-semibold text-[#6d7885]">Плейлисты</span>
            <button
              type="button"
              onClick={() => {
                onOpenCreatePlaylist();
                onCloseMobile();
              }}
              title="Создать плейлист"
              aria-label="Создать плейлист"
              className="w-6 h-6 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {playlists.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                onOpenCreatePlaylist();
                onCloseMobile();
              }}
              className="w-full px-2.5 py-2 text-left text-[12px] text-[#6d7885] hover:text-[#a6b2be] rounded-md hover:bg-[#131a24] transition-colors cursor-pointer"
            >
              + Создать первый плейлист
            </button>
          ) : (
            <div className="space-y-0.5">
              {playlists.map((pl) => {
                const active =
                  activeView.kind === 'playlist' && activeView.playlistId === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleNav({kind: 'playlist', playlistId: pl.id})}
                    className={navItemClass(active)}
                  >
                    <CoverArt
                      src={pl.coverUrl}
                      presetId={pl.coverPreset}
                      alt={pl.name}
                      className="w-5 h-5"
                      roundedClass="rounded"
                      iconClassName="w-3 h-3"
                    />
                    <span className="flex-1 text-left truncate">{pl.name}</span>
                    <span className="text-[11px] font-mono tabular-nums text-[#6d7885]">
                      {pl.trackIds.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom local storage bar + utility actions */}
      <div className="px-2.5 pt-2.5 pb-2.5 border-t border-white/[0.06] space-y-2.5">
        <div className="px-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#a6b2be] mb-1.5">
            <span>Медиатека</span>
            <span className="font-mono tabular-nums text-[#6d7885]">
              {formatBytes(storageUsedBytes)}
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-[#2e333a] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1c85e2] transition-transform duration-200 origin-left"
              style={{transform: `scaleX(${usedPercent / 100})`}}
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onImportFiles();
              onCloseMobile();
            }}
            className="flex-1 h-8 px-2.5 flex items-center justify-center gap-1.5 rounded-md bg-[#12283e] hover:bg-[#193855] text-[#edf1f5] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#7cd9fc]" />
            <span>Добавить</span>
          </button>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title="Установить Imbiri на компьютер"
              aria-label="Установить приложение"
              className="h-8 w-8 flex items-center justify-center rounded-md text-[#7cd9fc] hover:bg-[#1d2530] transition-colors cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            title="Настройки и масштаб"
            aria-label="Настройки"
            className="h-8 w-8 flex items-center justify-center rounded-md text-[#a6b2be] hover:text-[#edf1f5] hover:bg-[#1d2530] transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent}</div>

      {/* Mobile / compact window slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#041118]/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
