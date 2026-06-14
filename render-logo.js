const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.whenReady().then(() => {
    const win = new BrowserWindow({ width: 300, height: 300, frame: false, show: false });
    win.loadFile('test-logo.html');
    win.webContents.on('did-finish-load', () => {
        setTimeout(() => {
            win.capturePage().then(image => {
                fs.writeFileSync('C:\\Users\\USER\\.gemini\\antigravity\\brain\\43e55d8b-6125-4bd2-89b2-31d40d412409\\new-logo.png', image.toPNG());
                app.quit();
            });
        }, 500);
    });
});
