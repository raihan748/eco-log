const fs = require('fs');
let code = fs.readFileSync('main.js', 'utf8');

// Add global variable
if (!code.includes('global.isGhostBotActive')) {
    code = code.replace("global.examConfigKey = null;", "global.examConfigKey = null;\nglobal.isGhostBotActive = false;");
}

// Add Hotkey
const hotkeyTarget = `            // Auto-Pilot AI Hotkey (Ctrl+Shift+X)
            else if (key === 'x') {`;
            
const hotkeyReplacement = `            // Ghost Bot Hotkey (Ctrl+Shift+B)
            else if (key === 'b') {
                event.preventDefault();
                global.isGhostBotActive = !global.isGhostBotActive;
                if (view && !view.webContents.isDestroyed()) {
                    if (global.isGhostBotActive) {
                        if (examWindow && !examWindow.isDestroyed()) {
                            examWindow.webContents.send('ai-stealth-loading', '?? Ghost Bot AKTIF: Memulai siklus...');
                        }
                        view.webContents.send('trigger-auto-pilot-ai');
                    } else {
                        if (examWindow && !examWindow.isDestroyed()) {
                            examWindow.webContents.send('ai-stealth-response', '?? Ghost Bot DIMATIKAN.');
                        }
                    }
                }
            }
            // Auto-Pilot AI Hotkey (Ctrl+Shift+X)
            else if (key === 'x') {`;

code = code.replace(hotkeyTarget, hotkeyReplacement);

// Add event listener for did-finish-load
const loadEventTarget = `    // Intercept clicks on seb:// links inside the web page`;
const loadEventReplacement = `    // Ghost Bot Navigation Loop
    view.webContents.on('did-finish-load', () => {
        if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
            if (examWindow && !examWindow.isDestroyed()) {
                examWindow.webContents.send('ai-stealth-loading', '?? Halaman dimuat. Menunggu 3 detik...');
            }
            setTimeout(() => {
                if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
                    view.webContents.send('trigger-auto-pilot-ai');
                }
            }, 3000);
        }
    });

    // Intercept clicks on seb:// links inside the web page`;

code = code.replace(loadEventTarget, loadEventReplacement);

// Add logic to click "Next" in ai-auto-pilot-query
const queryTarget = `        // Send final summary toast
        examWindow.webContents.send('ai-stealth-response', '?? Selesai! ' + results.join(' | '));`;

const queryReplacement = `        // Send final summary toast
        examWindow.webContents.send('ai-stealth-response', '?? Selesai! ' + results.join(' | '));
        
        // Ghost Bot Navigation
        if (global.isGhostBotActive) {
            // Wait 1 second before clicking next
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const summaryExists = await view.webContents.executeJavaScript(\`
                !!document.querySelector('.quizsummaryofattempt, .submitbtns')
            \`);
            
            if (summaryExists) {
                global.isGhostBotActive = false;
                examWindow.webContents.send('ai-stealth-response', '?? Halaman terakhir dicapai. Ghost Bot dimatikan demi keamanan.');
            } else {
                examWindow.webContents.send('ai-stealth-loading', '?? Ghost Bot: Lanjut ke halaman berikutnya...');
                const clickedNext = await view.webContents.executeJavaScript(\`
                    (function() {
                        const nextBtn = document.querySelector('input[type="submit"][name="next"], input[value="Next page"], input[value*="Selanjutnya"], button[class*="next"], a[class*="next"]');
                        if (nextBtn) {
                            nextBtn.click();
                            return true;
                        }
                        return false;
                    })()
                \`);
                
                if (!clickedNext) {
                    global.isGhostBotActive = false;
                    examWindow.webContents.send('ai-stealth-response', '?? Ghost Bot: Tombol Next tidak ditemukan. Bot dimatikan.');
                }
            }
        }`;

code = code.replace(queryTarget, queryReplacement);

fs.writeFileSync('main.js', code);
