// Renderer logic for homepage
document.addEventListener('DOMContentLoaded', async () => {
    const urlInput = document.getElementById('urlInput');
    const masukBtn = document.getElementById('masukBtn');
    const clearBtn = document.getElementById('clearBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const loadSebBtn = document.getElementById('loadSebBtn');

    // Load saved URL
    const settings = await window.examAPI.getSettings();
    if (settings.lastUrl) {
        urlInput.value = settings.lastUrl;
    }

    // Enter key to submit
    urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            masukBtn.click();
        }
    });

    // Clear button
    clearBtn.addEventListener('click', () => {
        urlInput.value = '';
        urlInput.focus();
    });

    // Masuk button
    masukBtn.addEventListener('click', () => {
        const url = urlInput.value.trim();
        if (!url) {
            urlInput.style.borderColor = '#ef4444';
            urlInput.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.15)';
            urlInput.placeholder = 'Masukkan URL dengan benar!';
            setTimeout(() => {
                urlInput.style.borderColor = '';
                urlInput.style.boxShadow = '';
                urlInput.placeholder = 'https://exam.sekolah.sch.id';
            }, 2000);
            return;
        }
        window.examAPI.openExam(url);
    });

    // Settings button
    settingsBtn.addEventListener('click', () => {
        window.examAPI.openSettings();
    });

    // Load .seb file
    loadSebBtn.addEventListener('click', () => {
        window.examAPI.loadSebFile();
    });

    // Handle loaded .seb file
    window.examAPI.onSebFileLoaded((filePath) => {
        // For now, just show the path - .seb parsing can be added later
        urlInput.value = filePath;
    });

    // Add ripple effect to buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${e.clientX - rect.left - size/2}px;
                top: ${e.clientY - rect.top - size/2}px;
                background: rgba(255,255,255,0.2);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s linear;
                pointer-events: none;
            `;
            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 600);
        });
    });

    // Ripple animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes ripple {
            to { transform: scale(4); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
});
