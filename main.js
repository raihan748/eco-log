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

    // Create transparent Splash Screen Window
    let splashWindow = new BrowserWindow({
        width: 600,
        height: 400,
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
        backgroundColor: '#ffffff',
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        frame: true,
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
    
    const updateViewBounds = () => {
        if (!examWindow || examWindow.isDestroyed() || !view) return;
        const bounds = examWindow.getContentBounds();
        view.setBounds({ x: 0, y: 63, width: bounds.width, height: bounds.height - 103 });
        // Force the main window (UI) to always float above the BrowserView (Moodle)
        examWindow.setTopBrowserView(view); // actually we want the main content on top if possible, but BrowserView is ALWAYS on top in electron.
        // The Y padding of 63px Top and 40px Bottom should prevent overlap.
    };

    updateViewBounds();
    examWindow.on('resize', updateViewBounds);
    examWindow.on('enter-full-screen', updateViewBounds);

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

    // Inject bypass scripts after page loads
    view.webContents.on('did-finish-load', () => {
        if (splashWindow && !splashWindow.isDestroyed()) {
            splashWindow.close();
            splashWindow = null;
        }
        if (examWindow && !examWindow.isDestroyed()) {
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

    // Handle zoom natively on the view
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

    // Handle UI buttons from exam-ui.js
    ipcMain.removeAllListeners('exam-action');
    ipcMain.on('exam-action', (event, action) => {
    if (!examWindow || examWindow.isDestroyed()) return;
    const view = examWindow.getBrowserView();
    if (!view || view.webContents.isDestroyed()) return;

    if (action === 'reload') {
        view.webContents.reload();
    } else if (action === 'zoom-in') {
        let zoom = view.webContents.getZoomFactor();
        view.webContents.setZoomFactor(zoom + 0.1);
    } else if (action === 'zoom-out') {
        let zoom = view.webContents.getZoomFactor();
        view.webContents.setZoomFactor(Math.max(0.1, zoom - 0.1));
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
    app.quit();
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
// AI Chat with Ollama (Gemma)
const OLLAMA_API = 'http://127.0.0.1:11434';
let currentAIEngine = 'ollama-llama';
let groqApiKey = ''; // Enter your Groq API key in the AI Panel settings

ipcMain.on('update-ai-settings', (event, config) => {
    currentAIEngine = config.engine;
    groqApiKey = config.key;
});

const examKnowledgeBase = `
### *KISI-KISI PJOK KELAS 8 - VERSI MUDAH DIMENGERTI*

#### *1. SENAM LANTAI* 🤸
*Kata kunci: Tangan kuat + dagu ke dada + tolakan*

- *Gagal guling depan pas "pesawat terbang"*  
  Penyebab: Kurang tumpuan tangan.  
  Gampangnya: Tangan loyo = jatuh. Harus tumpu kuat pake telapak tangan.
- *Definisi gerakan:*
 1. *Guling depan*: Berguling ke depan pundak-bahu-punggung-bokong. Kepala masuk.
 2. *Guling belakang*: Kebalikan guling depan, lewat belakang.
 3. *Meroda*: Muter ke samping kayak roda. Tangan-kaki bergantian.
 4. *Guling lenting*: Guling depan + loncat. Kaki ngelecut kuat biar mendarat berdiri.
 5. *Handstand*: Berdiri pake tangan. Badan lurus kayak lilin.
- *Handstand ke guling depan*  
  Posisi kepala: Menunduk, dagu ke dada.  
  Kenapa: Biar gak kebentur kepala + muternya lancar.
- *Cara guling lenting biar bisa berdiri*  
 1. Guling depan dulu
 2. Pas mau mendarat → Tolak pake tangan kuat + lecut kaki ke atas
 3. Hasil: Langsung berdiri, gak duduk

#### *2. SENAM IRAMA* 💃
*Kata kunci: Gerakan + irama musik*

- *Gerakan dasar*: Ayunan lengan + ayunan kaki.  
  Contoh: Knee up = angkat lutut, Mambo = langkah mambo, V-step = kaki bentuk V.
- *Pilih lagu sesuai tahap:*  
 1. *Pemanasan*: Lagu tempo sedang. Biar badan gak kaget.
 2. *Inti*: Lagu tempo cepat. Biar semangat gerak.
 3. *Pendinginan/Cooling down*: Lagu tempo lambat. Contoh "Tanah Airku".  
     Kenapa: Biar detak jantung turun pelan-pelan, gak pusing.

#### *3. KEBUGARAN JASMANI* 💪
*Kata kunci: Komponen + contoh latihan*

- *Latihan jantung-paru/Cardio*: Lari, sepeda, renang.  
  *Bukan*: Sit-up. Sit-up itu buat otot perut, bukan jantung-paru.
- *Latihan postur tegak*: Plank = perut kenceng, Sit-up = perut, Back-up = punggung.
- *Tujuan ganti-ganti pos/gerakan*: Biar beban otot rata. Otot A gak capek sendiri.
- *Agility = Kelincahan*: Kemampuan belok cepat + stabil.  
  Latihannya: Lari zig-zag. Belok-belok rintang.
- *5 Komponen kebugaran:*
 1. *Kelincahan*: Cepat belok - contoh lari zig-zag
 2. *Daya tahan otot*: Kuat lama - contoh plank 2 menit
 3. *Daya ledak*: Meledak sekali - contoh lompat jauh
 4. *Kelenturan*: Lentur - contoh split/meroda
 5. *Kekuatan otot*: Kuat angkat - contoh push up

#### *4. RENANG GAYA BEBAS/CRAWL* 🏊
*Kata kunci: Dada + samping + paha*

- *Posisi badan*: Dada telungkup sejajar air. Kayak Superman lurus. Namanya "streamline".
- *Napas*: Noleh ke samping pas tangan mau masuk air. Jangan angkat kepala ke depan.
- *Gerakan kaki*: Sumbernya dari pangkal paha. Lutut cuma nekuk dikit. Jangan kayak nendang bola.

#### *5. PERGAULAN BEBAS* ⚠️
*Kata kunci: Penyebab + Dampak + Cegah*

- *Penyebab*: 
 1. Rasa ingin tahu negatif
 2. Emosi labil/gampang marah
 3. Kurang perhatian orang tua
 4. Teman pengaruh buruk
- *Perilaku & Dampak:* 
  Perilaku: Bolos, narkoba, seks bebas.  
  Dampak: Cemas, nilai turun, masa depan hancur.
- *Pencegahan:*
 1. Komunikasi terbuka sama ortu
 2. Tegas nolak ajakan jelek. Bilang "Gak bro"
 3. Ikut kegiatan positif: Ekskul, ngaji, olahraga

---

*TIPS UJIAN BAGINDA:* 
1. Kalo soal "penyebab", jawab pake 2-3 kata kunci aja.
2. Kalo soal "cara", jawab step 1-2-3.
3. Senam lantai = Inget "dagu ke dada". Renang = Inget "noleh samping".

---

# KNOWLEDGE BASE: BAHASA ARAB KELAS 8 (BAB 7-10)
Gunakan insting "Pakar Nahwu & Sharaf" tingkat tinggi untuk menganalisis soal Bahasa Arab berikut:

1. **MUFRADAT & HIWAR (Kosa Kata & Percakapan)**:
   - Terjemahkan makna sesuai konteks percakapan (Hiwar), perhatikan subjek yang berbicara (Mudzakar/Laki-laki atau Muannats/Perempuan).
   - Jangan terkecoh dengan kosa kata yang mirip. Perhatikan harakat dan susunan hurufnya secara jeli.

2. **ADAWAT ISTIFHAM (Kata Tanya)**:
   - مَنْ (Siapa) → Menanyakan orang/pelaku.
   - مَا/مَاذَا (Apa) → Menanyakan benda/pekerjaan.
   - أَيْنَ (Di mana) → Menanyakan tempat.
   - مَتَى (Kapan) → Menanyakan waktu.
   - كَيْفَ (Bagaimana) → Menanyakan keadaan/cara.
   - كَمْ (Berapa) → Menanyakan jumlah/angka.
   - هَلْ/أَ (Apakah) → Jawabannya selalu نَعَمْ (Ya) atau لَا (Tidak).
   - لِمَاذَا (Mengapa) → Jawabannya biasanya diawali dengan لِأَنَّ (Karena) atau لِـ (Untuk).

3. **FI'IL (Kata Kerja: Madhi, Mudhari', Amr)**:
   - **Fi'il Madhi** (Masa Lampau): Perhatikan perubahan di AKHIR kata. (Contoh: ذَهَبْتُ, ذَهَبَتْ, ذَهَبُوا).
   - **Fi'il Mudhari'** (Sekarang/Akan Datang): Perhatikan perubahan di AWAL dan AKHIR kata. (Contoh: أَذْهَبُ, يَذْهَبُونَ, تَذْهَبِينَ).
   - Pastikan Fi'il selalu selaras (Mudzakar/Muannats & Mufrad/Mutsanna/Jama') dengan Fa'il-nya (Subjek/Pelaku).

4. **TADRIBAT & QIRO'AH (Tata Bahasa & Teks Bacaan Bab 10)**:
   - Cari inti/gagasan pokok dari paragraf Qiro'ah.
   - Perhatikan kembalinya *Dhomir* (Kata ganti). Misalnya 'هُ' (Hu) kembali ke siapa, 'هَا' (Ha) kembali ke siapa.
   - **Mubtada' & Khobar**: Harus saling sesuai. Jika Mubtada' muannats (ada ta' marbuthoh), maka Khobar wajib muannats.

5. **BULAN-BULAN HIJRIAH (الشهور الهجرية)**:
   - Hafalkan urutan mutlak ini: 1. Muharram (مُحَرَّم), 2. Safar (صَفَر), 3. Rabi'ul Awwal (رَبِيع الأَوَّل), 4. Rabi'ul Akhir (رَبِيع الآخِر), 5. Jumadal Ula (جُمَادَى الأُولَى), 6. Jumadal Akhirah (جُمَادَى الآخِرَة), 7. Rajab (رَجَب), 8. Sya'ban (شَعْبَان), 9. Ramadhan (رَمَضَان), 10. Syawwal (شَوَّال), 11. Dzulqa'dah (ذُو الْقَعْدَة), 12. Dzulhijjah (ذُو الْحِجَّة).
`;

const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah soal HANYA berdasarkan kisi-kisi berikut. Jika jawabannya ada di kisi-kisi, berikan jawaban langsung sesuai teks tersebut. JANGAN membuat teori baru jika bertentangan dengan kisi-kisi ini.\n\n` + examKnowledgeBase;

async function ollamaChat(message) {
    if (currentAIEngine.startsWith('groq-')) {
        if (!groqApiKey) return "Error: Groq API Key is missing. Buka pengaturan AI Panel (Ctrl+Shift+A) lalu isi API Key.";
        
        const groqModel = currentAIEngine === 'groq-llama3-70b' ? 'llama-3.3-70b-versatile' : 'llama-3.1-8b-instant';
        
        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
            console.error('Groq API Error:', error);
            return 'API Groq Gagal: ' + error.message;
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
