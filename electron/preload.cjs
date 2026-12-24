const {contextBridge} = require('electron');

contextBridge.exposeInMainWorld('imbiriDesktop', {
  isElectron: true,
  platform: process.platform,
});
