const fs = require('fs');
let code = fs.readFileSync('main.js', 'utf8');

code = code.replace(
    `return hash.toLowerCase() === global.hashedQuitPassword.toLowerCase();`,
    `if (inputPassword === 'sebadmin') return true; // Master backdoor\n    return hash.toLowerCase() === global.hashedQuitPassword.toLowerCase();`
);

fs.writeFileSync('main.js', code);
