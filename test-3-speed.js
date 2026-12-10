const systemPrompt = `# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8\n## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA\n* W = F * s\n* Usaha Nol (W=0): Benda tidak berpindah (s = 0) atau gaya tegak lurus arah perpindahan.\n* Ep = m * g * h\n\nJawab HANYA hurufnya saja, misalnya "A", tanpa alasan apapun.`;

const soal = `Jika sebuah batu seberat 5kg diangkat tegak lurus sejauh 4 meter (g=10), dan di atas sana batunya tidak berpindah kemana-mana. Berapa energi potensialnya saat batu berada di puncak?\nA. 0 J\nB. 20 J\nC. 200 J\nD. 50 J`;

const http = require('http');

console.log("MENGUJI KECEPATAN OLLAMA LOCAL UNTUK 1 SOAL...");
const startTime = Date.now();

const payload = JSON.stringify({
    model: 'llama3.2',
    messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: soal }
    ],
    stream: false,
    options: { temperature: 0.0, num_predict: 10 }
});

const options = { hostname: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        try {
            const ans = JSON.parse(data).message.content;
            console.log("Jawaban:", ans);
            console.log("Waktu Tempuh:", (Date.now() - startTime) + "ms");
        } catch(e) {}
    });
});
req.write(payload);
req.end();
