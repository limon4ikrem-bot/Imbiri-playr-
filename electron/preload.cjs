const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('imbiriDesktop', {
  isElectron: true,
  platform: process.platform,
  getPendingAudioFiles: () => ipcRenderer.invoke('imbiri:consume-pending-files'),
  onOpenAudioFiles: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payloads) => {
      if (Array.isArray(payloads)) {
        callback(payloads);
      }
    };
    ipcRenderer.on('imbiri:open-audio-files', listener);
    return () => {
      ipcRenderer.removeListener('imbiri:open-audio-files', listener);
    };
  },
});
