const fs = require('fs');
let js = fs.readFileSync('renderer/exam-ui.js', 'utf8');

// 1. Add null checks for zoom buttons
js = js.replace("document.getElementById('btn-zoom-in').addEventListener('click'", "const zIn = document.getElementById('btn-zoom-in'); if (zIn) zIn.addEventListener('click'");
js = js.replace("document.getElementById('btn-zoom-out').addEventListener('click'", "const zOut = document.getElementById('btn-zoom-out'); if (zOut) zOut.addEventListener('click'");

// 2. Add null check for progress fill
js = js.replace("document.getElementById('progress-fill').style.width = '100%';", "const pf = document.getElementById('progress-fill'); if (pf) pf.style.width = '100%';");

fs.writeFileSync('renderer/exam-ui.js', js);
console.log('Fixed JS crashing issues');
