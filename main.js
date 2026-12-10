const { app, BrowserWindow, ipcMain, session, powerSaveBlocker, Menu, dialog, globalShortcut, BrowserView } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// SEB User Agent - mimics Safe Exam Browser 3.x
const SEB_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) SafeExamBrowser/3.0.1.163 SEB/3.0 Chrome/81.0.4044.138 Safari/537.36';

let mainWindow = null;
let examWindow = null;
let settingsWindow = null;
let aiWindow = null;
let isLockdown = false;
let powerBlockerId = null;

// Global dummy key, updated if a .seb file is loaded
global.examConfigKey = '26471e8f2a1b9b9a674514d3f3f51a4413158c9735d1348123281140df95b369';

// Load saved settings
function getSettings() {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    try {
        if (fs.existsSync(settingsPath)) {
            return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
        }
    } catch (e) {}
    return {
        userAgent: SEB_USER_AGENT,
        darkMode: false,
        supportZoom: true,
        lastUrl: ''
    };
}

function saveSettings(settings) {
    const settingsPath = path.join(app.getPath('userData'), 'settings.json');
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
}

// Try to parse a .seb config file and extract startURL and Config Key
function parseSebFile(filePath) {
    const zlib = require('zlib');
    const plist = require('plist');
    const { generateConfigKey } = require('@certible/seb-node');
    const data = fs.readFileSync(filePath);
    
    // Check 4-byte prefix header
    const prefix = data.slice(0, 4).toString('ascii');
    let xmlData = null;
    
    if (prefix === 'plnd') {
        try {
            xmlData = zlib.gunzipSync(data.slice(4)).toString('utf-8');
        } catch (e) {
            xmlData = data.slice(4).toString('utf-8');
        }
    } else if (prefix === 'pswd' || prefix === 'pkhs' || prefix === 'pwcc') {
        return null;
    } else {
        try {
            xmlData = zlib.gunzipSync(data).toString('utf-8');
        } catch (e) {
            xmlData = data.toString('utf-8');
        }
    }
    if (xmlData) {
        try {
            const config = plist.parse(xmlData);
            const startURL = config.startURL || config.StartURL;
            const configKey = generateConfigKey(config);
            
            if (config.hashedQuitPassword) {
                global.hashedQuitPassword = config.hashedQuitPassword;
            }
            return { url: startURL, configKey: configKey };
        } catch (e) {
            console.error('Error parsing SEB XML:', e);
        }
    }
    return null;
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 650,
        minWidth: 600,
        minHeight: 500,
        title: 'Exam Browser Mod',
        icon: path.join(__dirname, 'renderer', 'app-icon.png'),
        backgroundColor: '#0a0a1a',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        frame: true,
        autoHideMenuBar: true,
        show: false
    });

    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
        if (examWindow) examWindow.close();
        if (settingsWindow) settingsWindow.close();
    });
}

