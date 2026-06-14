const fs = require('fs');

let main = fs.readFileSync('main.js', 'utf8');

// Replace the buggy regex in both ai-stealth-query and ai-auto-pilot-query
main = main.replace(/const match = reply\.match\(\/\[A\-E\]\/\);/g, `
        let match = reply.match(/\\b[A-E]\\b/i);
        if (!match) {
            const matches = reply.match(/[A-E]/gi);
            if (matches) match = [matches[matches.length - 1]];
        }
        if (match) {
            match[0] = match[0].toUpperCase();
        }
`);

fs.writeFileSync('main.js', main);
console.log('Patched answer extraction regex in main.js');
