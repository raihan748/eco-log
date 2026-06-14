const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('examAPI', {
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
    getSebUserAgent: () => ipcRenderer.invoke('get-seb-user-agent'),
    openExam: (url) => ipcRenderer.send('open-exam', url),
    openSettings: () => ipcRenderer.send('open-settings'),
    loadSebFile: () => ipcRenderer.send('load-seb-file'),
    onSebFileLoaded: (callback) => ipcRenderer.on('seb-file-loaded', (event, path) => callback(path))
});
