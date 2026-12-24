const {app, BrowserWindow, nativeTheme, shell} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const WINDOW_STATE_FILE = 'window-state.json';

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

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
