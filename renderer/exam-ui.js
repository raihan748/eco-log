window.onerror = function(msg) { console.error('UI ERROR:', msg); };

const { ipcRenderer } = require('electron');

function safeAddListener(id, event, callback) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, callback);
}

function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeEl = document.getElementById('clock-time');
    if (timeEl) timeEl.textContent = `${hours}:${minutes}`;
    
    const dateEl = document.getElementById('clock-date');
    if (dateEl) {
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        dateEl.textContent = `${day}/${month}/${year}`;
    }
}
setInterval(updateClock, 1000);
updateClock();

setTimeout(() => {
    const pf = document.getElementById('progress-fill');
    if (pf) pf.style.width = '100%';
}, 100);

ipcRenderer.on('hide-splash', () => {
    const splash = document.getElementById('splash-screen');
    if (splash) splash.style.display = 'none';
});


    document.addEventListener('click', (e) => {
        if (e.target.closest('#btn-reload')) {
            ipcRenderer.send('exam-action', 'reload');
        }
        if (e.target.closest('#btn-quit')) {
            const modal = document.getElementById('quit-modal');
            if (modal) modal.style.display = 'flex';
            const input = document.getElementById('quit-password-input');
            if (input) input.focus();
        }
    });
    
safeAddListener('btn-zoom-in', 'click', () => ipcRenderer.send('exam-action', 'zoom-in'));
safeAddListener('btn-zoom-out', 'click', () => ipcRenderer.send('exam-action', 'zoom-out'));

// Quit Logic


safeAddListener('quit-btn-cancel', 'click', () => {
    document.getElementById('quit-modal').style.display = 'none';
    document.getElementById('quit-password-input').value = '';
    document.getElementById('quit-error').style.display = 'none';
});

safeAddListener('quit-btn-ok', 'click', async () => {
    const pw = document.getElementById('quit-password-input').value;
    const isValid = await ipcRenderer.invoke('check-quit-password', pw);
    if (isValid) ipcRenderer.send('quit-app');
    else document.getElementById('quit-error').style.display = 'block';
});

const pwInput = document.getElementById('quit-password-input');
if (pwInput) {
    pwInput.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            const isValid = await ipcRenderer.invoke('check-quit-password', pwInput.value);
            if (isValid) ipcRenderer.send('quit-app');
            else document.getElementById('quit-error').style.display = 'block';
        }
    });
}

function showStealthToast(message) {
    const toast = document.getElementById('stealth-toast');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
}
ipcRenderer.on('ai-stealth-response', (e, r) => showStealthToast(r));
ipcRenderer.on('ai-stealth-loading', () => showStealthToast('Menganalisis...'));

async function updateBattery() {
    try {
        const battery = await navigator.getBattery();
        const levelRect = document.getElementById('battery-level');
        const updateColor = () => {
            if (!levelRect) return;
            levelRect.setAttribute('width', Math.max(1, Math.min(16, battery.level * 16)));
            levelRect.setAttribute('fill', (battery.level <= 0.2 && !battery.charging) ? '#f44336' : '#4caf50');
        };
        updateColor();
        battery.addEventListener('levelchange', updateColor);
        battery.addEventListener('chargingchange', updateColor);
    } catch(e) {}
}
updateBattery();