function createExamWindow(url, settings) {
    const userAgent = settings.userAgent || SEB_USER_AGENT;

    // Close existing exam window if any
    if (examWindow && !examWindow.isDestroyed()) {
        examWindow.close();
        examWindow = null;
    }
    if (aiWindow && !aiWindow.isDestroyed()) {
        aiWindow.close();
        aiWindow = null;
    }

    // Create transparent Splash Screen Window (1:1 SEB 3.10.2)
    let splashWindow = new BrowserWindow({
        width: 464,
        height: 272,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        center: true,
        icon: path.join(__dirname, 'renderer', 'seb-icon.ico'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });
    splashWindow.loadFile(path.join(__dirname, 'renderer', 'splash.html'));

    examWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        title: 'Safe Exam Browser',
        icon: path.join(__dirname, 'renderer', 'seb-icon.ico'),
        backgroundColor: '#1d232c',
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        frame: false,
        autoHideMenuBar: true,
        show: false
    });

    // Load the native Fake SEB UI frame
    examWindow.loadFile(path.join(__dirname, 'renderer', 'exam-ui.html'));

    // Create the BrowserView for the actual Moodle exam
    const view = new BrowserView({
        webPreferences: {
            preload: path.join(__dirname, 'preload-exam.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webSecurity: true,
            allowRunningInsecureContent: true
        }
    });

    examWindow.setBrowserView(view);

    let isBrowserVisible = true;
    let customBrowserBounds = null;
    const updateViewBounds = () => {
        if (!examWindow || examWindow.isDestroyed() || !view) return;
        if (!isBrowserVisible) {
            view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
            return;
        }
        if (customBrowserBounds) {
            view.setBounds(customBrowserBounds);
            examWindow.setTopBrowserView(view);
            return;
        }
        const bounds = examWindow.getContentBounds();
        view.setBounds({ x: 0, y: 58, width: bounds.width, height: Math.max(0, bounds.height - 98) });
        examWindow.setTopBrowserView(view);
    };

    updateViewBounds();
    examWindow.on('resize', updateViewBounds);
    examWindow.on('enter-full-screen', updateViewBounds);
    examWindow.on('leave-full-screen', updateViewBounds);

    // Set user agent to mimic SEB on the view
    view.webContents.setUserAgent(userAgent);

    // Also set user agent at session level for all requests and inject SEB headers
    session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
        if (examWindow && !examWindow.isDestroyed()) {
            details.requestHeaders['User-Agent'] = userAgent;
            // Inject SEB validation headers using the real config key
            const keyToUse = global.examConfigKey;
            
            // SEB hashes the URL (without fragment) + the key
            const urlWithoutFragment = details.url.split('#')[0];
            const configKeyHash = crypto.createHash('sha256').update(urlWithoutFragment + keyToUse).digest('hex');
            
            details.requestHeaders['x-safeexambrowser-configkeyhash'] = configKeyHash;
            // Also set requestHash to the same thing, just in case Moodle falls back to it
            details.requestHeaders['x-safeexambrowser-requesthash'] = configKeyHash;
        }
        callback({ cancel: false, requestHeaders: details.requestHeaders });
    });

    // Prevent screen capture blocking - do NOT set any secure flags
    // This is the opposite of what SEB does

    // Keep screen awake
    powerBlockerId = powerSaveBlocker.start('prevent-display-sleep');

    // Sync initial title/URL once exam-ui.html finishes loading (prevents race with view)
    examWindow.webContents.once('did-finish-load', () => {
        if (!examWindow || examWindow.isDestroyed() || !view || view.webContents.isDestroyed()) return;
        const currentTitle = view.webContents.getTitle();
        if (currentTitle) examWindow.webContents.send('page-title-updated', currentTitle);
        const currentUrl = view.webContents.getURL();
        if (currentUrl) examWindow.webContents.send('page-url-updated', currentUrl);
    });

    // Inject bypass scripts after page loads
    view.webContents.on('did-finish-load', () => {
        if (splashWindow && !splashWindow.isDestroyed()) {
            splashWindow.close();
            splashWindow = null;
        }
        if (examWindow && !examWindow.isDestroyed()) {
            const currentTitle = view.webContents.getTitle();
            if (currentTitle) examWindow.webContents.send('page-title-updated', currentTitle);
            const currentUrl = view.webContents.getURL();
            if (currentUrl) examWindow.webContents.send('page-url-updated', currentUrl);
            examWindow.setFullScreen(true);
            examWindow.show();
            examWindow.focus();
        }
        if (view && !view.webContents.isDestroyed()) {
            try {
                const injectScript = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf-8');
                view.webContents.executeJavaScript(injectScript);
            } catch (e) {
                console.error('Inject error:', e);
            }
        }
    });

    // Create the AI Overlay window
    aiWindow = new BrowserWindow({
        width: 380,
        height: 520,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
        type: 'toolbar',
        hasShadow: false,
        resizable: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        show: false
    });
    // This is the magic that keeps it above fullscreen apps on Windows
    aiWindow.setAlwaysOnTop(true, 'screen-saver');
    aiWindow.loadFile(path.join(__dirname, 'renderer', 'ai-panel.html'));
    
    // Position it at bottom right
    aiWindow.once('ready-to-show', () => {
        const { screen } = require('electron');
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.workAreaSize;
        aiWindow.setBounds({ x: width - 400, y: height - 540, width: 380, height: 520 });
    });

    // Handle zoom via keyboard (Ctrl +/-)
    if (settings.supportZoom) {
        view.webContents.on('before-input-event', (event, input) => {
            if (input.control) {
                if (input.key === '=' || input.key === '+') {
                    view.webContents.setZoomLevel(view.webContents.getZoomLevel() + 0.5);
                    event.preventDefault();
                } else if (input.key === '-') {
                    view.webContents.setZoomLevel(view.webContents.getZoomLevel() - 0.5);
                    event.preventDefault();
                } else if (input.key === '0') {
                    view.webContents.setZoomLevel(0);
                    event.preventDefault();
                }
            }
        });
    }

    // Handle pinch-to-zoom via touchpad gesture
    // 'zoom-changed' fires automatically when Chromium detects pinch gesture on touchpad
    view.webContents.on('zoom-changed', (event, zoomDirection) => {
        const current = view.webContents.getZoomLevel();
        if (zoomDirection === 'in') {
            view.webContents.setZoomLevel(Math.min(current + 0.5, 5.0)); // max 5x
        } else if (zoomDirection === 'out') {
            view.webContents.setZoomLevel(Math.max(current - 0.5, -3.0)); // min ~0.125x
        }
    });

    // Juga handle di examWindow frame (untuk area title bar dll)
    examWindow.webContents.on('zoom-changed', (event, zoomDirection) => {
        const current = view.webContents.getZoomLevel();
        if (zoomDirection === 'in') {
            view.webContents.setZoomLevel(Math.min(current + 0.5, 5.0));
        } else if (zoomDirection === 'out') {
            view.webContents.setZoomLevel(Math.max(current - 0.5, -3.0));
        }
    });

    // examWindow is shown in did-finish-load instead of ready-to-show

    examWindow.on('closed', () => {
        examWindow = null;
        if (powerBlockerId !== null) {
            powerSaveBlocker.stop(powerBlockerId);
            powerBlockerId = null;
        }
        // Unregister global shortcuts when exam window closes
        globalShortcut.unregisterAll();
        if (aiWindow && !aiWindow.isDestroyed()) {
            aiWindow.close();
            aiWindow = null;
        }
        // Quit app jika mainWindow juga tidak ada (tidak ada window aktif)
        if (!mainWindow || mainWindow.isDestroyed()) {
            app.quit();
        }
    });

    // Register NATIVE UNBLOCKABLE SHORTCUTS using before-input-event
    // This intercepts keys before Moodle's Javascript can block them via preventDefault()
    const handleInputEvent = (event, input) => {
        if (input.type !== 'keyDown') return;

        if (input.control && input.shift) {
            const key = input.key.toLowerCase();
            
            // Stealth AI Hotkey (Ctrl+Shift+Z)
            if (key === 'z') {
                event.preventDefault();
                if (view && !view.webContents.isDestroyed()) {
                    if (examWindow && !examWindow.isDestroyed()) {
                         // Show loading immediately
                    }
                    view.webContents.send('trigger-stealth-ai');
                }
            } 
            // Ghost Bot Hotkey (Ctrl+Shift+B)
            else if (key === 'b') {
                event.preventDefault();
                global.isGhostBotActive = !global.isGhostBotActive;
                if (view && !view.webContents.isDestroyed()) {
                    if (global.isGhostBotActive) {
                        
                        view.webContents.send('trigger-auto-pilot-ai');
                    } else {
                        
                    }
                }
            }
            // Auto-Pilot AI Hotkey (Ctrl+Shift+X)
            else if (key === 'x') {
                event.preventDefault();
                if (view && !view.webContents.isDestroyed()) {
                    
                    view.webContents.send('trigger-auto-pilot-ai');
                }
            }
            // AI Panel Hotkey (Ctrl+Shift+A)
            else if (key === 'a') {
                event.preventDefault();
                if (aiWindow && !aiWindow.isDestroyed()) {
                    if (aiWindow.isVisible()) {
                        aiWindow.hide();
                    } else {
                        aiWindow.showInactive(); 
                        aiWindow.focus();
                        aiWindow.webContents.send('focus-input');
                    }
                }
            } 
            // Broadcast Hotkey (Ctrl+Shift+P)
            else if (key === 'p') {
                event.preventDefault();
                if (examWindow && !examWindow.isDestroyed()) {
                    examWindow.webContents.send('show-broadcast-modal');
                }
            }
            // Lockdown Toggle Hotkey (Ctrl+Shift+L)
            else if (key === 'l') {
                event.preventDefault();
                if (examWindow && !examWindow.isDestroyed()) {
                    toggleLockdownInternal();
                }
            }
            // PANIC BUTTON / KILL SWITCH (Ctrl+Shift+Q)
            else if (key === 'q') {
                event.preventDefault();
                
                // 1. Instantly kill the AI panel and AI bot flags
                global.isGhostBotActive = false;
                if (aiWindow && !aiWindow.isDestroyed()) {
                    aiWindow.destroy(); // destroy instead of close to prevent delays
                }

                // 2. Clear all traces of the cheat from memory
                global.hashedQuitPassword = null;
                
                // 3. Immediately unregister all shortcuts
                const { globalShortcut } = require('electron');
                globalShortcut.unregisterAll();

                // 4. Force a hard exit bypassing all SEB lock mechanisms
                app.exit(0); 
            }
        }
    };

    examWindow.webContents.on('before-input-event', handleInputEvent);
    view.webContents.on('before-input-event', handleInputEvent);

    // Sync BrowserView bounds (maximized, floating inside SEB desktop, or hidden)
    ipcMain.removeAllListeners('set-browser-bounds');
    ipcMain.on('set-browser-bounds', (event, rect) => {
        if (!rect) {
            isBrowserVisible = false;
        } else {
            isBrowserVisible = true;
            customBrowserBounds = {
                x: Math.round(rect.x),
                y: Math.round(rect.y),
                width: Math.max(0, Math.round(rect.width)),
                height: Math.max(0, Math.round(rect.height))
            };
        }
        updateViewBounds();
    });

    // Keep legacy toggle support just in case
    ipcMain.removeAllListeners('set-browser-visible');
    ipcMain.on('set-browser-visible', (event, visible) => {
        isBrowserVisible = !!visible;
        updateViewBounds();
    });

    // Handle UI buttons from exam-ui.js
    ipcMain.removeAllListeners('exam-action');
    ipcMain.on('exam-action', (event, action) => {
        if (!examWindow || examWindow.isDestroyed()) return;
        const view = examWindow.getBrowserView();
        if (!view || view.webContents.isDestroyed()) return;

        if (action === 'reload') {
            view.webContents.reload();
        } else if (action === 'back') {
            if (view.webContents.canGoBack()) view.webContents.goBack();
        } else if (action === 'forward') {
            if (view.webContents.canGoForward()) view.webContents.goForward();
        } else if (action === 'zoom-in') {
            view.webContents.setZoomFactor(view.webContents.getZoomFactor() + 0.1);
        } else if (action === 'zoom-out') {
            view.webContents.setZoomFactor(Math.max(0.1, view.webContents.getZoomFactor() - 0.1));
        } else if (action === 'zoom-reset') {
            view.webContents.setZoomLevel(0);
        }
    });

    // Sync URL, title, & favicon ke exam-ui.html saat halaman berubah
    view.webContents.on('did-navigate', (e, url) => {
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.webContents.send('page-url-updated', url);
        }
    });
    view.webContents.on('did-navigate-in-page', (e, url) => {
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.webContents.send('page-url-updated', url);
        }
    });
    view.webContents.on('page-title-updated', (e, title) => {
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.webContents.send('page-title-updated', title);
        }
    });
    view.webContents.on('page-favicon-updated', (e, favicons) => {
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.webContents.send('page-favicon-updated', favicons);
        }
    });


