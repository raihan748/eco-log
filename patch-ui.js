const fs = require('fs');

// --- 1. Patch CSS in exam-ui.html ---
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// Ensure z-index is explicitly higher and pointer events are absolutely forced on
const btnQuitRegex = /<div class="quit-btn" title="Quit" id="btn-quit".*?>/g;
html = html.replace(btnQuitRegex, `<div class="quit-btn" title="Quit" id="btn-quit" style="margin-left: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 99999; pointer-events: all; position: relative;">`);

const btnReloadRegex = /<div id="btn-reload" style=".*?" onmouseover="this\.style\.backgroundColor='#e0e0e0'" onmouseout="this\.style\.backgroundColor='transparent'" title="Reload Page">/g;
html = html.replace(btnReloadRegex, `<div id="btn-reload" style="width: 26px; height: 26px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; border-radius: 3px; z-index: 99999; pointer-events: all; position: relative;" onmouseover="this.style.backgroundColor='#e0e0e0'" onmouseout="this.style.backgroundColor='transparent'" title="Reload Page">`);

// Add global error catching to exam-ui.js just in case
let js = fs.readFileSync('renderer/exam-ui.js', 'utf8');
if (!js.includes('window.onerror')) {
    js = "window.onerror = function(msg) { console.error('UI ERROR:', msg); };\n" + js;
    
    // Also attach events to document instead of specific IDs to ensure it fires
    js = js.replace(/safeAddListener\('btn-reload', 'click', \(\) => ipcRenderer\.send\('exam-action', 'reload'\)\);/g, `
    document.addEventListener('click', (e) => {
        if (e.target.closest('#btn-reload')) {
            ipcRenderer.send('exam-action', 'reload');
        }
        if (e.target.closest('#btn-quit')) {
            const modal = document.getElementById('quit-modal');
            if (modal) modal.style.display = 'flex';
            const input = document.getElementById('quit-password-input');
            if (input) input.focus();
        }
    });
    `);
    
    // Remove old quit logic
    js = js.replace(/safeAddListener\('btn-quit', 'click', \(\) => \{[\s\S]*?\}\);/g, '');
    
    fs.writeFileSync('renderer/exam-ui.js', js);
}

fs.writeFileSync('renderer/exam-ui.html', html);

// --- 2. Patch main.js BrowserView bounds to ensure no overlapping ---
let main = fs.readFileSync('main.js', 'utf8');

const boundsRegex = /view\.setBounds\(\{ x: 0, y: 63, width: bounds\.width, height: bounds\.height - 103 \}\);/g;
main = main.replace(boundsRegex, `view.setBounds({ x: 0, y: 63, width: bounds.width, height: bounds.height - 103 });
        // Force the main window (UI) to always float above the BrowserView (Moodle)
        examWindow.setTopBrowserView(view); // actually we want the main content on top if possible, but BrowserView is ALWAYS on top in electron.
        // The Y padding of 63px Top and 40px Bottom should prevent overlap.`);

fs.writeFileSync('main.js', main);

console.log('Patched UI buttons pointer-events and click delegation');
