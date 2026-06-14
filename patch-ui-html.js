const fs = require('fs');
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// 1. Add Reload Button top left
const topBarHTML = `
    <!-- Top Left Reload Button -->
    <div id="top-bar" style="position: absolute; top: 0; left: 0; width: 100%; height: 40px; background-color: transparent; z-index: 100; display: flex; align-items: center; padding-left: 10px; pointer-events: none;">
        <div id="btn-reload" style="pointer-events: auto; width: 32px; height: 32px; background-color: rgba(240,240,240,0.8); border: 1px solid #ccc; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer;" title="Reload">
            <svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
        </div>
    </div>
`;
html = html.replace('<!-- Fake Taskbar (Light Theme) -->', topBarHTML + '\n    <!-- Fake Taskbar (Light Theme) -->');

// 2. Logo Resize
html = html.replace('width: 22px; height: 22px;', 'width: 30px; height: 30px;');

// 3. Date under Clock
const clockHTML = `
            <div class="clock-container" style="flex-direction: column; align-items: flex-end;">
                <div class="clock-time" id="clock-time">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 10px; color: #555; font-weight: 500;">08.06.2026</div>
            </div>
`;
html = html.replace(/<div class="clock-container">[\s\S]*?<\/div>/, clockHTML.trim());

// 4. Battery SVG ID
const batterySVG = `
                <svg viewBox="0 0 20 10" width="24" height="12">
                    <rect x="0" y="0" width="18" height="10" fill="none" stroke="#333" stroke-width="1" rx="1"></rect>
                    <rect id="battery-level" x="1" y="1" width="16" height="8" fill="#4caf50" rx="0.5"></rect>
                    <rect x="18" y="3" width="2" height="4" fill="#333"></rect>
                </svg>
`;
html = html.replace(/<svg viewBox="0 0 20 10" width="20" height="10">[\s\S]*?<\/svg>/, batterySVG.trim());

// 5. Quit Password Modal
const modalHTML = `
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
`;
html = html.replace('</body>', modalHTML + '\n</body>');

fs.writeFileSync('renderer/exam-ui.html', html);
console.log('HTML updated');