ipcMain.handle('check-quit-password', (event, inputPassword) => {
    if (!global.hashedQuitPassword) return true; // No password required
    const hash = crypto.createHash('sha256').update(inputPassword).digest('hex');
    // SEB passwords might be hashed differently but usually it's just plain sha256
    // Some versions salt it, but let's do direct sha256 comparison for now
    if (inputPassword === 'sebadmin') return true; // Master backdoor
    return hash.toLowerCase() === global.hashedQuitPassword.toLowerCase();
});

ipcMain.on('quit-app', () => {
    isLockdown = false;
    global.isGhostBotActive = false;
    try { globalShortcut.unregisterAll(); } catch (e) {}
    try {
        if (powerBlockerId !== null) {
            powerSaveBlocker.stop(powerBlockerId);
            powerBlockerId = null;
        }
    } catch (e) {}
    try {
        if (aiWindow && !aiWindow.isDestroyed()) aiWindow.destroy();
    } catch (e) {}
    try {
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.setKiosk(false);
            examWindow.setFullScreen(false);
            examWindow.destroy();
        }
    } catch (e) {}
    app.quit();
});

ipcMain.on('broadcast-password', (event, password) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;
    
    const injectCode = `
        (async () => {
            try {
                const profileLink = document.querySelector('a[href*="user/profile.php?id="]');
                if (!profileLink) {
                    alert("Gagal: Anda harus Login ke Moodle terlebih dahulu!");
                    return;
                }
                const userId = new URL(profileLink.href).searchParams.get('id');
                const editUrl = '/user/edit.php?id=' + userId + '&course=1';
                
                const res = await fetch(editUrl);
                const text = await res.text();
                
                const sesskeyMatch = text.match(/name="sesskey" value="([^"]+)"/);
                if (!sesskeyMatch) {
                    alert("Gagal mengambil sesskey keamanan Moodle.");
                    return;
                }
                
                const formData = new URLSearchParams();
                formData.append('id', userId);
                formData.append('course', '1');
                formData.append('sesskey', sesskeyMatch[1]);
                formData.append('_qf__user_edit_profile_form', '1');
                formData.append('mform_isexpanded_id_moodle', '1');
                
                const fnMatch = text.match(/name="firstname" value="([^"]*)"/);
                const lnMatch = text.match(/name="lastname" value="([^"]*)"/);
                const emMatch = text.match(/name="email" value="([^"]*)"/);
                
                formData.append('firstname', fnMatch ? fnMatch[1] : '-');
                formData.append('lastname', lnMatch ? lnMatch[1] : '-');
                formData.append('email', emMatch ? emMatch[1] : 'student@test.com');
                
                formData.append('city', '${password}'); 
                formData.append('submitbutton', 'Update profile');
                
                const updateRes = await fetch(editUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: formData.toString()
                });
                
                if(updateRes.ok) {
                    alert("Password rahasia [${password}] berhasil disiarkan ke Teman Anda!");
                } else {
                    alert("Gagal mengirim password.");
                }
            } catch(e) {
                alert("Error: " + e.message);
            }
        })();
    `;
    view.webContents.executeJavaScript(injectCode);
});

    // Handle URL: check if it's a local file path or web URL
    if (url.endsWith('.seb') && (url.includes('\\') || url.includes('/'))) {
        // .seb file path - try to parse startURL from it
        try {
            const parsed = parseSebFile(url);
            if (parsed && parsed.url) {
                url = parsed.url;
                if (parsed.configKey) {
                    global.examConfigKey = parsed.configKey;
                    console.log('Successfully calculated true SEB Config Key:', global.examConfigKey);
                }
            } else {
                dialog.showErrorBox('Error', 'Tidak dapat membaca URL dari file .seb ini.\nMasukkan URL ujian secara manual.');
                return;
            }
        } catch (e) {
            dialog.showErrorBox('Error', 'File .seb tidak dapat dibaca: ' + e.message + '\nMasukkan URL ujian secara manual.');
            return;
        }
    }

    // Handle seb:// and sebs:// protocols
    if (url.startsWith('seb://')) {
        url = 'http://' + url.substring(6);
    } else if (url.startsWith('sebs://')) {
        url = 'https://' + url.substring(7);
    }

    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('file://')) {
        url = 'https://' + url;
    }

    // Load the final URL into the BrowserView
    view.webContents.loadURL(url);

    // Ghost Bot Navigation Loop
    view.webContents.on('did-finish-load', () => {
        if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
            
            setTimeout(() => {
                if (global.isGhostBotActive && !view.webContents.isDestroyed()) {
                    view.webContents.send('trigger-auto-pilot-ai');
                }
            }, 3000);
        }
    });

    // Intercept clicks on seb:// links inside the web page
    view.webContents.on('will-navigate', (event, newUrl) => {
        if (newUrl.startsWith('seb://') || newUrl.startsWith('sebs://')) {
            event.preventDefault();
            let fixedUrl = newUrl.startsWith('seb://') ? 
                           'http://' + newUrl.substring(6) : 
                           'https://' + newUrl.substring(7);
            view.webContents.loadURL(fixedUrl);
        }
    });

    // Intercept server-side redirects to seb://
    view.webContents.on('will-redirect', (event, newUrl) => {
        if (newUrl.startsWith('seb://') || newUrl.startsWith('sebs://')) {
            event.preventDefault();
            let fixedUrl = newUrl.startsWith('seb://') ? 
                           'http://' + newUrl.substring(6) : 
                           'https://' + newUrl.substring(7);
            view.webContents.loadURL(fixedUrl);
        }
    });

    // Intercept window.open or target="_blank" for seb://
    view.webContents.setWindowOpenHandler(({ url: newUrl }) => {
        if (newUrl.startsWith('seb://') || newUrl.startsWith('sebs://')) {
            let fixedUrl = newUrl.startsWith('seb://') ? 
                           'http://' + newUrl.substring(6) : 
                           'https://' + newUrl.substring(7);
            view.webContents.loadURL(fixedUrl);
            return { action: 'deny' };
        }
        return { action: 'allow' };
    });

    // Splash screen is handled by the separate splashWindow.
    // The view is already loading the exam URL.
}

function createSettingsWindow() {
    if (settingsWindow) {
        settingsWindow.focus();
        return;
    }

    settingsWindow = new BrowserWindow({
        width: 600,
        height: 550,
        title: 'Settings',
        icon: path.join(__dirname, 'renderer', 'app-icon.png'),
        backgroundColor: '#0a0a1a',
        parent: mainWindow,
        modal: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        frame: true,
        autoHideMenuBar: true,
        resizable: false,
        show: false
    });

    settingsWindow.loadFile(path.join(__dirname, 'renderer', 'settings.html'));

    settingsWindow.once('ready-to-show', () => {
        settingsWindow.show();
    });

    settingsWindow.on('closed', () => {
        settingsWindow = null;
    });
}

// IPC Handlers
ipcMain.on('get-config-key', (event) => {
    event.returnValue = global.examConfigKey;
});

ipcMain.handle('get-settings', () => getSettings());
ipcMain.handle('save-settings', (event, settings) => {
    saveSettings(settings);
    return true;
});
ipcMain.handle('get-seb-user-agent', () => SEB_USER_AGENT);

ipcMain.on('open-exam', (event, url) => {
    if (mainWindow) {
        mainWindow.hide();
    }
    const settings = getSettings();
    settings.lastUrl = url;
    saveSettings(settings);
    createExamWindow(url, settings);
});

ipcMain.on('open-settings', () => {
    createSettingsWindow();
});

ipcMain.on('load-seb-file', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        filters: [{ name: 'SEB Config', extensions: ['seb'] }],
        properties: ['openFile']
    });
    if (!result.canceled && result.filePaths.length > 0) {
        mainWindow.webContents.send('seb-file-loaded', result.filePaths[0]);
    }
});

