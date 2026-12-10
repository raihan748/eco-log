const { ipcRenderer } = require('electron');

document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('ai-close-btn');
    const clearBtn = document.getElementById('ai-clear-btn');
    const input = document.getElementById('ai-input');
    const sendBtn = document.getElementById('ai-send-btn');
    const scanBtn = document.getElementById('ai-scan-btn');
    const lockdownBtn = document.getElementById('ai-lockdown-btn');
    const messages = document.getElementById('ai-messages');
    const imgBtn = document.getElementById('ai-img-btn');
    const imgInput = document.getElementById('ai-img-input');
    const imgPreview = document.getElementById('ai-img-preview');
    const imgThumb = document.getElementById('ai-img-thumb');
    const imgClear = document.getElementById('ai-img-clear');

    // State gambar yang dipilih
    let currentImageBase64 = null;
    let currentImageMime = null;

    // Tombol gambar → buka file picker
    imgBtn.addEventListener('click', () => imgInput.click());

    // File dipilih → convert ke base64
    imgInput.addEventListener('change', () => {
        const file = imgInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target.result;
            // dataUrl = "data:image/png;base64,XXXX"
            const parts = dataUrl.split(',');
            currentImageBase64 = parts[1];
            currentImageMime = file.type || 'image/jpeg';
            imgThumb.src = dataUrl;
            imgPreview.style.display = 'flex';
            imgBtn.classList.add('has-image');
        };
        reader.readAsDataURL(file);
        imgInput.value = ''; // reset supaya bisa pilih file yang sama lagi
    });

    // Hapus gambar
    imgClear.addEventListener('click', () => {
        currentImageBase64 = null;
        currentImageMime = null;
        imgThumb.src = '';
        imgPreview.style.display = 'none';
        imgBtn.classList.remove('has-image');
    });

    closeBtn.addEventListener('click', () => {
        ipcRenderer.send('hide-ai-panel');
    });

    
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

    clearBtn.addEventListener('click', () => {
        messages.innerHTML = `
            <div class="ai-msg ai-bot">
                <span class="ai-msg-icon">🤖</span>
                <div class="ai-msg-content">Chat dibersihkan. Tanya apa saja!<br><br><i>Tips: Pindahkan panel ini dengan menggeser baris judulnya!</i></div>
            </div>
        `;
    });

    function addMessage(text, isUser) {
        const msg = document.createElement('div');
        msg.className = 'ai-msg ' + (isUser ? 'ai-user' : 'ai-bot');
        msg.innerHTML = `
            <span class="ai-msg-icon">${isUser ? '👤' : '🤖'}</span>
            <div class="ai-msg-content">${text}</div>
        `;
        messages.appendChild(msg);
        messages.scrollTop = messages.scrollHeight;
        return msg;
    }

    function addTyping() {
        const msg = document.createElement('div');
        msg.className = 'ai-msg ai-bot';
        msg.id = 'ai-typing-indicator';
        msg.innerHTML = `
            <span class="ai-msg-icon">🤖</span>
            <div class="ai-msg-content"><div class="ai-typing"><span></span><span></span><span></span></div></div>
        `;
        messages.appendChild(msg);
        messages.scrollTop = messages.scrollHeight;
    }

    function removeTyping() {
        const t = document.getElementById('ai-typing-indicator');
        if (t) t.remove();
    }

    async function sendMessage() {
        const text = input.value.trim();
        if (!text && !currentImageBase64) return;

        const displayText = currentImageBase64
            ? (text ? `🖼️ ${text}` : '🖼️ Analisis gambar ini')
            : text;

        input.value = '';
        sendBtn.disabled = true;
        addMessage(displayText, true);
        addTyping();

        try {
            let response;
            if (currentImageBase64) {
                response = await ipcRenderer.invoke('ai-chat-image', {
                    message: text || 'Analisis gambar ini. Jika ada soal ujian, jawab dengan tepat dan singkat.',
                    imageBase64: currentImageBase64,
                    mimeType: currentImageMime
                });
                // Reset gambar setelah dikirim
                currentImageBase64 = null;
                currentImageMime = null;
                imgThumb.src = '';
                imgPreview.style.display = 'none';
                imgBtn.classList.remove('has-image');
            } else {
                response = await ipcRenderer.invoke('ai-chat', text);
            }
            removeTyping();
            addMessage(response, false);
        } catch (e) {
            removeTyping();
            addMessage('❌ Error: ' + e.message, false);
        }

        sendBtn.disabled = false;
        input.focus();
    }

    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    scanBtn.addEventListener('click', async () => {
        sendBtn.disabled = true;
        scanBtn.disabled = true;
        addMessage('📷 Membaca soal di layar...', true);
        addTyping();

        try {
            const screenText = await ipcRenderer.invoke('read-screen');
            if (!screenText || screenText.length < 10) {
                removeTyping();
                addMessage('Tidak dapat membaca teks dari halaman ujian.', false);
            } else {
                const prompt = 'Berikut adalah soal ujian yang ada di layar. Bantu jawab dengan singkat dan akurat:\n\n' + screenText;
                const response = await ipcRenderer.invoke('ai-chat', prompt);
                removeTyping();
                addMessage(response, false);
            }
        } catch (e) {
            removeTyping();
            addMessage('❌ Error: ' + e.message, false);
        }

        sendBtn.disabled = false;
        scanBtn.disabled = false;
        input.focus();
    });

    lockdownBtn.addEventListener('click', async () => {
        await ipcRenderer.invoke('toggle-lockdown');
    });

    // Handle focus from main process
    ipcRenderer.on('focus-input', () => {
        input.focus();
    });
});
