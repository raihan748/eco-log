const fs = require('fs');

let code = fs.readFileSync('inject.js', 'utf8');

// Patch 1: trigger-stealth-ai
const stealthAiTarget = `        if (qtextDivs && qtextDivs.length > 0) {
            // Get the last visible question
            questionText = qtextDivs[0].innerText;
            
            // Try to get options
            const answersDiv = document.querySelector('.answer');
            if (answersDiv) {
                questionText += '\\n' + answersDiv.innerText;
            }
        }`;

const stealthAiReplacement = `        if (qtextDivs && qtextDivs.length > 0) {
            const answersDiv = document.querySelector('.answer');
            
            // Check for images in question or options
            const hasImg = qtextDivs[0].querySelector('img') || (answersDiv && answersDiv.querySelector('img'));
            if (hasImg) {
                showStealthToast('Soal gambar di-skip.');
                return;
            }

            // Get the last visible question
            questionText = qtextDivs[0].innerText;
            
            // Try to get options
            if (answersDiv) {
                questionText += '\\n' + answersDiv.innerText;
            }
        }`;

code = code.replace(stealthAiTarget, stealthAiReplacement);

// Patch 2: trigger-auto-pilot-ai
const autopilotTarget = `                if (qtextNode) {
                    let text = 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\\n';
                    if (answerNode) {
                        text += 'Opsi:\\n' + (answerNode.innerText || answerNode.textContent).trim();
                    }
                    questions.push({ index: i, text: text });
                }`;

const autopilotReplacement = `                if (qtextNode) {
                    // Check for images in the entire question block
                    if (que.querySelector('img')) {
                        continue; // Skip image questions
                    }

                    let text = 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\\n';
                    if (answerNode) {
                        text += 'Opsi:\\n' + (answerNode.innerText || answerNode.textContent).trim();
                    }
                    questions.push({ index: i, text: text });
                }`;

code = code.replace(autopilotTarget, autopilotReplacement);

fs.writeFileSync('inject.js', code);
console.log('Patched inject.js to skip images');