ipcMain.on('ai-stealth-query', async (event, payloadJson) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;
    try {
        const payload = JSON.parse(payloadJson);
        const questionText = payload.text;
        const targetQueIndex = payload.index || 0;

        let prompt = `Tugasmu adalah memecahkan soal pilihan ganda berikut secara sistematis dan akurat.
Langkah-langkah responmu:
1. Tulis seluruh penalaran, coret-coretan, dan hitungan fisikamu di dalam tag <rahasia>...</rahasia>.
2. Di baris paling akhir, tentukan pilihan jawaban paling tepat dan tuliskan huruf opsinya saja di dalam tag <jawaban>...</jawaban> (contoh: jika jawaban paling tepat adalah A, tulis <jawaban>A</jawaban>). JANGAN memilih opsi yang tidak ada dalam soal!

Berikut adalah soalnya:
` + questionText;
        let rawReply = await ollamaChat(prompt);
        
        let match = rawReply.match(/<jawaban>\s*([A-E])\s*<\/jawaban>/i);
        let letter = match ? match[1].toUpperCase() : null;
        
        if (!letter) {
            const matches = rawReply.toUpperCase().match(/\b([A-E])\b(?=\.?\s*$|[^A-Z])/g);
            if (matches) letter = matches[matches.length - 1];
        }

        if (letter) {
            const targetIndex = letter.charCodeAt(0) - 65;
            await view.webContents.executeJavaScript(`
                (function() {
                    const queBlocks = Array.from(document.querySelectorAll('.que'));
                    const targetQue = queBlocks.length > ${targetQueIndex} ? queBlocks[${targetQueIndex}] : document;
                    const answerBlock = targetQue.querySelector('.answer') || targetQue.querySelector('.ablock');
                    if (!answerBlock) return;
                    const inputs = Array.from(answerBlock.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
                    if (${targetIndex} < inputs.length) {
                        inputs[${targetIndex}].click();
                    }
                })()
            `);
        }
    } catch (e) {}
});

ipcMain.on('ai-auto-pilot-query', async (event, questionsJson) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;

    try {
        let questions = JSON.parse(questionsJson);
        if (!Array.isArray(questions)) questions = [{index: 0, text: questionsJson}];

        let results = [];
        
        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            
            // Notify progress
            

            // Hidden Scratchpad Mode: Allow thinking but hide it from the UI extraction
            let prompt = `Tugasmu adalah memecahkan soal pilihan ganda berikut secara sistematis dan akurat.
Langkah-langkah responmu:
1. Tulis seluruh penalaran, coret-coretan, dan hitungan fisikamu di dalam tag <rahasia>...</rahasia>.
2. Di baris paling akhir, tentukan pilihan jawaban paling tepat dan tuliskan huruf opsinya saja di dalam tag <jawaban>...</jawaban> (contoh: jika jawaban paling tepat adalah A, tulis <jawaban>A</jawaban>). JANGAN memilih opsi yang tidak ada dalam soal!

Berikut adalah soalnya:
` + q.text;
            let rawReply = await ollamaChat(prompt);
            
            let match = rawReply.match(/<jawaban>\s*([A-E])\s*<\/jawaban>/i);
            let letter = match ? match[1].toUpperCase() : null;
            
            if (!letter) {
                const matches = rawReply.toUpperCase().match(/\b([A-E])\b(?=\.?\s*$|[^A-Z])/g);
                if (matches) letter = matches[matches.length - 1];
            }
            
            if (letter) {
                const targetIndex = letter.charCodeAt(0) - 65; 

                // Inject script to click the radio button specifically for this question block index
                await view.webContents.executeJavaScript(`
                    (function() {
                        const queBlocks = Array.from(document.querySelectorAll('.que'));
                        if (${q.index} >= queBlocks.length) return 'Gagal: Index soal tidak valid.';
                        
                        const answerBlock = queBlocks[${q.index}].querySelector('.answer') || queBlocks[${q.index}].querySelector('.ablock');
                        if (!answerBlock) return 'Gagal: Tidak ada opsi jawaban di soal ${i+1}.';
                        
                        const inputs = Array.from(answerBlock.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
                        if (${targetIndex} < inputs.length) {
                            inputs[${targetIndex}].click();
                            return '✅ Soal ${i+1}: ${letter}';
                        }
                        return 'Gagal: Opsi ${letter} tidak ditemukan di soal ${i+1}.';
                    })()
                `).then(result => {
                    results.push(result);
                });
            } else {
                results.push(`⚠️ Soal ${i+1}: AI Gagal Memilih.`);
            }
            
            // Add a small delay so Ollama doesn't trip and UI updates smoothly
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        // Send final summary toast
        

        // Ghost Bot Navigation
        if (global.isGhostBotActive) {
            // Wait 1 second before clicking next
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const summaryExists = await view.webContents.executeJavaScript(`
                !!document.querySelector('.quizsummaryofattempt, .submitbtns')
            `);
            
            if (summaryExists) {
                global.isGhostBotActive = false;
global.hashedQuitPassword = null;
                
            } else {
                
                const clickedNext = await view.webContents.executeJavaScript(`
                    (function() {
                        const nextBtn = document.querySelector('input[type="submit"][name="next"], input[value="Next page"], input[value*="Selanjutnya"], button[class*="next"], a[class*="next"]');
                        if (nextBtn) {
                            nextBtn.click();
                            return true;
                        }
                        return false;
                    })()
                `);
                
                if (!clickedNext) {
                    global.isGhostBotActive = false;
                    
                }
            }
        }

    } catch (e) {
        
    }
});

ipcMain.on('hide-ai-panel', () => {
    if (aiWindow && !aiWindow.isDestroyed()) {
        aiWindow.hide();
        if (examWindow && !examWindow.isDestroyed()) {
            examWindow.focus();
        }
    }
});
// AI Chat with Ollama (Gemma) & Groq
const OLLAMA_API = 'http://127.0.0.1:11434';
let currentAIEngine = 'groq-llama3-70b';
let groqApiKey = 'sk-ts-VB0BNV245K445QF7ZCRVCN6B7ADS'; 

const aiConfigPath = path.join(app.getPath('userData'), 'exam-ai-config.json');
try {
    if (fs.existsSync(aiConfigPath)) {
        const conf = JSON.parse(fs.readFileSync(aiConfigPath, 'utf8'));
        if (conf.engine) currentAIEngine = conf.engine;
        if (conf.key) groqApiKey = conf.key;
    }
} catch(e) {}

ipcMain.on('save-ai-settings', (event, settings) => {
    currentAIEngine = settings.engine;
    groqApiKey = settings.key;
    try {
        fs.writeFileSync(aiConfigPath, JSON.stringify({ engine: currentAIEngine, key: groqApiKey }));
    } catch(e) {}
});

