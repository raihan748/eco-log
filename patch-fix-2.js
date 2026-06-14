const fs = require('fs');
let main = fs.readFileSync('main.js', 'utf8');

const startIndex = main.indexOf('async function ollamaChat');
const endIndex = main.indexOf('async function checkOllamaAvailable()');

if (startIndex !== -1 && endIndex !== -1) {
    const newFunction = `async function ollamaChat(message) {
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
                if (e.code === 'ECONNREFUSED') {
                    resolve('? Ollama tidak berjalan. Pastikan Ollama sudah dijalankan (cek system tray).');
                } else {
                    resolve('? Error: ' + e.message);
                }
            });

            req.on('timeout', () => {
                req.destroy();
                resolve('? Timeout — jawaban terlalu lama. Coba pertanyaan yang lebih singkat.');
            });

            req.write(payload);
            req.end();
        });
    }
}

`;
    main = main.substring(0, startIndex) + newFunction + main.substring(endIndex);
    fs.writeFileSync('main.js', main);
    console.log('Fixed syntax error successfully.');
} else {
    console.log('Could not find boundaries.');
}
