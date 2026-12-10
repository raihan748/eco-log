const fs = require('fs');
const http = require('http');

const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawab HANYA dengan format "Jawaban: [A/B/C/D]" TANPA ALASAN APAPUN. JANGAN BERI TEKS LAIN!\n\n` + 
`# KISI-KISI IPA KELAS 8\n` + 
`1. W = F * s (searah ditambah, berlawanan dikurang)\n` + 
`2. Ep = m * g * h\n` + 
`3. f = n/t, T = t/n, v = ? * f, SONAR s = (v * t) / 2\n` + 
`4. Molekul Unsur: sejenis. Senyawa: berbeda.\n` + 
`5. Hiposentrum: dalam, Episentrum: permukaan.\n` + 
`6. Likuifaksi: daya dukung tanah hilang.\n` + 
`7. Base isolation: perpanjang periode alami.`;

const text = fs.readFileSync('adv-soal.txt', 'utf8');
const questions = text.split(/(?=\n\d+\.\s)/).filter(q => /^\n?\d+\./.test(q));

async function askOllama(qText) {
    return new Promise((resolve) => {
        const payload = JSON.stringify({
            model: 'llama3.2',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: qText.trim() }
            ],
            stream: false,
            options: { temperature: 0.0, num_predict: 50 }
        });

        const options = { hostname: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data).message.content.trim());
                } catch(e) {
                    resolve("Error parsing");
                }
            });
        });
        req.on('error', () => resolve("Request failed"));
        req.write(payload);
        req.end();
    });
}

async function run() {
    console.log(`Menemukan ${questions.length} soal. Memproses SATU PER SATU...`);
    for (let i = 0; i < questions.length; i++) {
        const qLines = questions[i].trim().split('\n');
        const qNumber = qLines[0].substring(0, Math.min(10, qLines[0].length));
        const ans = await askOllama(questions[i]);
        console.log(`Soal ${qNumber} -> ${ans}`);
    }
    console.log("SELESAI KESELURUHAN!");
}

run();
