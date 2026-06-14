const fs = require('fs');

// --- 1. Patch inject.js ---
let inject = fs.readFileSync('inject.js', 'utf8');

// Add mouse tracking at the top of the function
if (!inject.includes('window.__mouseX = 0;')) {
    inject = inject.replace('(function(){', '(function(){\n    window.__mouseX = 0;\n    window.__mouseY = 0;\n    document.addEventListener("mousemove", (e) => { window.__mouseX = e.clientX; window.__mouseY = e.clientY; });\n');
}

// Replace trigger-stealth-ai logic
const stealthRegex = /ipcRenderer\.on\('trigger-stealth-ai', \(\) => \{[\s\S]*?ipcRenderer\.send\('ai-stealth-query', questionText\);\n    \}\);/m;

const stealthReplacement = `ipcRenderer.on('trigger-stealth-ai', () => {
        let questionText = '';
        let queIndex = 0;

        // Find the question block under the mouse
        const hoveredElement = document.elementFromPoint(window.__mouseX, window.__mouseY);
        let targetQue = hoveredElement ? hoveredElement.closest('.que') : null;

        // If mouse is not over a question, try to find the first one on screen
        if (!targetQue) {
            const allQues = document.querySelectorAll('.que');
            if (allQues.length > 0) targetQue = allQues[0];
        }

        if (targetQue) {
            const qtextNode = targetQue.querySelector('.qtext');
            const answerNode = targetQue.querySelector('.answer') || targetQue.querySelector('.ablock');
            
            // Check for images in the block
            if (targetQue.querySelector('img')) {
                return; // Silent skip for images
            }

            if (qtextNode) {
                questionText = 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\\n';
                if (answerNode) {
                    questionText += 'Opsi:\\n' + (answerNode.innerText || answerNode.textContent).trim();
                }
            }

            // Find index of targetQue in all que blocks
            const queBlocks = Array.from(document.querySelectorAll('.que'));
            queIndex = queBlocks.indexOf(targetQue);
            if (queIndex === -1) queIndex = 0;
        } else {
            questionText = window.getSelection().toString() || document.body.innerText.substring(0, 1000);
        }

        if (questionText.trim().length < 5) return;

        ipcRenderer.send('ai-stealth-query', JSON.stringify({ text: questionText, index: queIndex }));
    });`;

inject = inject.replace(stealthRegex, stealthReplacement);
fs.writeFileSync('inject.js', inject);

// --- 2. Patch main.js ---
let main = fs.readFileSync('main.js', 'utf8');

const mainStealthRegex = /ipcMain\.on\('ai-stealth-query', async \(event, questionText\) => \{[\s\S]*?\}\);/m;

const mainStealthReplacement = `ipcMain.on('ai-stealth-query', async (event, payloadJson) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;
    try {
        const payload = JSON.parse(payloadJson);
        const questionText = payload.text;
        const targetQueIndex = payload.index || 0;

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
                    const targetQue = queBlocks.length > \${targetQueIndex} ? queBlocks[\${targetQueIndex}] : document;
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
});`;

main = main.replace(mainStealthRegex, mainStealthReplacement);
fs.writeFileSync('main.js', main);

console.log('Patched inject.js and main.js for mouse-targeted single-shot stealth mode');
