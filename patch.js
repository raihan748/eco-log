const fs = require('fs');
let code = fs.readFileSync('main.js', 'utf8');

const startStr = `        const pageText = await examWindow.webContents.executeJavaScript(\``;
const endStr = `        \`);\n        return pageText`;

const startIndex = code.indexOf(startStr) + startStr.length;
const endIndex = code.indexOf(endStr);

const replacement = `
            (function() {
                // 1. If user highlighted text, prioritize that!
                const sel = window.getSelection().toString().trim();
                if (sel) return sel;

                // 2. Try to find Moodle Question blocks (.que)
                const queBlocks = Array.from(document.querySelectorAll('.que'));
                if (queBlocks.length > 0) {
                    let formatted = '';
                    for(let i=0; i<Math.min(queBlocks.length, 3); i++) {
                        const que = queBlocks[i];
                        const qtextNode = que.querySelector('.qtext');
                        const answerNode = que.querySelector('.answer') || que.querySelector('.ablock');
                        
                        if (qtextNode) {
                            formatted += 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\\n';
                            if (answerNode) {
                                formatted += 'Opsi:\\n' + (answerNode.innerText || answerNode.textContent).trim() + '\\n\\n';
                            }
                        }
                    }
                    if (formatted) return 'Tolong jawab soal pilihan ganda berikut dengan sangat presisi. Sebutkan abjad dan teks opsinya langsung:\\n\\n' + formatted.substring(0, 3000);
                }

                // 3. Fallback: Generic text extraction
                const main = document.querySelector('main, [role="main"], .content, #content, .quiz-content, form') || document.body;
                const clone = main.cloneNode(true);
                clone.querySelectorAll('script, style, nav, header, footer, #ai-assistant-panel, #seb-fake-bar').forEach(el => el.remove());
                let text = clone.innerText || clone.textContent;
                text = text.replace(/\\n{3,}/g, '\\n\\n').trim();
                return 'Tolong jawab pertanyaan berikut dengan singkat dan presisi:\\n\\n' + text.substring(0, 3000);
            })()
`;

code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
fs.writeFileSync('main.js', code);
