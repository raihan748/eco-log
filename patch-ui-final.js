const fs = require('fs');

// --- Fix HTML ---
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// 1. Move the Script Tag to the very bottom
html = html.replace('<script src="exam-ui.js"></script>', '');
html = html.replace('</body>', '<script src="exam-ui.js"></script>\n</body>');

// 2. Fix Power Button Color
html = html.replace('stroke="#d32f2f"', 'stroke="#333333"');

// 3. Move Reload Button to Taskbar (tb-left)
// First remove it from the top-bar
const topBarRegex = /<!-- Top Left Reload Button -->[\s\S]*?<\/div>\s*<\/div>/;
html = html.replace(topBarRegex, '');

// Then add it next to the SEB Logo
const sebLogoHTML = `
        <div class="tb-left">
            <!-- SEB Logo (Blue Globe, Orange Continents, Key) -->
            <div class="sys-icon" title="SEB">
                <img src="images.jpeg" style="width: 30px; height: 30px; border-radius: 4px; object-fit: contain;">
            </div>
`;
const newTbLeft = `
        <div class="tb-left" style="display: flex; align-items: center; gap: 15px;">
            <!-- SEB Logo -->
            <div class="sys-icon" title="SEB">
                <img src="images.jpeg" style="width: 30px; height: 30px; border-radius: 4px; object-fit: contain;">
            </div>
            <!-- Reload Button in Taskbar -->
            <div id="btn-reload" style="width: 28px; height: 28px; border: 1px solid #ccc; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; background-color: #f8f8f8; margin-left: 10px;" title="Reload Page">
                <svg viewBox="0 0 24 24" fill="none" stroke="#333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                </svg>
            </div>
`;
html = html.replace(sebLogoHTML, newTbLeft);

fs.writeFileSync('renderer/exam-ui.html', html);


// --- Fix JS ---
let js = fs.readFileSync('renderer/exam-ui.js', 'utf8');

// Change Date Format to DD/MM/YYYY
js = js.replace('dateEl.textContent = `${day}.${month}.${year}`;', 'dateEl.textContent = `${day}/${month}/${year}`;');

fs.writeFileSync('renderer/exam-ui.js', js);
console.log('Fixed HTML and JS logic');
