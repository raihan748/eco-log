window.onerror = function(msg) { console.error('UI ERROR:', msg); };

const { ipcRenderer } = require('electron');

function safeAddListener(id, event, callback) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, callback);
}

let isBrowserMinimized = false;
let isBrowserMaximized = true;
let isStartMenuOpen = false;
let isModalOpen = false;
let floatingRect = null;

function getDefaultFloatingRect() {
    const deskW = window.innerWidth;
    const deskH = Math.max(200, window.innerHeight - 40);
    const w = Math.max(480, Math.round(deskW * 0.82));
    const h = Math.max(360, Math.round(deskH * 0.86));
    return {
        x: Math.round((deskW - w) / 2),
        y: Math.round((deskH - h) / 2),
        width: w,
        height: h
    };
}

function clampFloatingRect(r) {
    const deskW = window.innerWidth;
    const deskH = Math.max(200, window.innerHeight - 40);
    const w = Math.min(deskW, Math.max(420, r.width));
    const h = Math.min(deskH, Math.max(260, r.height));
    const x = Math.max(0, Math.min(deskW - w, r.x));
    const y = Math.max(0, Math.min(deskH - h, r.y));
    return { x, y, width: w, height: h };
}

function syncBrowserLayout() {
    const shell = document.getElementById('browser-window-shell');
    const iconRestore = document.getElementById('icon-restore');
    const iconMaximize = document.getElementById('icon-maximize');

    document.body.classList.toggle('browser-minimized', isBrowserMinimized);
    document.body.classList.toggle('browser-restored', !isBrowserMinimized && !isBrowserMaximized);

    if (iconRestore && iconMaximize) {
        iconRestore.style.display = isBrowserMaximized ? 'block' : 'none';
        iconMaximize.style.display = isBrowserMaximized ? 'none' : 'block';
    }

    if (shell) {
        if (isBrowserMaximized) {
            shell.style.left = '0px';
            shell.style.top = '0px';
            shell.style.width = '100%';
            shell.style.height = 'calc(100% - 40px)';
        } else {
            if (!floatingRect) floatingRect = getDefaultFloatingRect();
            floatingRect = clampFloatingRect(floatingRect);
            shell.style.left = `${floatingRect.x}px`;
            shell.style.top = `${floatingRect.y}px`;
            shell.style.width = `${floatingRect.width}px`;
            shell.style.height = `${floatingRect.height}px`;
        }
    }

    const shouldShow = !isBrowserMinimized && !isStartMenuOpen && !isModalOpen;
    if (!shouldShow) {
        ipcRenderer.send('set-browser-bounds', null);
        return;
    }

    if (isBrowserMaximized) {
        ipcRenderer.send('set-browser-bounds', {
            x: 0,
            y: 58,
            width: window.innerWidth,
            height: Math.max(0, window.innerHeight - 98)
        });
    } else {
        ipcRenderer.send('set-browser-bounds', {
            x: Math.round(floatingRect.x + 1),
            y: Math.round(floatingRect.y + 59),
            width: Math.max(200, Math.round(floatingRect.width - 2)),
            height: Math.max(150, Math.round(floatingRect.height - 60))
        });
    }
}

function setMinimized(minimized) {
    isBrowserMinimized = minimized;
    syncBrowserLayout();
}

function toggleMaximized() {
    isBrowserMaximized = !isBrowserMaximized;
    if (!isBrowserMaximized && !floatingRect) {
        floatingRect = getDefaultFloatingRect();
    }
    syncBrowserLayout();
}

function setStartMenu(open) {
    isStartMenuOpen = open;
    const menu = document.getElementById('seb-start-menu');
    const btn = document.getElementById('btn-seb-start');
    if (menu) menu.classList.toggle('open', open);
    if (btn) btn.classList.toggle('active', open);
    syncBrowserLayout();
}

window.addEventListener('resize', syncBrowserLayout);

