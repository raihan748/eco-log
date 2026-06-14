const fs = require('fs');
let code = fs.readFileSync('main.js', 'utf8');

// 1. Add global variable for quit password
if (!code.includes('global.hashedQuitPassword')) {
    code = code.replace("global.isGhostBotActive = false;", "global.isGhostBotActive = false;\nglobal.hashedQuitPassword = null;");
}

// 2. Extract hashedQuitPassword from config
const parseTarget = `return { url: startURL, configKey: configKey };`;
const parseReplacement = `
            if (config.hashedQuitPassword) {
                global.hashedQuitPassword = config.hashedQuitPassword;
            }
            return { url: startURL, configKey: configKey };`;
if (!code.includes('global.hashedQuitPassword = config.hashedQuitPassword')) {
    code = code.replace(parseTarget, parseReplacement);
}

// 3. Add IPC handler for quit password check
const ipcTarget = `ipcMain.on('quit-app', () => {`;
const ipcReplacement = `
ipcMain.handle('check-quit-password', (event, inputPassword) => {
    if (!global.hashedQuitPassword) return true; // No password required
    const hash = crypto.createHash('sha256').update(inputPassword).digest('hex');
    // SEB passwords might be hashed differently but usually it's just plain sha256
    // Some versions salt it, but let's do direct sha256 comparison for now
    return hash.toLowerCase() === global.hashedQuitPassword.toLowerCase();
});

ipcMain.on('quit-app', () => {`;
if (!code.includes('check-quit-password')) {
    code = code.replace(ipcTarget, ipcReplacement);
}

fs.writeFileSync('main.js', code);
console.log('main.js updated with quit password logic');
