const fs = require('fs');

// --- Patch main.js ---
let main = fs.readFileSync('main.js', 'utf8');

// 1. Remove all loading/response IPC sends from main.js input handler
main = main.replace(/if \(examWindow && !examWindow\.isDestroyed\(\)\) {\s*examWindow\.webContents\.send\('ai-stealth-loading'[^\)]*\);\s*}/g, '');
main = main.replace(/if \(examWindow && !examWindow\.isDestroyed\(\)\) {\s*examWindow\.webContents\.send\('ai-stealth-response'[^\)]*\);\s*}/g, '');

// 2. Rewrite ai-stealth-query to click radio button silently
const stealthTarget = /ipcMain\.on\('ai-stealth-query'[\s\S]*?\}\);\n/m;
const stealthReplacement = `ipcMain.on('ai-stealth-query', async (event, questionText) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;
    try {
        let prompt = "Tugasmu HANYA menjawab soal pilihan ganda berikut dengan SATU HURUF abjad opsi yang paling benar (contoh: A, B, C, D, atau E). JANGAN BERIKAN TEKS LAIN APAPUN. HANYA SATU HURUF!\\n\\n" + questionText;
        let reply = await ollamaChat(prompt);
        reply = reply.trim().toUpperCase();
        const match = reply.match(/[A-E]/);
        if (match) {
            const letter = match[0];
            const targetIndex = letter.charCodeAt(0) - 65;
            await view.webContents.executeJavaScript(\`
                (function() {
                    const queBlocks = Array.from(document.querySelectorAll('.que'));
                    const targetQue = queBlocks.length > 0 ? queBlocks[0] : document;
                    const answerBlock = targetQue.querySelector('.answer') || targetQue.querySelector('.ablock');
                    if (!answerBlock) return;
                    const inputs = Array.from(answerBlock.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
                    if (\${targetIndex} < inputs.length) {
                        inputs[\${targetIndex}].click();
                    }
                })()
            \`);
        }
    } catch (e) {}
});\n`;
main = main.replace(stealthTarget, stealthReplacement);

// 3. Remove stealth toasts from auto-pilot
main = main.replace(/examWindow\.webContents\.send\('ai-stealth-response'[^\)]*\);/g, '');
main = main.replace(/examWindow\.webContents\.send\('ai-stealth-loading'[^\)]*\);/g, '');

fs.writeFileSync('main.js', main);


// --- Patch inject.js ---
let inject = fs.readFileSync('inject.js', 'utf8');

// 1. Remove showStealthToast calls
inject = inject.replace(/showStealthToast\([^)]+\);/g, '');

// 2. Remove showStealthToast definition and ipc listeners
const toastRegex = /function showStealthToast[\s\S]*?ipcRenderer\.on\('ai-stealth-loading', \(\) => \{\s*\}\);/m;
inject = inject.replace(toastRegex, '');

fs.writeFileSync('inject.js', inject);
console.log('Patched main.js and inject.js for silent backend operation');