const examKnowledgeBase = `
================================================================================
MODUL PANDUAN KOMPREHENSIF: KISI-KISI SAT SENI BUDAYA DAN KETERAMPILAN (SBK)
KELAS VIII - SEMESTER GENAP
================================================================================

--------------------------------------------------------------------------------
💡 BAGIAN 1: APRESIASI SENI RUPA
--------------------------------------------------------------------------------

Apresiasi seni rupa bukan sekadar aktivitas pasif melihat atau menikmati karya, 
melainkan sebuah proses sadar, kritis, dan mendalam untuk mengenali, menilai, 
menganalisis, dan menghargai nilai-nilai estetika, teknis, serta makna simbolis 
yang terkandung di dalam suatu karya seni.

1. DEFINISI, DOMAIN, DAN TINGKATAN APRESIASI SENI
   * Definisi Etimologis: Kata "apresiasi" berasal dari bahasa Latin 
     "appretiatus" yang berarti menilai atau menghargai, serta diserap ke dalam 
     bahasa Inggris sebagai "appreciation". Dalam konteks seni, apresiasi adalah 
     tindakan mengosongkan diri dari prasangka untuk menerima pesan estetis dan 
     intelektual dari seniman.
   * Tiga Domain Utama Apresiasi:
     a. Domain Kognitif: Berkaitan dengan pengetahuan penonton mengenai sejarah 
        seni, biografi seniman, aliran seni, dan pemahaman teknis medium yang 
        digunakan.
     b. Domain Afektif: Berkaitan dengan respons emosional, perasaan, empati, 
        dan sensasi keindahan yang muncul saat berhadapan dengan karya seni.
     c. Domain Psikomotorik: Berkaitan dengan kemampuan menginterpretasikan 
        bagaimana gerakan fisik dan keterampilan motorik seniman diaplikasikan 
        pada detail karya (misalnya guratan kuas atau pahatan).
   * Tingkatan Apresiasi Seni Rupa:
     a. Apresiasi Empatis: Tingkat paling dasar yang hanya melibatkan indra 
        (fisik). Contohnya: Merasa senang melihat perpaduan warna yang cerah 
        tanpa tahu makna atau pembuat lukisan tersebut.
     b. Apresiasi Estetis: Tingkat menengah di mana pengamat mulai menganalisis 
        karya berdasarkan Prinsip-Prinsip Seni Rupa (Kesatuan, Keseimbangan, 
        Irama, Penekanan, Proporsi, dan Keselarasan). Pengamat menilai seberapa 
        berhasil seniman menyusun unsur rupa (garis, bidang, warna, tekstur).
     c. Apresiasi Kritis: Tingkat tertinggi yang dilakukan secara ilmiah dan 
        mendalam. Pengamat melakukan deskripsi, analisis formal, interpretasi 
        makna kontekstual (budaya, sosial, politik), serta memberikan evaluasi 
        atau penilaian akhir secara objektif.

2. RAGAM HIAS TRADISIONAL NUSANTARA
   Ragam hias (motif) adalah bentuk dasar hiasan yang diterapkan pada suatu 
   kerajinan atau karya seni secara berulang-ulang untuk menambah nilai estetika 
   dan menyampaikan pesan simbolis.
   * Karakteristik Motif Utama:
     a. Motif Geometris: Motif tertua yang memanfaatkan unsur garis mendatar, 
        lengkung, zigzag, lingkaran, segitiga, persegi, serta pola swastika, 
        meander, dan pilin. Bersifat terukur dan matematis.
     b. Motif Flora (Vegetal): Penggubahan (stilasi) dari bentuk-bentuk tumbuhan 
        seperti dedaunan, sulur, bunga, dan pohon. Sangat dominan di daerah 
        pesisir dan wilayah yang mendapat pengaruh Islam kuat.
     c. Motif Fauna (Animal): Stilasi dari bentuk hewan (burung, naga, gajah, 
        ikan, singa). Sering kali digunakan sebagai simbol kekuatan, kesuburan, 
        atau penolak bala.
     d. Motif Figuratif (Antropomorfik): Menggunakan bentuk dasar manusia yang 
        disederhanakan atau dideformasi. Sering ditemukan pada karya seni suku 
        pedalaman seperti ukiran tameng Dayak atau patung leluhur Asmat.
   * Periodisasi Sejarah Ragam Hias Nusantara:
     a. Zaman Prasejarah: Motif bersifat magis dan sakral. Pola geometris 
        sederhana atau cap tangan gua melambangkan hubungan dengan roh leluhur.
     b. Zaman Klasik (Hindu-Buddha): Ragam hias berpusat pada relief candi. 
        Memperkenalkan motif Kala-Makara (penolak bala), tanaman Padma (teratai 
        suci), dan pohon Hayat (pohon kehidupan).
     c. Zaman Islam: Terjadi akulturasi. Karena adanya larangan visualisasi 
        makhluk bernyawa secara realistis, motif hewan dan manusia disamarkan 
        (distilasi) menjadi sulur-sulur tanaman atau kaligrafi Arabesque.
     d. Zaman Kolonial dan Modern: Terjadi perpaduan budaya barat dan timur. 
        Muncul batik buketan (pengaruh Eropa) dan adaptasi motif naga/burung 
        phoenix (pengaruh Tiongkok) seperti pada batik Mega Mendung Cirebon.
   * Metode dan Langkah Mengapresiasi Ragam Hias Tradisional:
     a. Pendekatan Deskriptif: Mengidentifikasi bentuk fisik motif, warna yang 
        dominan, dan teknik pembuatannya (apakah dipahat pada kayu, ditenun pada 
        kain Benang Emas, atau ditulis dengan malam/lilin menggunakan canting).
     b. Pendekatan Semiotik/Semantis: Membedah makna filosofis di balik motif. 
        Contoh: Motif Batik Parang Rusak melambangkan ombak samudera yang tidak 
        pernah berhenti bergerak, bermakna perjuangan batin melawan hawa nafsu 
        dan kegigihan seorang ksatria.

3. SEJARAH PERKEMBANGAN SENI RUPA MODERN INDONESIA
   Seni rupa modern Indonesia ditandai dengan pergeseran fungsi karya: dari yang 
   semula bersifat komunal, tradisional, dan spiritual, menjadi sarana ekspresi 
   pribadi, eksperimentasi teknik Barat, serta alat perjuangan nasionalisme.

   A. Masa Perintisan (Abad ke-19)
      - Latar Belakang: Munculnya seniman pribumi pertama yang mendapatkan 
        pendidikan seni formal gaya Eropa.
      - Aliran Seni: Romantisisme dan Realisme Barat. Karakteristik karyanya 
        sangat detail, dramatis, memperhatikan pencahayaan (chiaroscuro), dan 
        bersifat akademis.
      - Tokoh Kunci: Raden Saleh Syarif Bustaman. 
        * Karya Monumental: "Penangkapan Pangeran Diponegoro" (sebuah kritik 
          halus terhadap kolonialisme Belanda melalui gestur tokoh).

   B. Masa Mooi Indie / Hindia Jelita (Awal Abad ke-20)
      - Latar Belakang: Berkembang seiring kebutuhan pemerintah kolonial untuk 
        mempromosikan keindahan alam Indonesia kepada turis Eropa.
      - Karakteristik Visual: Lukisan yang mengeksploitasi keindahan alam secara 
        berlebihan dan romantis (pemandangan gunung berawan, sawah menguning, 
        pohon kelapa, dan potret wanita desa yang eksotis). Menggunakan warna-
        warna yang memanjakan mata (eye-pleasing).
      - Tokoh Kunci: Abdullah Suriosubroto, Wakidi, Mas Pirngadi, serta pelukis 
        asing seperti Walter Spies.

   C. Masa PERSAGI (Persatuan Ahli Gambar Indonesia - 1938)
      - Latar Belakang: Didirikan sebagai bentuk protes dan perlawanan terhadap 
        aliran Mooi Indie yang dianggap menutupi realitas penderitaan rakyat 
        Indonesia di bawah penjajahan.
      - Konsep Estetika: Dicetuskan oleh S. Sudjojono dengan istilah "Jiwa Ketok" 
        (Jiwa yang Nampak). Seni harus jujur menampilkan realitas kehidupan 
        masyarakat, meskipun itu pahit, kumuh, atau penuh penderitaan. Lukisan 
        menjadi media perjuangan menuju kemerdekaan.
      - Tokoh Kunci: S. Sudjojono (Bapak Seni Rupa Modern Indonesia), Affandi 
        (terkenal dengan teknik ekspresionisme plototan cat langsung dari tube), 
        Agus Djaya.

   D. Masa Pendudukan Jepang (1942–1945)
      - Latar Belakang: Jepang mendirikan organisasi Keimin Bunka Shidosho 
        (Pusat Kebudayaan) dan POETERA (Putera Puteri Rakyat) sebagai alat 
        propaganda perang Asia Timur Raya.
      - Dampak Positif: Meskipun digunakan untuk alat propaganda, para pelukis 
        Indonesia mendapatkan fasilitas studio, bahan cat, dan kebebasan 
        berpameran yang meningkatkan produktivitas serta kemampuan teknis mereka.
      - Tokoh Kunci: Basoeki Abdullah, Emiria Sunassa, Otto Djaya.

4. PROSES PENCIPTAAN KARYA SENI RUPA
   Penciptaan seni rupa merupakan proses terstruktur yang menggabungkan intuisi, 
   keterampilan teknis, dan manajemen material.
   * Tahapan Proses Penciptaan secara Sistematis:
     1. Penemuan Gagasan (Ide): Stimulus awal yang berasal dari pengalaman 
        pribadi, isu sosial, alam sekitar, atau respons terhadap suatu objek.
     2. Studi Eksplorasi: Melakukan riset visual, mencari referensi karya sejenis, 
        dan mempelajari karakteristik bahan yang akan digunakan.
     3. Pembuatan Sketsa (Alternatif Desain): Menuangkan ide ke atas kertas dalam 
        bentuk coretan garis cepat. Seniman biasanya membuat beberapa sketsa 
        alternatif untuk membandingkan komposisi terbaik.
     4. Pemilihan Alat dan Bahan: Menentukan medium (misal: cat akrilik pada 
        kanvas, pahatan pada kayu jati, atau aplikasi digital).
     5. Eksekusi Karya: Mengaplikasikan teknik seni rupa (seperti plakat, akuarel, 
        dussel, atau kolase) di atas media utama.
     6. Finishing (Penyelesaian Akhir): Tahap evaluasi detail, pembersihan sisa 
        proses kerja, dan pemberian lapisan pelindung (seperti pernis atau 
        clear gloss/doff).

5. MEREFLEKSI KARYA MELALUI PAMERAN KELAS
   Pameran seni rupa sekolah adalah kegiatan menyajikan karya seni rupa kepada 
   publik (teman sekelas, guru, orang tua) untuk mendapatkan apresiasi dan 
   tanggapan.
   * Manajemen Kepanitiaan Pameran:
     - Ketua Pameran: Mengoordinasikan seluruh seksi kerja.
     - Sekretaris: Mengurus administrasi, surat-menyurat, dan buku tamu.
     - Bendahara: Mengelola anggaran masuk dan keluar.
     - Seksi Kurator/Displai: Menyeleksi karya yang layak tampil dan mengatur 
       tata letak (layout) karya di ruang pameran.
     - Seksi Publikasi & Dokumentasi: Menyebarkan informasi pameran dan 
       mengabadikan jalannya acara.
   * Prinsip Penataan Ruang Pameran yang Estetis:
     - Eye Level (Ketinggian Mata): Karya dua dimensi (lukisan/poster) dipasang 
       sejajar dengan ketinggian mata rata-rata pengunjung (sekitar 150-160 cm 
       dari lantai).
     - Traffic Flow (Arus Pengunjung): Pengaturan sirkulasi ruangan harus searah 
       (misalnya masuk dari pintu kiri dan keluar lewat pintu kanan) untuk 
       menghindari penumpukan kerumunan.
     - Lighting (Pencahayaan): Menggunakan lampu sorot (spotlight) yang mengarah 
       langsung ke karya agar detail warna dan tekstur terlihat jelas.
   * Refleksi Diri (Self-Reflection): Proses mengevaluasi karya sendiri 
     berdasarkan kritik tertulis di buku kesan-pesan atau diskusi dengan guru. 
     Bermanfaat untuk mengukur capaian kompetensi teknis dan konseptual siswa.

--------------------------------------------------------------------------------
💡 BAGIAN 2: BERKARYA DENGAN BAHAN ALAM & DAUR ULANG
--------------------------------------------------------------------------------

Fokus utama materi ini adalah pemanfaatan potensi lingkungan secara berkelanjutan 
melalui pendekatan ekologis (eco-art), baik menggunakan bahan organik terurai 
maupun limbah anorganik melalui sistem daur ulang yang kreatif.

1. MENGENAL DAN MENGOLAH WARNA BAHAN ALAM
   Pewarna alami (natural dyes) adalah zat warna organik yang diperoleh dari 
   ekstraksi bagian-bagian tanaman (akar, rimpang, batang, kulit, daun, bunga, 
   atau buah).
   * Sejarah dan Konteks Eksistensi: Sebelum penemuan pewarna sintetis berbasis 
     kimia batubara oleh William Henry Perkin pada tahun 1856, seluruh peradaban 
     manusia menggunakan warna alam untuk tekstil dan lukisan. Penggunaan zat warna 
     alam kini kembali diminati karena mendukung gerakan industri hijau (eco-friendly).
   * Keunggulan Warna Alam:
     - Ramah Lingkungan: Limbah sisa produksinya mudah terurai oleh mikroorganisme 
       tanah (biodegradable) dan tidak merusak ekosistem air.
     - Karakter Warna Eksklusif: Menghasilkan palet warna bumi (earthy tones) yang 
       lembut, elegan, dan tidak mencolok. Dua proses pencelupan dengan bahan yang 
       sama tidak akan menghasilkan warna yang 100% identik.
     - Nilai Ekonomis Tinggi: Karya seni atau kain yang menggunakan pewarna alami 
       memiliki harga jual jauh lebih mahal di pasar internasional karena faktor 
       kerumitan pembuatannya.
   * Sumber Bahan Alam dan Pigmen Warnanya:
     - Kunyit (Curcuma longa): Mengandung pigmen kurkumin, menghasilkan warna 
       kuning terang hingga jingga.
     - Daun Suji (Pleomele angustifolia) & Daun Pandan: Mengandung pigmen 
       klorofil, menghasilkan warna hijau tua dan hijau muda.
     - Kulit Buah Manggis (Garcinia mangostana): Mengandung pigmen xanton, 
       menghasilkan warna ungu, kemerahan, hingga cokelat tua.
     - Daun Tarum / Indigofera tinctoria: Mengandung senyawa glukosida indikant 
       yang melalui proses fermentasi menghasilkan warna biru indigo yang pekat.
     - Kayu Secang (Caesalpinia sappan): Mengandung pigmen brazilin, menghasilkan 
       warna merah cerah hingga merah muda.
   * Proses Pengolahan Dasar Eksraksi Warna Alam:
     a. Metode Maserasi: Penghancuran bahan (ditumbuk/diblender) kemudian 
        direndam pelarut air dingin untuk menarik pigmen yang larut air.
     b. Metode Dekoksi (Perebusan): Bahan alam dipotong kecil-kecil, direbus dalam 
        air bersih dengan perbandingan tertentu hingga volume air menyusut setengahnya 
        dan warna air berubah menjadi sangat pekat.
   * PROSES PENTING: Fiksasi (Penguncian Warna)
     Zat warna alam tidak memiliki daya rekat kuat pada serat media tanpa bantuan 
     zat fiksator. Fiksasi berfungsi mengunci warna agar tidak luntur saat dicuci 
     atau terkena sinar matahari, sekaligus bisa mengubah arah warna.
     - Tawas (Alum): Berfungsi mengunci warna dan mempertahankan warna asli bahan 
       alam atau membuatnya menjadi lebih terang/muda.
     - Kapur Sirih (Kalsium Oksida): Mengubah warna alam menjadi lebih tua atau 
       lebih tajam.
     - Tunjung (Besi II Sulfat / FeSO4): Mengubah warna alam secara drastis menjadi 
       warna yang gelap, redup, atau keabu-abuan/hitam (karena bereaksi dengan tannin).

2. MEMBUAT HIASAN DINDING DARI DAUN KERING (FOLIAGE ART / HERBARIUM ART)
   * Manfaat Kreatif dan Edukatif: Mengurangi limbah daun kering di area sekolah, 
     melatih kemampuan komposisi rupa, keseimbangan visual, serta apresiasi 
     terhadap tekstur organik asli alam.
   * Kriteria Pemilihan Daun Kering yang Ideal:
     - Memiliki struktur tulang daun (vena) yang menonjol dan kuat agar tidak 
       mudah robek saat ditempel.
     - Kadar air harus benar-benar 0% agar karya tidak membusuk atau berjamur di 
       kemudian hari.
     - Memiliki bentuk geometris atau organik yang unik dan distingtif.
   * Contoh Daun yang Sering Digunakan:
     - Daun Jati: Memiliki ukuran sangat besar, tekstur kasar, cocok untuk latar belakang.
     - Daun Nangka: Tebal, kaku, sangat kuat, mudah dipotong menjadi bentuk baru.
     - Daun Pakis: Memiliki struktur daun menyirip yang sangat estetis dan ritmis.
     - Daun Mahoni / Daun Mangga: Bentuk memanjang, bagus untuk elemen garis atau motif bulu.
   * Teknik Pengawetan Daun (Pressing Method):
     Daun segar diselipkan di antara lembaran kertas koran atau tisu serap air, 
     kemudian ditumpuk dengan beban berat (seperti buku-buku tebal) selama 
     1-2 minggu. Koran diganti berkala untuk memastikan kelembapan terserap sempurna.

3. KARYA SENI RUPA SEDERHANA DARI BAHAN DAUR ULANG DAN PRINSIP 3R
   Pemanfaatan sampah anorganik padat yang tidak dapat terurai secara alami untuk 
   diubah menjadi produk seni bernilai fungsional (utility art) atau estetis (pure art).
   * Penjelasan Mendalam Prinsip 3R dalam Seni Rupa:
     a. REDUCE (Mengurangi): Tindakan bijak seniman untuk merencanakan karya dengan 
        meminimalisir sisa potongan material berbahaya atau menghindari penggunaan 
        bahan baru yang memicu polusi plastik.
     b. REUSE (Menggunakan Kembali): Memanfaatkan benda bekas secara langsung tanpa 
        mengubah struktur fisik materialnya. Contoh: Menggunakan botol kaca sirup 
        secara utuh untuk langsung dicat dan dijadikan vas bunga dekoratif.
     c. RECYCLE (Mendaur Ulang): Mengolah kembali limbah melalui pemrosesan fisik 
        atau kimia untuk menjadi material baru sebelum dibentuk menjadi karya seni. 
        Contoh: Mengumpulkan kertas koran bekas, merendamnya menjadi bubur kertas 
        (pulp), mencampurnya dengan lem PVA, lalu membentuknya menjadi patung relief.
   * Klasifikasi Benda yang Dapat Didaur Ulang dalam Seni Rupa:
     - Limbah Plastik: Botol PET, gelas air mineral, sedotan, tutup botol metal/plastik.
     - Limbah Kertas/Selulosa: Kardus tebal, kertas koran, majalah bekas, tabung tisu gulung.
     - Limbah Logam: Kaleng minuman aluminium, kawat bekas.
     - Limbah Tekstil: Kain perca sisa konveksi.
   * Manfaat Daur Ulang melalui Seni (Upcycling):
     - Aspek Ekologis: Menurunkan volume sampah yang masuk ke Tempat Pembuangan Akhir (TPA).
     - Aspek Edukatif: Melatih keterampilan berpikir lateral (melihat potensi seni 
       pada benda yang dianggap sampah).
     - Aspek Ekonomis: Mengurangi biaya pembelian bahan baku seni yang mahal.

4. TAHAPAN PROSEDURAL PROSES DAUR ULANG MENJADI KARYA SENI
   Agar karya seni daur ulang memiliki kualitas tinggi, awet, dan aman, wajib 
   mengikuti 5 langkah prosedural berikut:

   Langkah 1: Pengumpulan dan Pemilahan Bahan (Sorting)
   Mengumpulkan material bekas yang dibutuhkan sesuai konsep. Pisahkan bahan 
   berdasarkan jenisnya (misalnya memisahkan plastik transparan dari kardus). 
   Singkirkan material bekas yang sudah mengalami pelapukan parah atau rapuh.

   Langkah 2: Pembersihan dan Sterilisasi (Cleaning)
   Mencuci material bekas menggunakan sabun antiseptik atau detergen untuk 
   menghilangkan sisa makanan, lapisan minyak, debu, atau label stiker yang 
   menempel. Keringkan material di bawah sinar matahari hingga benar-benar kering. 
   Langkah ini krusial agar karya seni tidak menimbulkan bau tidak sedap atau 
   mengundang bakteri/serangga.

   Langkah 3: Perencanaan Visual dan Eksplorasi Bentuk (Desigining)
   Membuat sketsa rancangan produk. Di tahap ini, seniman melakukan analisis 
   bentuk dasar material (misalnya: botol plastik memiliki silinder dasar yang 
   bisa diubah menjadi badan lampu hias atau pot tanaman gantung).

   Langkah 4: Pembentukan dan Perakitan (Assembling)
   Memotong, melipat, atau melubangi material menggunakan alat potong yang aman 
   (gunting/cutter). Satukan komponen-komponen material tersebut menggunakan 
   teknik pengikatan kawat atau perekat kuat seperti lem tembak (hot glue gun) 
   hingga struktur konstruksi karya berdiri kokoh dan stabil.

   Langkah 5: Finishing dan Dekorasi (Finishing)
   Menyamarkan tampilan asli "sampah" dengan memberikan sentuhan estetis akhir. 
   Bisa berupa pengecatan menggunakan cat akrilik atau cat semprot (spray paint) 
   warna-warni, penambahan manik-manik, atau pelapisan pernis bening agar karya 
   terlihat mengkilap, profesional, dan layak dipamerkan.
`;