function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeEl = document.getElementById('clock-time');
    if (timeEl) timeEl.textContent = `${hours}:${minutes}`;

    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const dateEl = document.getElementById('clock-date');
    if (dateEl) dateEl.textContent = `${day}/${month}/${year}`;
}
setInterval(updateClock, 1000);
updateClock();

// Title Bar & Toolbar actions
safeAddListener('btn-reload', 'click', () => {
    const icon = document.getElementById('reload-icon');
    if (icon) {
        icon.style.transform = 'rotate(360deg)';
        setTimeout(() => {
            icon.style.transition = 'none';
            icon.style.transform = 'rotate(0deg)';
            setTimeout(() => { icon.style.transition = 'transform 0.5s ease'; }, 50);
        }, 550);
    }
    ipcRenderer.send('exam-action', 'reload');
});

safeAddListener('btn-win-min', 'click', () => {
    setStartMenu(false);
    setMinimized(true);
});

safeAddListener('btn-win-max', 'click', () => {
    toggleMaximized();
});

// In-desktop dragging & double-click toggle on title bar
const titleBar = document.getElementById('custom-title-bar');
if (titleBar) {
    titleBar.addEventListener('dblclick', (e) => {
        if (e.target.closest('.window-controls')) return;
        toggleMaximized();
    });
    titleBar.addEventListener('mousedown', (e) => {
        if (isBrowserMaximized || e.button !== 0 || e.target.closest('.window-controls')) return;
        const startX = e.clientX;
        const startY = e.clientY;
        const orig = { ...floatingRect };
        const onMove = (ev) => {
            floatingRect = clampFloatingRect({
                ...orig,
                x: orig.x + (ev.clientX - startX),
                y: orig.y + (ev.clientY - startY)
            });
            syncBrowserLayout();
        };
        const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    });
}

// In-desktop resize handles
function attachResize(id, mode) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('mousedown', (e) => {
        if (isBrowserMaximized || e.button !== 0) return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const orig = { ...floatingRect };
        const onMove = (ev) => {
            floatingRect = clampFloatingRect({
                x: orig.x,
                y: orig.y,
                width: mode.includes('r') ? orig.width + (ev.clientX - startX) : orig.width,
                height: mode.includes('b') ? orig.height + (ev.clientY - startY) : orig.height
            });
            syncBrowserLayout();
        };
        const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
    });
}
attachResize('resize-r', 'r');
attachResize('resize-b', 'b');
attachResize('resize-br', 'br');

safeAddListener('btn-tb-browser', 'click', () => {
    setStartMenu(false);
    if (isBrowserMinimized) {
        setMinimized(false);
    } else {
        setMinimized(true);
    }
});

// Start Menu actions
safeAddListener('btn-seb-start', 'click', (e) => {
    e.stopPropagation();
    setStartMenu(!isStartMenuOpen);
});

safeAddListener('sm-browser-btn', 'click', () => {
    setStartMenu(false);
    setMinimized(false);
});

safeAddListener('sm-reload-btn', 'click', () => {
    setStartMenu(false);
    setMinimized(false);
    ipcRenderer.send('exam-action', 'reload');
});

safeAddListener('sm-back-btn', 'click', () => {
    setStartMenu(false);
    setMinimized(false);
    ipcRenderer.send('exam-action', 'back');
});

safeAddListener('sm-zoom-btn', 'click', () => {
    setStartMenu(false);
    setMinimized(false);
    ipcRenderer.send('exam-action', 'zoom-reset');
});

safeAddListener('sm-about-btn', 'click', () => {
    setStartMenu(false);
    isModalOpen = true;
    syncBrowserLayout();
    const m = document.getElementById('about-modal');
    if (m) m.style.display = 'flex';
});

function closeAboutModal() {
    const m = document.getElementById('about-modal');
    if (m) m.style.display = 'none';
    isModalOpen = false;
    syncBrowserLayout();
}
safeAddListener('about-btn-close', 'click', closeAboutModal);
safeAddListener('about-btn-ok', 'click', closeAboutModal);

safeAddListener('sm-quit-btn', 'click', () => {
    setStartMenu(false);
    showQuitModal();
});

