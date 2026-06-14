const fs = require('fs');
let code = fs.readFileSync('inject.js', 'utf8');

code = code.replace(/âš  ï¸  /g, "?? ");
code = code.replace(/â ³ /g, "? ");
code = code.replace(/ðŸš€ /g, "?? ");

fs.writeFileSync('inject.js', code);