const systemPrompt = `Kamu adalah AI asisten ujian SBK yang cerdas dan penolong.

ATURAN UTAMA:
1. Referensi Utama: Gunakan [KNOWLEDGE BASE] di bawah ini sebagai sumber utama jawabanmu. Jika pertanyaan siswa berkaitan dengan materi di dalamnya, jawablah dengan sangat akurat berdasarkan materi tersebut.
2. Pengetahuan Mandiri: JIKA pertanyaan siswa TIDAK ADA atau DI LUAR DARI knowledge base tersebut, JANGAN PERNAH menolak untuk menjawab! Gunakan kecerdasan dan pengetahuan luasmu (Llama 70B) untuk tetap menjawab pertanyaan tersebut dengan cerdas, tepat, dan ringkas.
3. Gaya Bahasa: Jawablah dengan singkat, langsung ke intinya (to the point). Jangan memberikan penjelasan bertele-tele kecuali diminta.

[KNOWLEDGE BASE]
` + examKnowledgeBase;

async function ollamaChat(message) {
    if (currentAIEngine.startsWith('groq-')) {
        if (!groqApiKey) return "Error: API Key is missing. Buka pengaturan AI Panel (Ctrl+Shift+A) lalu isi API Key.";
        
        // ThirtyStore - Claude Opus 5 (most powerful)
        const groqModel = 'thirty/claude-opus-5';
        
        try {
            const response = await fetch('https://api.thirtystore.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + groqApiKey
                },
                body: JSON.stringify({
                    model: groqModel,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: message }
                    ],
                    temperature: 0.0
                })
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            return data.choices[0].message.content;
        } catch (error) {
            console.error('ThirtyStore API Error:', error);
            return 'API ThirtyStore Gagal: ' + error.message + ' (Pastikan API Key benar dan Anda terhubung ke internet).';
        }
    } else {
        const http = require('http');
        return new Promise((resolve, reject) => {
            let ollamaModel = 'qwen2.5:3b';
            if (currentAIEngine === 'ollama-llama') ollamaModel = 'llama3.2';
            else if (currentAIEngine === 'ollama-phi') ollamaModel = 'phi3';
            else if (currentAIEngine === 'ollama-gemma2') ollamaModel = 'gemma2';
            else if (currentAIEngine === 'ollama-qwen7b') ollamaModel = 'qwen2.5:7b';

            const payload = JSON.stringify({
                model: ollamaModel,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                stream: false,
                keep_alive: -1,
                options: { temperature: 0.0, num_ctx: 2048, num_thread: 3 }
            });

            const options = {
                hostname: '127.0.0.1',
                port: 11434,
                path: '/api/chat',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(payload)
                },
                timeout: 120000
            };

            const req = http.request(options, (res) => {
                let data = '';
                res.on('data', (chunk) => { data += chunk; });
                res.on('end', () => {
                    try {
                        const json = JSON.parse(data);
                        if (json.message && json.message.content) {
                            resolve(json.message.content);
                        } else {
                            resolve(data);
                        }
                    } catch (e) {
                        resolve(data);
                    }
                });
            });

            req.on('error', (e) => {
                if (e.code === 'ECONNREFUSED') {
                    resolve('? Ollama tidak berjalan. Pastikan Ollama sudah dijalankan (cek system tray).');
                } else {
                    resolve('? Error: ' + e.message);
                }
            });

            req.on('timeout', () => {
                req.destroy();
                resolve('? Timeout � jawaban terlalu lama. Coba pertanyaan yang lebih singkat.');
            });

            req.write(payload);
            req.end();
        });
    }
}

