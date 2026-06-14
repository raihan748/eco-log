const fs = require('fs');

let main = fs.readFileSync('main.js', 'utf8');

const targetLockdown = `try {
            globalShortcut.register('Super', () => {}); // Block Windows Key
            globalShortcut.register('CommandOrControl+Esc', () => {}); // Block Ctrl+Esc
            globalShortcut.register('Alt+Esc', () => {}); // Block Alt+Esc
        } catch(e) {}`;

const replacementLockdown = `try {
            // Block System Keys
            globalShortcut.register('Super', () => {}); 
            globalShortcut.register('CommandOrControl+Esc', () => {}); 
            globalShortcut.register('Alt+Esc', () => {}); 
            
            // Block Screenshots
            globalShortcut.register('PrintScreen', () => {});
            globalShortcut.register('Alt+PrintScreen', () => {});
            globalShortcut.register('CommandOrControl+PrintScreen', () => {});
            globalShortcut.register('Super+PrintScreen', () => {}); // Win+PrtScn
            globalShortcut.register('Super+Shift+S', () => {}); // Snipping Tool
            
            // Block F-Keys (F1-F12)
            for(let i=1; i<=12; i++) {
                globalShortcut.register('F'+i, () => {});
            }
        } catch(e) {}`;

const targetExit = `try {
            globalShortcut.unregister('Super');
            globalShortcut.unregister('CommandOrControl+Esc');
            globalShortcut.unregister('Alt+Esc');
        } catch(e) {}`;

const replacementExit = `try {
            globalShortcut.unregister('Super');
            globalShortcut.unregister('CommandOrControl+Esc');
            globalShortcut.unregister('Alt+Esc');
            
            globalShortcut.unregister('PrintScreen');
            globalShortcut.unregister('Alt+PrintScreen');
            globalShortcut.unregister('CommandOrControl+PrintScreen');
            globalShortcut.unregister('Super+PrintScreen');
            globalShortcut.unregister('Super+Shift+S');
            
            for(let i=1; i<=12; i++) {
                globalShortcut.unregister('F'+i);
            }
        } catch(e) {}`;

main = main.replace(targetLockdown, replacementLockdown);
main = main.replace(targetExit, replacementExit);

fs.writeFileSync('main.js', main);
console.log('Patched extra keys for Lockdown Mode');
