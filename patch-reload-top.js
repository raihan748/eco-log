const fs = require('fs');

// 1. Update main.js to leave a 40px gap at the top for the toolbar
let mainjs = fs.readFileSync('main.js', 'utf8');
mainjs = mainjs.replace(
    'view.setBounds({ x: 0, y: 0, width: bounds.width, height: bounds.height - 40 });',
    'view.setBounds({ x: 0, y: 35, width: bounds.width, height: bounds.height - 75 });'
);
fs.writeFileSync('main.js', mainjs);

// 2. Update exam-ui.html to add the top toolbar with the reload button
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// Remove the reload button from the bottom taskbar
html = html.replace(
    /<div id="btn-reload" style="width: 28px; height: 28px; border: 1px solid #ccc; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; background-color: #f8f8f8; margin-left: 10px;" title="Reload Page">[\s\S]*?<\/div>/,
    ''
);

// Add the top toolbar at the beginning of the body
const topToolbarHTML = `
    <!-- Top Toolbar for Reload Button -->
    <div id="top-bar" style="position: absolute; top: 0; left: 0; width: 100%; height: 35px; background-color: #f0f0f0; border-bottom: 1px solid #cccccc; display: flex; align-items: center; padding-left: 10px; z-index: 100;">
        <div id="btn-reload" style="width: 26px; height: 26px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.2s; border-radius: 3px;" onmouseover="this.style.backgroundColor='#e0e0e0'" onmouseout="this.style.backgroundColor='transparent'" title="Reload Page">
            <svg viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
        </div>
    </div>
`;
html = html.replace('<body>', '<body>\n' + topToolbarHTML);

fs.writeFileSync('renderer/exam-ui.html', html);
console.log('Patched top bar and reload button');
