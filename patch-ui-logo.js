const fs = require('fs');
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// Increase logo size significantly
html = html.replace('width: 30px; height: 30px;', 'width: 45px; height: 45px;');

fs.writeFileSync('renderer/exam-ui.html', html);
console.log('Logo resized');
