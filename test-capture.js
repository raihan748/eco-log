const { app, BrowserWindow, BrowserView } = require('electron');
const path = require('path');
const fs = require('fs');
app.whenReady().then(() => {
    const win = new BrowserWindow({ width: 1280, height: 720, show: false });
    const view = new BrowserView();
    win.setBrowserView(view);
    view.setBounds({ x: 0, y: 0, width: 1280, height: 720 - 40 });
    
    // Load the taskbar native UI into the main window
    win.loadFile(path.join(__dirname, 'renderer', 'exam-ui.html'));
    
    // Load Moodle into the view
    view.webContents.loadURL('https://afdal.smpit.fityangowa.sch.id/mod/quiz/view.php?id=2033');
    
    view.webContents.on('did-finish-load', () => {
        setTimeout(() => {
            win.capturePage().then(image => {
                fs.writeFileSync('C:\\Users\\USER\\.gemini\\antigravity\\brain\\43e55d8b-6125-4bd2-89b2-31d40d412409\\proof.png', image.toPNG());
                console.log('Capture success');
                app.quit();
            });
        }, 3000);
    });
});
