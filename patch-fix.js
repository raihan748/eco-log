const fs = require('fs');
let main = fs.readFileSync('main.js', 'utf8');

const garbageRegex = /\);\r?\n\r?\n\s+req\.on\('error', \(e\) => \{[\s\S]*?req\.write\(payload\);\r?\n\s+req\.end\(\);\r?\n\s+\}\);\r?\n\}/g;

main = main.replace(garbageRegex, '');
fs.writeFileSync('main.js', main);
console.log('Fixed syntax error');
