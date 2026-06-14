const fs = require('fs');
let html = fs.readFileSync('renderer/exam-ui.html', 'utf8');

// The error was an extra closing </div> in the original patch:
// <div class="clock-date" id="clock-date" style="font-size: 10px; color: #555; font-weight: 500;">08.06.2026</div>
// </div>
// </div> <- Extra closing div caused the quit button to fall outside the flex container

// 1. Fix the broken HTML structure
const brokenStructure = `
            <div class="clock-container" style="flex-direction: column; align-items: flex-end;">
                <div class="clock-time" id="clock-time">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 10px; color: #555; font-weight: 500;">08.06.2026</div>
            </div>
            </div>
            
            <!-- Quit Button (Black stroke) -->
`;

const fixedStructure = `
            <div class="clock-container" style="flex-direction: column; align-items: flex-end;">
                <div class="clock-time" id="clock-time">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 10px; color: #555; font-weight: 500;">08.06.2026</div>
            </div>
            
            <!-- Quit Button (Black stroke) -->
`;

html = html.replace(brokenStructure, fixedStructure);

// 2. Adjust right side layout exactly as user requested (Battery, Clock, Date on right side next to Quit button)
// Let's modify the right side of the taskbar to perfectly align everything: Battery -> ENG -> Time/Date -> Quit
const oldRightSide = `
        <div class="tb-right">
            <!-- Battery (Green) -->
            <div class="sys-icon" title="Battery">
                <svg viewBox="0 0 20 10" width="24" height="12">
                    <rect x="0" y="0" width="18" height="10" fill="none" stroke="#333" stroke-width="1" rx="1"></rect>
                    <rect id="battery-level" x="1" y="1" width="16" height="8" fill="#4caf50" rx="0.5"></rect>
                    <rect x="18" y="3" width="2" height="4" fill="#333"></rect>
                </svg>
            </div>
            
            <div class="clock-time" style="font-size: 11px; font-weight: bold;">ENG</div>

            <div class="clock-container" style="flex-direction: column; align-items: flex-end;">
                <div class="clock-time" id="clock-time">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 10px; color: #555; font-weight: 500;">08.06.2026</div>
            </div>
            
            <!-- Quit Button (Black stroke) -->
            <div class="quit-btn" title="Quit" id="btn-quit">
                <svg viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                    <line x1="12" y1="2" x2="12" y2="12"></line>
                </svg>
            </div>
        </div>
`;

const newRightSide = `
        <div class="tb-right" style="display: flex; align-items: center; gap: 15px; margin-right: 10px;">
            <!-- Battery -->
            <div class="sys-icon" title="Battery" style="margin-right: 5px;">
                <svg viewBox="0 0 20 10" width="24" height="12">
                    <rect x="0" y="0" width="18" height="10" fill="none" stroke="#333" stroke-width="1" rx="1"></rect>
                    <rect id="battery-level" x="1" y="1" width="16" height="8" fill="#4caf50" rx="0.5"></rect>
                    <rect x="18" y="3" width="2" height="4" fill="#333"></rect>
                </svg>
            </div>
            
            <!-- Language -->
            <div class="clock-time" style="font-size: 12px; font-weight: 600; color: #333;">ENG</div>

            <!-- Date & Time (Stacked) -->
            <div class="clock-container" style="display: flex; flex-direction: column; align-items: flex-end; justify-content: center; line-height: 1.2;">
                <div class="clock-time" id="clock-time" style="font-size: 12px; font-weight: 600; color: #333;">22:48</div>
                <div class="clock-date" id="clock-date" style="font-size: 11px; font-weight: 500; color: #555;">08.06.2026</div>
            </div>
            
            <!-- Power/Quit Button -->
            <div class="quit-btn" title="Quit" id="btn-quit" style="margin-left: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                <svg viewBox="0 0 24 24" fill="none" stroke="#d32f2f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 20px; height: 20px;">
                    <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                    <line x1="12" y1="2" x2="12" y2="12"></line>
                </svg>
            </div>
        </div>
`;

html = html.replace(fixedStructure, ''); // remove the rest of the old block if it wasn't caught
html = html.replace(/<div class="tb-right">[\s\S]*?<\/div>\s*<\/div>/, newRightSide + '\n    </div>');

// Ensure z-index is super high for the reload button so it is clickable above everything
html = html.replace('z-index: 100;', 'z-index: 99999;');

// Make the reload button more prominent and exactly match the SEB style
html = html.replace(
    '<div id="btn-reload" style="pointer-events: auto; width: 32px; height: 32px; background-color: rgba(240,240,240,0.8); border: 1px solid #ccc; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer;" title="Reload">',
    '<div id="btn-reload" style="pointer-events: auto; width: 36px; height: 36px; background-color: #ffffff; border: 1px solid #999; border-radius: 3px; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.2);" title="Reload Page">'
);

fs.writeFileSync('renderer/exam-ui.html', html);
console.log('Fixed HTML structure and styling');