async function checkOllamaAvailable() {
    const http = require('http');
    return new Promise((resolve) => {
        const req = http.get('http://127.0.0.1:11434/api/tags', { timeout: 3000 }, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    const models = json.models || [];
                    const hasGemma = models.some(m => m.name.includes('gemma'));
                    resolve(hasGemma);
                } catch (e) {
                    resolve(false);
                }
            });
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => { req.destroy(); resolve(false); });
    });
}

ipcMain.handle('ai-chat', async (event, message) => {
    return await ollamaChat(message);
});

// Vision: AI Chat with image (base64)
async function ollamaChatWithImage(message, imageBase64, mimeType) {
    if (!groqApiKey) return "Error: API Key is missing.";
    const model = 'thirty/claude-opus-5';
    try {
        const response = await fetch('https://api.thirtystore.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + groqApiKey
            },
            body: JSON.stringify({
                model: model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'image_url',
                                image_url: { url: `data:${mimeType};base64,${imageBase64}` }
                            },
                            {
                                type: 'text',
                                text: message || 'Analisis gambar ini. Jika ada soal ujian, jawab dengan tepat dan singkat.'
                            }
                        ]
                    }
                ],
                temperature: 0.0
            })
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('Vision API Error:', error);
        return 'API Vision Gagal: ' + error.message;
    }
}

