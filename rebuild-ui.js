const fs = require('fs');

// 1. REWRITE exam-ui.js completely to be 100% crash-proof
const newJS = `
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
    if (timeEl) timeEl.textContent = \`\${hours}:\${minutes}\`;
    
    const dateEl = document.getElementById('clock-date');
    if (dateEl) {
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        dateEl.textContent = \`\${day}/\${month}/\${year}\`;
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

safeAddListener('btn-reload', 'click', () => ipcRenderer.send('exam-action', 'reload'));
safeAddListener('btn-zoom-in', 'click', () => ipcRenderer.send('exam-action', 'zoom-in'));
safeAddListener('btn-zoom-out', 'click', () => ipcRenderer.send('exam-action', 'zoom-out'));

// Quit Logic
safeAddListener('btn-quit', 'click', () => {
    const modal = document.getElementById('quit-modal');
    if (modal) modal.style.display = 'flex';
    const input = document.getElementById('quit-password-input');
    if (input) input.focus();
});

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
`;
fs.writeFileSync('renderer/exam-ui.js', newJS);

// 2. REWRITE exam-ui.html to include Title Bar and Reload Bar properly
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// Strip out existing top-bar and taskbar
html = html.replace(/<div id="top-bar"[\s\S]*?<\/div>\s*<\/div>/, '');
html = html.replace(/<div id="taskbar"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/, ''); // try to remove broken taskbar

// We will just do a clean HTML rebuild from body
const bodyRegex = /<body>[\s\S]*<\/body>/;

const newBody = `<body>

    <!-- 1. Custom Title Bar -->
    <div id="custom-title-bar" style="position: absolute; top: 0; left: 0; width: 100%; height: 28px; background-color: #e5e5e5; display: flex; align-items: center; padding-left: 10px; box-sizing: border-box; border-bottom: 1px solid #ccc; z-index: 100;">
        <div style="width: 16px; height: 16px; background-color: #666; border-radius: 2px; margin-right: 8px; display: flex; align-items: center; justify-content: center;">
            <svg viewBox="0 0 24 24" fill="white" style="width: 12px; height: 12px;"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/></svg>
        </div>
        <div style="font-size: 13px; color: #333; font-family: 'Segoe UI', sans-serif;">Log in to the site | AFISGO</div>
    </div>

    <!-- 2. Reload Toolbar -->
    <div id="top-bar" style="position: absolute; top: 28px; left: 0; width: 100%; height: 35px; background-color: #f5f5f5; border-bottom: 1px solid #cccccc; display: flex; align-items: center; padding-left: 10px; z-index: 100;">
        <div id="btn-reload" style="width: 26px; height: 26px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; border-radius: 3px;" onmouseover="this.style.backgroundColor='#e0e0e0'" onmouseout="this.style.backgroundColor='transparent'" title="Reload Page">
            <svg viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
        </div>
    </div>

    <!-- 3. Taskbar -->
    <div id="taskbar" style="position: absolute; bottom: 0; left: 0; width: 100%; height: 40px; background-color: #f0f0f0; border-top: 1px solid #cccccc; display: flex; justify-content: space-between; align-items: center; box-sizing: border-box; padding: 0 15px; z-index: 200; user-select: none;">
        <div class="tb-left" style="display: flex; align-items: center; gap: 15px;">
            <div class="sys-icon" title="SEB">
                <img src="images.jpeg" style="width: 45px; height: 45px; border-radius: 4px; object-fit: contain;">
            </div>
        </div>
        
        <div class="tb-right" style="display: flex; align-items: center; gap: 15px; margin-right: 10px;">
            <div class="sys-icon" title="Battery" style="margin-right: 5px;">
                <svg viewBox="0 0 20 10" width="24" height="12">
                    <rect x="0" y="0" width="18" height="10" fill="none" stroke="#333" stroke-width="1" rx="1"></rect>
                    <rect id="battery-level" x="1" y="1" width="16" height="8" fill="#4caf50" rx="0.5"></rect>
                    <rect x="18" y="3" width="2" height="4" fill="#333"></rect>
                </svg>
            </div>
            
            <div class="clock-time" style="font-size: 12px; font-weight: 600; color: #333;">ENG</div>

            <div class="clock-container" style="display: flex; flex-direction: column; align-items: flex-end; justify-content: center; line-height: 1.2;">
                <div class="clock-time" id="clock-time" style="font-size: 12px; font-weight: 600; color: #333;">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 11px; font-weight: 500; color: #555;">08/06/2026</div>
            </div>
            
            <div class="quit-btn" title="Quit" id="btn-quit" style="margin-left: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 999; pointer-events: auto;">
                <svg viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 20px; height: 20px; pointer-events: none;">
                    <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                    <line x1="12" y1="2" x2="12" y2="12"></line>
                </svg>
            </div>
        </div>
    </div>

    <div id="stealth-toast" style="position: absolute; bottom: 50px; right: 20px; background-color: rgba(20, 20, 20, 0.9); color: white; padding: 12px 24px; border-radius: 6px; font-size: 15px; font-weight: 600; z-index: 300; opacity: 0; transition: opacity 0.3s ease; pointer-events: none;"></div>

    <!-- Quit Password Modal -->
    <div id="quit-modal" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); z-index: 9999; justify-content: center; align-items: center;">
        <div style="background-color: white; border: 1px solid #0078d7; width: 350px; padding: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.2); font-family: 'Segoe UI', Tahoma, sans-serif;">
            <div style="font-size: 14px; color: #003399; font-weight: 600; margin-bottom: 15px;">Safe Exam Browser</div>
            <div style="font-size: 12px; margin-bottom: 10px;">Enter quit password:</div>
            <input type="password" id="quit-password-input" style="width: 100%; padding: 5px; margin-bottom: 15px; border: 1px solid #ccc; box-sizing: border-box;" autocomplete="off">
            <div id="quit-error" style="color: red; font-size: 11px; margin-bottom: 10px; display: none;">Incorrect password!</div>
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
                <button id="quit-btn-ok" style="padding: 4px 15px; background-color: #e1e1e1; border: 1px solid #adadad; cursor: pointer;">OK</button>
                <button id="quit-btn-cancel" style="padding: 4px 15px; background-color: #e1e1e1; border: 1px solid #adadad; cursor: pointer;">Cancel</button>
            </div>
        </div>
    </div>

    <script src="exam-ui.js"></script>
</body>`;

html = html.replace(bodyRegex, newBody);
fs.writeFileSync('renderer/exam-ui.html', html);

// 3. Update main.js to account for the new 28px + 35px = 63px top gap!
let mainjs = fs.readFileSync('main.js', 'utf8');
mainjs = mainjs.replace(
    'view.setBounds({ x: 0, y: 35, width: bounds.width, height: bounds.height - 75 });',
    'view.setBounds({ x: 0, y: 63, width: bounds.width, height: bounds.height - 103 });'
);
fs.writeFileSync('main.js', mainjs);

console.log('Complete UI rewrite successful');
