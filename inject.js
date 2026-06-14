// Exam Bypass Injection Script
// Ported from Android Exam-Mod WebviewActivity.java
// Prevents exam websites from detecting tab switches, blur, and visibility changes

(function(){
    window.__mouseX = 0;
    window.__mouseY = 0;
    document.addEventListener("mousemove", (e) => { window.__mouseX = e.clientX; window.__mouseY = e.clientY; });

    if(window.__exam_mod_bypass_installed) return;
    window.__exam_mod_bypass_installed = true;

    function noop(){}
    function safeLog(){ try{ console && console.log.apply(console, arguments); }catch(e){} }

    // ========== 1. Protect window.onblur ==========
    var storedOnBlur = null;
    try {
        Object.defineProperty(window, 'onblur', {
            configurable: false,
            enumerable: true,
            get: function(){ return storedOnBlur; },
            set: function(fn){ storedOnBlur = fn; safeLog('[ExamMod] onblur assignment intercepted'); }
        });
    } catch(e) {
        safeLog('[ExamMod] defineProperty(window.onblur) failed, fallback', e);
        window.onblur = noop;
        setInterval(function(){ if(window.onblur !== noop) window.onblur = noop; }, 500);
    }

    // ========== 2. Protect window.onfocus ==========
    var storedOnFocus = null;
    try {
        Object.defineProperty(window, 'onfocus', {
            configurable: false,
            enumerable: true,
            get: function(){ return storedOnFocus; },
            set: function(fn){ storedOnFocus = fn; safeLog('[ExamMod] onfocus assignment intercepted'); }
        });
    } catch(e) {}

    // ========== 3. Override document.hidden and document.visibilityState ==========
    try {
        Object.defineProperty(document, 'hidden', {
            configurable: true,
            get: function(){ return false; }
        });
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: function(){ return 'visible'; }
        });
    } catch(e) {
        safeLog('[ExamMod] Could not override document.hidden/visibilityState', e);
    }

    // ========== 4. Intercept visibilitychange events ==========
    (function(){
        var originalDocAdd = Document.prototype.addEventListener;
        var originalDocRemove = Document.prototype.removeEventListener;
        var storedHandlers = [];

        Document.prototype.addEventListener = function(type, listener, options){
            try {
                if(String(type).toLowerCase() === 'visibilitychange'){
                    storedHandlers.push({target: this, listener: listener, options: options});
                    safeLog('[ExamMod] Intercepted addEventListener(visibilitychange)');
                    return;
                }
            } catch(e){}
            return originalDocAdd.call(this, type, listener, options);
        };

        Document.prototype.removeEventListener = function(type, listener, options){
            try {
                if(String(type).toLowerCase() === 'visibilitychange'){
                    for(var i = storedHandlers.length - 1; i >= 0; i--){
                        var h = storedHandlers[i];
                        if(h.target === this && h.listener === listener){
                            storedHandlers.splice(i,1);
                        }
                    }
                    return;
                }
            } catch(e){}
            return originalDocRemove.call(this, type, listener, options);
        };

        // Intercept document.onvisibilitychange assignment
        var storedOnVis = null;
        try {
            Object.defineProperty(document, 'onvisibilitychange', {
                configurable: false,
                enumerable: true,
                get: function(){ return storedOnVis; },
                set: function(fn){ storedOnVis = fn; safeLog('[ExamMod] document.onvisibilitychange intercepted'); }
            });
        } catch(e) {
            document.onvisibilitychange = null;
            setInterval(function(){ if(document.onvisibilitychange !== null) document.onvisibilitychange = null; }, 500);
        }

        // Intercept window-level visibilitychange
        var origWinAdd = window.addEventListener;
        var origWinRemove = window.removeEventListener;
        
        window.addEventListener = function(type, listener, options){
            try {
                var t = String(type).toLowerCase();
                if(t === 'visibilitychange' || t === 'blur' || t === 'focus'){
                    safeLog('[ExamMod] Intercepted window.addEventListener(' + type + ')');
                    return;
                }
            } catch(e){}
            return origWinAdd.call(this, type, listener, options);
        };

        window.removeEventListener = function(type, listener, options){
            try {
                var t = String(type).toLowerCase();
                if(t === 'visibilitychange' || t === 'blur' || t === 'focus'){
                    return;
                }
            } catch(e){}
            return origWinRemove.call(this, type, listener, options);
        };

        // Block manual dispatch of visibilitychange
        var origDispatch = EventTarget.prototype.dispatchEvent;
        EventTarget.prototype.dispatchEvent = function(evt){
            try {
                var t = (evt && evt.type) ? String(evt.type).toLowerCase() : '';
                if(t === 'visibilitychange' || t === 'blur'){
                    safeLog('[ExamMod] Blocked dispatch of ' + t);
                    return true;
                }
            } catch(e){}
            return origDispatch.call(this, evt);
        };
    })();

    // ========== 5. Prevent beforeunload alerts ==========
    window.addEventListener('beforeunload', function(e){
        delete e['returnValue'];
    });

    // ========== 6. Block Page Visibility API completely ==========
    try {
        Object.defineProperty(document, 'hasFocus', {
            value: function() { return true; },
            writable: false,
            configurable: false
        });
    } catch(e) {}

    // ========== 7. Heartbeat to maintain protections ==========
    setInterval(function(){
        try {
            if(window.onblur !== null && window.onblur !== undefined && window.onblur !== storedOnBlur){
                window.onblur = storedOnBlur;
            }
        } catch(e){}
        
        // Re-override hidden state periodically
        try {
            Object.defineProperty(document, 'hidden', {
                configurable: true,
                get: function(){ return false; }
            });
            Object.defineProperty(document, 'visibilityState', {
                configurable: true,
                get: function(){ return 'visible'; }
            });
        } catch(e){}
    }, 1000);

    safeLog('[ExamMod] All bypass protections installed successfully');

    // ========== 8. Stealth AI IPC Communication ==========
    const { ipcRenderer } = require('electron');

    function showStealthToast(message) {
        let toast = document.getElementById('stealth-ai-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'stealth-ai-toast';
            
            const style = document.createElement('style');
            style.innerHTML = `
                #stealth-ai-toast {
                    position: fixed;
                    bottom: 50px;
                    right: 20px;
                    background-color: rgba(0, 0, 0, 0.85);
                    color: white;
                    padding: 10px 20px;
                    border-radius: 8px;
                    font-family: "Segoe UI", sans-serif;
                    font-size: 16px;
                    font-weight: bold;
                    z-index: 2147483647;
                    opacity: 0;
                    transition: opacity 0.3s;
                    pointer-events: none;
                    max-width: 300px;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.3);
                }
                #stealth-ai-toast.show {
                    opacity: 1;
                }
            `;
            document.head.appendChild(style);
            document.body.appendChild(toast);
        }
        
        toast.innerText = message;
        toast.classList.add('show');
        
        // Hide after 4 seconds
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    // Listen for AI responses from main process
    ipcRenderer.on('ai-stealth-response', (event, reply) => {
        
    });

    // Listen for the hotkey from main process
    ipcRenderer.on('trigger-stealth-ai', () => {
        let questionText = '';
        let queIndex = 0;

        // Find the question block under the mouse
        const hoveredElement = document.elementFromPoint(window.__mouseX, window.__mouseY);
        let targetQue = hoveredElement ? hoveredElement.closest('.que') : null;

        // If mouse is not over a question, try to find the first one on screen
        if (!targetQue) {
            const allQues = document.querySelectorAll('.que');
            if (allQues.length > 0) targetQue = allQues[0];
        }

        if (targetQue) {
            const qtextNode = targetQue.querySelector('.qtext');
            const answerNode = targetQue.querySelector('.answer') || targetQue.querySelector('.ablock');
            
            // Check for images in the block
            if (targetQue.querySelector('img')) {
                return; // Silent skip for images
            }

            if (qtextNode) {
                questionText = 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\n';
                if (answerNode) {
                    questionText += 'Opsi:\n' + (answerNode.innerText || answerNode.textContent).trim();
                }
            }

            // Find index of targetQue in all que blocks
            const queBlocks = Array.from(document.querySelectorAll('.que'));
            queIndex = queBlocks.indexOf(targetQue);
            if (queIndex === -1) queIndex = 0;
        } else {
            questionText = window.getSelection().toString() || document.body.innerText.substring(0, 1000);
        }

        if (questionText.trim().length < 5) return;

        ipcRenderer.send('ai-stealth-query', JSON.stringify({ text: questionText, index: queIndex }));
    });

    // Listen for the Auto-Pilot hotkey from main process
    ipcRenderer.on('trigger-auto-pilot-ai', () => {
        const queBlocks = Array.from(document.querySelectorAll('.que'));
        let questions = [];

        if (queBlocks.length > 0) {
            for (let i = 0; i < queBlocks.length; i++) {
                const que = queBlocks[i];
                const qtextNode = que.querySelector('.qtext');
                const answerNode = que.querySelector('.answer') || que.querySelector('.ablock');
                
                if (qtextNode) {
                    let text = 'Soal: ' + (qtextNode.innerText || qtextNode.textContent).trim() + '\\n';
                    if (answerNode) {
                        text += 'Opsi:\\n' + (answerNode.innerText || answerNode.textContent).trim();
                    }
                    questions.push({ index: i, text: text });
                }
            }
        } else {
            // Fallback
            const text = window.getSelection().toString() || document.body.innerText.substring(0, 1000);
            if (text.trim().length >= 5) {
                questions.push({ index: 0, text: text });
            }
        }

        if (questions.length === 0) {
            
            return;
        }

        showStealthToast('Auto-Pilot Scanning (' + questions.length + ' soal)...');
        ipcRenderer.send('ai-auto-pilot-query', JSON.stringify(questions));
    });

})();

