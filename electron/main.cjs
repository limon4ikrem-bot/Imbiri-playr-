const {app, BrowserWindow, ipcMain, nativeTheme, shell} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const WINDOW_STATE_FILE = 'window-state.json';
const MAX_AUDIO_FILE_BYTES = 250 * 1024 * 1024;
const AUDIO_MIME_BY_EXT = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
};

let mainWindow = null;
let pendingAudioPaths = [];

function extractAudioPaths(argv) {
  if (!Array.isArray(argv)) return [];
  const results = [];
  for (const raw of argv) {
    if (typeof raw !== 'string' || !raw || raw.startsWith('-')) continue;
    const ext = path.extname(raw).toLowerCase();
    if (!AUDIO_MIME_BY_EXT[ext]) continue;
    try {
      const resolved = path.resolve(raw);
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        results.push(resolved);
      }
    } catch {
      // ignore inaccessible paths
    }
  }
  return results;
}

function readAudioPayloads(filePaths) {
  const payloads = [];
  for (const filePath of filePaths) {
    try {
      const ext = path.extname(filePath).toLowerCase();
      const mimeType = AUDIO_MIME_BY_EXT[ext];
      if (!mimeType) continue;
      const stat = fs.statSync(filePath);
      if (!stat.isFile() || stat.size > MAX_AUDIO_FILE_BYTES) continue;
      const buffer = fs.readFileSync(filePath);
      payloads.push({
        name: path.basename(filePath),
        mimeType,
        data: new Uint8Array(buffer),
      });
    } catch {
      // ignore unreadable files
    }
  }
  return payloads;
}

function focusMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function deliverAudioPaths(paths) {
  const unique = Array.from(new Set(paths));
  if (unique.length === 0) return;
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isLoading()) {
    const payloads = readAudioPayloads(unique);
    if (payloads.length > 0) {
      mainWindow.webContents.send('imbiri:open-audio-files', payloads);
    }
    focusMainWindow();
  } else {
    pendingAudioPaths.push(...unique);
  }
}

function readWindowState() {
  try {
    const filePath = path.join(app.getPath('userData'), WINDOW_STATE_FILE);
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (
      typeof raw.width === 'number' &&
      typeof raw.height === 'number' &&
      raw.width >= 380 &&
      raw.height >= 480
    ) {
      return raw;
    }
  } catch {
    // ignore corrupted state file
  }
  return null;
}

function saveWindowState(win) {
  try {
    if (win.isDestroyed()) return;
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    const filePath = path.join(app.getPath('userData'), WINDOW_STATE_FILE);
    fs.writeFileSync(
      filePath,
      JSON.stringify({...bounds, isMaximized}, null, 2),
      'utf8',
    );
  } catch {
    // ignore write failures
  }
}

function createWindow() {
  nativeTheme.themeSource = 'dark';

  const saved = readWindowState();
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');

  const win = new BrowserWindow({
    title: 'Imbiri',
    width: saved?.width ?? 1280,
    height: saved?.height ?? 800,
    x: typeof saved?.x === 'number' ? saved.x : undefined,
    y: typeof saved?.y === 'number' ? saved.y : undefined,
    minWidth: 380,
    minHeight: 500,
    backgroundColor: '#041118',
    darkTheme: true,
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow = win;
  win.setMenuBarVisibility(false);

  if (saved?.isMaximized) {
    win.maximize();
  }

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('close', () => {
    saveWindowState(win);
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  win.webContents.setWindowOpenHandler(({url}) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return {action: 'deny'};
  });

  const devUrl = process.env.IMBIRI_DEV_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.setAppUserModelId('app.imbiri.player');

// Queue initial command-line audio files (Windows/Linux cold start)
pendingAudioPaths.push(...extractAudioPaths(process.argv.slice(app.isPackaged ? 1 : 2)));

// macOS file association launch/open handler
app.on('open-file', (event, filePath) => {
  event.preventDefault();
  const valid = extractAudioPaths([filePath]);
  if (valid.length > 0) {
    deliverAudioPaths(valid);
  }
});

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    const valid = extractAudioPaths(commandLine.slice(app.isPackaged ? 1 : 2));
    if (valid.length > 0) {
      deliverAudioPaths(valid);
    } else {
      focusMainWindow();
    }
  });

  ipcMain.handle('imbiri:consume-pending-files', () => {
    if (pendingAudioPaths.length === 0) return [];
    const batch = Array.from(new Set(pendingAudioPaths));
    pendingAudioPaths = [];
    return readAudioPayloads(batch);
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
