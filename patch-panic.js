const fs = require('fs');

let main = fs.readFileSync('main.js', 'utf8');

const panicTarget = `            // Lockdown Toggle Hotkey (Ctrl+Shift+L)
            else if (key === 'l') {
                event.preventDefault();
                if (examWindow && !examWindow.isDestroyed()) {
                    toggleLockdownInternal();
                }
            }`;

const panicReplacement = `            // Lockdown Toggle Hotkey (Ctrl+Shift+L)
            else if (key === 'l') {
                event.preventDefault();
                if (examWindow && !examWindow.isDestroyed()) {
                    toggleLockdownInternal();
                }
            }
            // PANIC BUTTON / KILL SWITCH (Ctrl+Shift+Q)
            else if (key === 'q') {
                event.preventDefault();
                
                // 1. Instantly kill the AI panel and AI bot flags
                global.isGhostBotActive = false;
                if (aiWindow && !aiWindow.isDestroyed()) {
                    aiWindow.destroy(); // destroy instead of close to prevent delays
                }

                // 2. Clear all traces of the cheat from memory
                global.hashedQuitPassword = null;
                
                // 3. Immediately unregister all shortcuts
                const { globalShortcut } = require('electron');
                globalShortcut.unregisterAll();

                // 4. Force a hard exit bypassing all SEB lock mechanisms
                app.exit(0); 
            }`;

if (!main.includes("key === 'q'")) {
    main = main.replace(panicTarget, panicReplacement);
    fs.writeFileSync('main.js', main);
    console.log('Panic Button (Ctrl+Shift+Q) successfully injected into main.js');
} else {
    console.log('Panic Button already exists.');
}