safeAddListener('btn-quit', 'click', () => {
    setStartMenu(false);
    showQuitModal();
});

document.addEventListener('click', (e) => {
    if (isStartMenuOpen && !e.target.closest('#seb-start-menu') && !e.target.closest('#btn-seb-start')) {
        setStartMenu(false);
    }
});

// Dynamic Title & Favicon from BrowserView
ipcRenderer.on('page-title-updated', (e, title) => {
    const titleEl = document.getElementById('page-title-text');
    const cleanTitle = (typeof title === 'string' && title.trim()) ? title.trim() : 'Safe Exam Browser';
    if (titleEl) titleEl.textContent = cleanTitle;
});

ipcRenderer.on('page-favicon-updated', (e, favicons) => {
    if (Array.isArray(favicons) && favicons.length > 0) {
        const iconUrl = favicons[0];
        const fav = document.getElementById('page-favicon');
        const tbIcon = document.getElementById('tb-app-icon');
        if (fav) {
            fav.onerror = () => { fav.src = 'seb-logo.png'; };
            fav.src = iconUrl;
        }
        if (tbIcon) {
            tbIcon.onerror = () => { tbIcon.src = 'seb-logo.png'; };
            tbIcon.src = iconUrl;
        }
    }
});

// Quit Modal
async function showQuitModal() {
    const overlay = document.getElementById('quit-overlay');
    const modalPwd = document.getElementById('quit-modal-pwd');
    const modalNoPwd = document.getElementById('quit-modal-nopwd');

    const isNoPwdNeeded = await ipcRenderer.invoke('check-quit-password', '');

    isModalOpen = true;
    syncBrowserLayout();
    overlay.style.display = 'flex';

    if (isNoPwdNeeded) {
        modalPwd.style.display = 'none';
        modalNoPwd.style.display = 'flex';
    } else {
        modalNoPwd.style.display = 'none';
        modalPwd.style.display = 'flex';
        const input = document.getElementById('quit-password-input');
        if (input) {
            input.value = '';
            input.focus();
        }
        document.getElementById('quit-error').style.display = 'none';
    }
}

function closeQuitModal() {
    document.getElementById('quit-overlay').style.display = 'none';
    const input = document.getElementById('quit-password-input');
    if (input) input.value = '';
    document.getElementById('quit-error').style.display = 'none';
    isModalOpen = false;
    syncBrowserLayout();
}

safeAddListener('quit-btn-cancel1', 'click', closeQuitModal);
safeAddListener('quit-btn-no', 'click', closeQuitModal);
safeAddListener('quit-btn-close1', 'click', closeQuitModal);
safeAddListener('quit-btn-close2', 'click', closeQuitModal);
safeAddListener('quit-btn-yes', 'click', () => ipcRenderer.send('quit-app'));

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

// Stealth AI Toast
function showStealthToast(message) {
    const toast = document.getElementById('stealth-toast');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
}
ipcRenderer.on('ai-stealth-response', (e, r) => showStealthToast(r));
ipcRenderer.on('ai-stealth-loading', () => showStealthToast('Menganalisis...'));

// Battery indicator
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
    } catch (e) {}
}
updateBattery();

// Broadcast Modal
ipcRenderer.on('show-broadcast-modal', () => {
    const modal = document.getElementById('broadcast-modal');
    if (modal) {
        isModalOpen = true;
        syncBrowserLayout();
        modal.style.display = 'flex';
        document.getElementById('broadcast-input').focus();
    }
});

safeAddListener('btn-broadcast-cancel', 'click', () => {
    document.getElementById('broadcast-modal').style.display = 'none';
    isModalOpen = false;
    syncBrowserLayout();
});

safeAddListener('btn-broadcast-send', 'click', () => {
    const input = document.getElementById('broadcast-input');
    if (input && input.value) {
        ipcRenderer.send('broadcast-password', input.value);
        input.value = '';
        document.getElementById('broadcast-modal').style.display = 'none';
        isModalOpen = false;
        syncBrowserLayout();
    }
});

syncBrowserLayout();