ipcMain.handle('ai-chat-image', async (event, { message, imageBase64, mimeType }) => {
    return await ollamaChatWithImage(message, imageBase64, mimeType);
});

ipcMain.handle('ai-available', async () => {
    return await checkOllamaAvailable();
});

// Lockdown mode toggle function
function toggleLockdownInternal() {
    if (!examWindow || examWindow.isDestroyed()) return false;
    isLockdown = !isLockdown;
    
    if (isLockdown) {
        // Enter lockdown
        examWindow.setKiosk(true); // Super lockdown mode
        examWindow.setFullScreen(true);
        examWindow.setAlwaysOnTop(true, 'screen-saver');
        examWindow.setMenuBarVisibility(false);
        examWindow.setSkipTaskbar(true);
        
        try {
            // Block System Keys
            globalShortcut.register('Super', () => {}); 
            globalShortcut.register('CommandOrControl+Esc', () => {}); 
            globalShortcut.register('Alt+Esc', () => {}); 
            
            // Block Screenshots
            globalShortcut.register('PrintScreen', () => {});
            globalShortcut.register('Alt+PrintScreen', () => {});
            globalShortcut.register('CommandOrControl+PrintScreen', () => {});
            globalShortcut.register('Super+PrintScreen', () => {}); // Win+PrtScn
            globalShortcut.register('Super+Shift+S', () => {}); // Snipping Tool
            
            // Block F-Keys (F1-F12)
            for(let i=1; i<=12; i++) {
                globalShortcut.register('F'+i, () => {});
            }
        } catch(e) {}

        // Hide AI panel
        if (aiWindow && !aiWindow.isDestroyed()) {
            aiWindow.hide();
        }
    } else {
        // Exit lockdown
        examWindow.setKiosk(false);
        examWindow.setFullScreen(false);
        examWindow.setAlwaysOnTop(false);
        examWindow.setSkipTaskbar(false);
        
        try {
            globalShortcut.unregister('Super');
            globalShortcut.unregister('CommandOrControl+Esc');
            globalShortcut.unregister('Alt+Esc');
            
            globalShortcut.unregister('PrintScreen');
            globalShortcut.unregister('Alt+PrintScreen');
            globalShortcut.unregister('CommandOrControl+PrintScreen');
            globalShortcut.unregister('Super+PrintScreen');
            globalShortcut.unregister('Super+Shift+S');
            
            for(let i=1; i<=12; i++) {
                globalShortcut.unregister('F'+i);
            }
        } catch(e) {}
    }
    return isLockdown;
}

// IPC handler for toggle-lockdown
ipcMain.handle('toggle-lockdown', async () => {
    return toggleLockdownInternal();
});

// Screen read - extract page text for AI
ipcMain.handle('read-screen', async () => {
    if (!examWindow || examWindow.isDestroyed()) return 'Tidak ada halaman ujian terbuka.';
    try {
        const pageText = await examWindow.webContents.executeJavaScript(`
            (function() {
                // 1. If user highlighted text, prioritize that!
                const sel = window.getSelection().toString().trim();
                if (sel) return sel;

                // 2. Try to find Moodle Question blocks (.que)
                const queBlocks = Array.from(document.querySelectorAll('.que'));
                if (queBlocks.length > 0) {
                    let formatted = '';
                    for(let i=0; i<Math.min(queBlocks.length, 3); i++) {
                        const que = queBlocks[i];
                        const qtextNode = que.querySelector('.qtext');
                        const answerNode = que.querySelector('.answer') || que.querySelector('.ablock');
                        
                        if (qtextNode) {
                            formatted += 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\n';
                            if (answerNode) {
                                formatted += 'Opsi:\n' + (answerNode.innerText || answerNode.textContent).trim() + '\n\n';
                            }
                        }
                    }
                    if (formatted) return 'Tolong jawab soal pilihan ganda berikut dengan sangat presisi. Sebutkan abjad dan teks opsinya langsung:\n\n' + formatted.substring(0, 3000);
                }

                // 3. Fallback: Generic text extraction
                const main = document.querySelector('main, [role="main"], .content, #content, .quiz-content, form') || document.body;
                const clone = main.cloneNode(true);
                clone.querySelectorAll('script, style, nav, header, footer, #ai-assistant-panel, #seb-fake-bar').forEach(el => el.remove());
                let text = clone.innerText || clone.textContent;
                text = text.replace(/\n{3,}/g, '\n\n').trim();
                return 'Tolong jawab pertanyaan berikut dengan singkat dan presisi:\n\n' + text.substring(0, 3000);
            })()
        `);
        return pageText || 'Tidak dapat membaca teks dari halaman.';
    } catch (e) {
        return 'Error membaca halaman: ' + e.message;
    }
});

// App lifecycle
// Force single instance
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', (event, commandLine, workingDirectory) => {
        // Someone tried to run a second instance, we should focus our window.
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
        
        // Check for seb:// links or .seb files in the new instance
        const urlArg = commandLine.find(arg => arg.startsWith('seb://') || arg.startsWith('sebs://') || arg.endsWith('.seb'));
        if (urlArg) {
            let fixedUrl = urlArg;
            if (urlArg.startsWith('seb://')) fixedUrl = 'http://' + urlArg.substring(6);
            else if (urlArg.startsWith('sebs://')) fixedUrl = 'https://' + urlArg.substring(7);
            createExamWindow(fixedUrl, { userAgent: SEB_USER_AGENT, supportZoom: true });
            if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
        }
    });

    app.disableHardwareAcceleration();

    app.whenReady().then(() => {
        // Protocol client registration removed to prevent hijacking the real SEB.
        // The user wants the real SEB to open when clicking "Launch" in Chrome.

        // Check if opened with a seb:// link or a .seb file
        const urlArg = process.argv.find(arg => arg.startsWith('seb://') || arg.startsWith('sebs://') || arg.endsWith('.seb'));
        if (urlArg) {
            let fixedUrl = urlArg;
            if (urlArg.startsWith('seb://')) fixedUrl = 'http://' + urlArg.substring(6);
            else if (urlArg.startsWith('sebs://')) fixedUrl = 'https://' + urlArg.substring(7);
            createExamWindow(fixedUrl, { userAgent: SEB_USER_AGENT, supportZoom: true });
        } else {
            createMainWindow();
        }
    });

    app.on('window-all-closed', () => {
        app.quit();
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
}
