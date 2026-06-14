const fs = require('fs');
let code = fs.readFileSync('main.js', 'utf8');

if (!code.includes('app.disableHardwareAcceleration()')) {
    code = code.replace("app.whenReady().then(() => {", "app.disableHardwareAcceleration();\n\n    app.whenReady().then(() => {");
    fs.writeFileSync('main.js', code);
    console.log("Hardware acceleration disabled.");
} else {
    console.log("Already disabled.");
}
