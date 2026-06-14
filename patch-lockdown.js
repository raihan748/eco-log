const fs = require('fs');

let main = fs.readFileSync('main.js', 'utf8');

const targetLockdown = `function toggleLockdownInternal() {
    if (!examWindow || examWindow.isDestroyed()) return false;
    isLockdown = !isLockdown;
    
    if (isLockdown) {
        // Enter lockdown
        examWindow.setFullScreen(true);
        examWindow.setAlwaysOnTop(true, 'screen-saver');
        examWindow.setMenuBarVisibility(false);
        examWindow.setSkipTaskbar(true);
        
        // Hide AI panel
        if (aiWindow && !aiWindow.isDestroyed()) {
            aiWindow.hide();
        }
    } else {
        // Exit lockdown
        examWindow.setFullScreen(false);
        examWindow.setAlwaysOnTop(false);
        examWindow.setSkipTaskbar(false);
    }
    return isLockdown;
}`;

const replacementLockdown = `function toggleLockdownInternal() {
    if (!examWindow || examWindow.isDestroyed()) return false;
    isLockdown = !isLockdown;
    
    if (isLockdown) {
        // Enter lockdown
        examWindow.setKiosk(true); // Super lockdown mode
        examWindow.setFullScreen(true);
        examWindow.setAlwaysOnTop(true, 'screen-saver');
        examWindow.setMenuBarVisibility(false);
        examWindow.setSkipTaskbar(true);
        
        try {
            globalShortcut.register('Super', () => {}); // Block Windows Key
            globalShortcut.register('CommandOrControl+Esc', () => {}); // Block Ctrl+Esc
            globalShortcut.register('Alt+Esc', () => {}); // Block Alt+Esc
        } catch(e) {}

        // Hide AI panel
        if (aiWindow && !aiWindow.isDestroyed()) {
            aiWindow.hide();
        }
    } else {
        // Exit lockdown
        examWindow.setKiosk(false);
        examWindow.setFullScreen(false);
        examWindow.setAlwaysOnTop(false);
        examWindow.setSkipTaskbar(false);
        
        try {
            globalShortcut.unregister('Super');
            globalShortcut.unregister('CommandOrControl+Esc');
            globalShortcut.unregister('Alt+Esc');
        } catch(e) {}
    }
    return isLockdown;
}`;

main = main.replace(targetLockdown, replacementLockdown);
fs.writeFileSync('main.js', main);

console.log('Patched Kiosk Mode and Windows Key Blocker');
