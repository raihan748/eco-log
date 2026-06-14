const fs = require('fs');

// 1. Patch main.js
let main = fs.readFileSync('main.js', 'utf8');

// The block starts right after `// AI Chat with Ollama (Gemma)` or similar, but we can just regex the function
const ollamaChatRegex = /const AI_MODEL[\s\S]*?async function ollamaChat[\s\S]*?return new Promise\(\(resolve, reject\) => \{[\s\S]*?\}\);[\s\n]*\}/g;

const newOllamaChat = `let currentAIEngine = 'ollama-qwen';
let groqApiKey = '';

ipcMain.on('update-ai-settings', (event, config) => {
    currentAIEngine = config.engine;
    groqApiKey = config.key;
});

async function ollamaChat(message) {
    if (currentAIEngine.startsWith('groq-')) {
        if (!groqApiKey) return "Error: Groq API Key is missing. Buka pengaturan AI Panel (Ctrl+Shift+A) lalu isi API Key.";
        
        const groqModel = currentAIEngine === 'groq-llama3-70b' ? 'llama3-70b-8192' : 'llama3-8b-8192';
        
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
                        { role: 'system', content: 'Kamu adalah asisten penjawab soal ujian yang cerdas. Berikan jawaban yang tepat, lugas, dan akurat.' },
                        { role: 'user', content: message }
                    ],
                    temperature: 0.2
                })
            });
            if (!response.ok) throw new Error(\`HTTP error! status: \${response.status}\`);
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

            const payload = JSON.stringify({
                model: ollamaModel,
                messages: [
                    { role: 'system', content: 'Kamu adalah asisten penjawab soal ujian yang cerdas. Berikan jawaban yang tepat, lugas, dan akurat.' },
                    { role: 'user', content: message }
                ],
                stream: false,
                keep_alive: -1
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
                reject(e);
            });

            req.write(payload);
            req.end();
        });
    }
}
`;

main = main.replace(ollamaChatRegex, newOllamaChat);
fs.writeFileSync('main.js', main);

// 2. Patch ai-panel.html
let html = fs.readFileSync('renderer/ai-panel.html', 'utf8');

const settingsBtnHtml = `
                <button id="ai-settings-btn" title="Settings (Ganti Model/API)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"></path></svg>
                </button>
                <button id="ai-clear-btn" title="Clear chat">`;

html = html.replace('<button id="ai-clear-btn" title="Clear chat">', settingsBtnHtml);

const settingsPanelHtml = `
        <div id="ai-settings-panel" style="display: none; padding: 12px; background: rgba(7, 7, 26, 0.95); border-bottom: 1px solid rgba(99, 102, 241, 0.3); font-size: 12px; color: #ccc;">
            <div style="margin-bottom: 8px;">
                <label style="display:inline-block; width: 60px;">Engine:</label>
                <select id="setting-engine" style="background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 4px; width: calc(100% - 65px); outline: none;">
                    <option value="ollama-qwen">Local: Qwen 2.5 (3B)</option>
                    <option value="ollama-llama">Local: Llama 3.2 (3B)</option>
                    <option value="ollama-phi">Local: Phi-3 (3.8B)</option>
                    <option value="groq-llama3-70b" style="color: #6366f1;">?? Groq API: Llama 3 (70B) - Dewa</option>
                    <option value="groq-llama3-8b" style="color: #6366f1;">?? Groq API: Llama 3 (8B) - Cepat</option>
                </select>
            </div>
            <div id="setting-key-container" style="display: none; margin-bottom: 8px;">
                <label style="display:inline-block; width: 60px;">API Key:</label>
                <input type="password" id="setting-api-key" placeholder="gsk_..." style="background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2); border-radius: 4px; padding: 4px; width: calc(100% - 75px); outline: none;">
            </div>
            <div style="display:flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
                <button id="setting-save-btn" style="background: #22c55e; border: none; color: white; padding: 5px 12px; border-radius: 4px; cursor: pointer; transition: 0.2s;">Save</button>
            </div>
        </div>
        <div id="ai-messages">`;

html = html.replace('<div id="ai-messages">', settingsPanelHtml);

fs.writeFileSync('renderer/ai-panel.html', html);

// 3. Patch ai-overlay.js
let js = fs.readFileSync('renderer/ai-overlay.js', 'utf8');

const newJsEvents = `
    const settingsBtn = document.getElementById('ai-settings-btn');
    const settingsPanel = document.getElementById('ai-settings-panel');
    const engineSelect = document.getElementById('setting-engine');
    const keyContainer = document.getElementById('setting-key-container');
    const saveSettingsBtn = document.getElementById('setting-save-btn');
    const apiKeyInput = document.getElementById('setting-api-key');

    if(settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
        });
    }

    if(engineSelect) {
        engineSelect.addEventListener('change', () => {
            if (engineSelect.value.startsWith('groq-')) {
                keyContainer.style.display = 'block';
            } else {
                keyContainer.style.display = 'none';
            }
        });
    }

    if(saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            ipcRenderer.send('update-ai-settings', {
                engine: engineSelect.value,
                key: apiKeyInput.value.trim()
            });
            settingsPanel.style.display = 'none';
            addMessage('? Pengaturan Engine disimpan: ' + engineSelect.options[engineSelect.selectedIndex].text, false);
        });
    }

    clearBtn.addEventListener('click',`;

js = js.replace("clearBtn.addEventListener('click',", newJsEvents);

fs.writeFileSync('renderer/ai-overlay.js', js);
console.log('Successfully patched UI and backend for API switching!');
