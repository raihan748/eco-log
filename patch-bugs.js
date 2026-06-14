const fs = require('fs');

let main = fs.readFileSync('main.js', 'utf8');

// 1. Remove duplicate 'did-finish-load' blocks
const duplicateBlock = `    // Ghost Bot Navigation Loop
    view.webContents.on('did-finish-load', () => {
        if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
            
            setTimeout(() => {
                if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
                    view.webContents.send('trigger-auto-pilot-ai');
                }
            }, 3000);
        }
    });

`;

// We replace the first occurrence to remove it, or just use regex to remove duplicates.
let splitBlocks = main.split('// Ghost Bot Navigation Loop');
if (splitBlocks.length > 2) {
    // It exists more than once. Reconstruct it but only keep one.
    // Actually, safer to just replace exactly the duplicated text
    let firstPart = main.indexOf('// Ghost Bot Navigation Loop');
    let secondPart = main.indexOf('// Ghost Bot Navigation Loop', firstPart + 1);
    if (secondPart > -1) {
        let blockString = main.substring(firstPart, secondPart);
        main = main.replace(blockString, ''); // Removes the first block
    }
}

// 2. Remove any remaining examWindow.webContents.send
main = main.replace(/examWindow\.webContents\.send\([^;]+;/g, '');

fs.writeFileSync('main.js', main);
console.log('Fixed duplicated loop and removed remaining toasts');
