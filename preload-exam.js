const { contextBridge, ipcRenderer } = require('electron');

// Get the real config key from the main process
const realConfigKey = ipcRenderer.sendSync('get-config-key');

// Mimic SEB's JavaScript bridge that exam websites may check for
contextBridge.exposeInMainWorld('SafeExamBrowser', {
    version: '3.0.1.163',
    security: {
        configKey: realConfigKey,
        browserExamKey: realConfigKey,
        updateKeys: function(callback) {
            // Delay callback to simulate async key generation
            setTimeout(() => {
                if (callback) callback();
            }, 50);
        }
    }
});

// Some exam platforms check for this
contextBridge.exposeInMainWorld('seb', {
    isRunning: true,
    version: '3.0.1.163'
});

// AI Assistant API
contextBridge.exposeInMainWorld('aiAPI', {
    sendMessage: (message) => ipcRenderer.invoke('ai-chat', message),
    isAvailable: () => ipcRenderer.invoke('ai-available'),
    toggleLockdown: () => ipcRenderer.invoke('toggle-lockdown'),
    readScreen: () => ipcRenderer.invoke('read-screen')
});
