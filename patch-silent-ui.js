const fs = require('fs');

let js = fs.readFileSync('renderer/exam-ui.js', 'utf8');
const toastRegex = /function showStealthToast[\s\S]*?ipcRenderer\.on\('ai-stealth-loading'[\s\S]*?\}\);/m;
js = js.replace(toastRegex, '');
fs.writeFileSync('renderer/exam-ui.js', js);

let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');
html = html.replace(/<div id="stealth-toast"[\s\S]*?<\/div>/, '');
fs.writeFileSync('renderer/exam-ui.html', html);

console.log('Removed stealth-toast from UI files');
