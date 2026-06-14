const fs = require('fs');
let code = fs.readFileSync('renderer/exam-ui.js', 'utf8');

// 1. Battery API
const batteryLogic = `
// Real-time Battery
async function updateBattery() {
    try {
        const battery = await navigator.getBattery();
        const levelRect = document.getElementById('battery-level');
        if (levelRect) {
            const width = Math.max(1, Math.min(16, battery.level * 16));
            levelRect.setAttribute('width', width);
            
            if (battery.level <= 0.2 && !battery.charging) {
                levelRect.setAttribute('fill', '#f44336'); // Red
            } else {
                levelRect.setAttribute('fill', '#4caf50'); // Green
            }
        }
        
        battery.addEventListener('levelchange', () => {
            const w = Math.max(1, Math.min(16, battery.level * 16));
            if (levelRect) levelRect.setAttribute('width', w);
            if (levelRect) levelRect.setAttribute('fill', (battery.level <= 0.2 && !battery.charging) ? '#f44336' : '#4caf50');
        });
        battery.addEventListener('chargingchange', () => {
            if (levelRect) levelRect.setAttribute('fill', (battery.level <= 0.2 && !battery.charging) ? '#f44336' : '#4caf50');
        });
    } catch(e) {}
}
updateBattery();
`;
code = code + '\n' + batteryLogic;

// 2. Quit Button Modal Logic
const quitTarget = `document.getElementById('btn-quit').addEventListener('click', () => {
    ipcRenderer.send('quit-app');
});`;

const quitReplacement = `
document.getElementById('btn-quit').addEventListener('click', () => {
    document.getElementById('quit-modal').style.display = 'flex';
    document.getElementById('quit-password-input').focus();
});

document.getElementById('quit-btn-cancel').addEventListener('click', () => {
    document.getElementById('quit-modal').style.display = 'none';
    document.getElementById('quit-password-input').value = '';
    document.getElementById('quit-error').style.display = 'none';
});

document.getElementById('quit-btn-ok').addEventListener('click', async () => {
    const pw = document.getElementById('quit-password-input').value;
    const isValid = await ipcRenderer.invoke('check-quit-password', pw);
    if (isValid) {
        ipcRenderer.send('quit-app');
    } else {
        document.getElementById('quit-error').style.display = 'block';
    }
});

document.getElementById('quit-password-input').addEventListener('keypress', async (e) => {
    if (e.key === 'Enter') {
        const pw = document.getElementById('quit-password-input').value;
        const isValid = await ipcRenderer.invoke('check-quit-password', pw);
        if (isValid) {
            ipcRenderer.send('quit-app');
        } else {
            document.getElementById('quit-error').style.display = 'block';
        }
    }
});
`;

code = code.replace(quitTarget, quitReplacement);

fs.writeFileSync('renderer/exam-ui.js', code);
console.log('exam-ui.js updated');
