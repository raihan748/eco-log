const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah 30 soal pilihan ganda di bawah ini. Jawab dengan format "Nomor: [A/B/C/D]" TANPA ALASAN APAPUN. Contoh: "1. A\n2. B". JANGAN BERI TEKS LAIN!\n\n` + 
`# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8
## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA
* W = F * s
* Usaha Nol (W=0): Benda tidak berpindah (s = 0) atau gaya tegak lurus arah perpindahan.
* Gaya searah ditambahkan, berlawanan arah dikurangkan.
* Ep = m * g * h
* Energi tak bisa dimusnahkan, hanya berubah bentuk.
* Tuas: w * lb = F * lk | KM = lk/lb
* Jenis 1 (Tumpu di tengah). Jenis 2 (Beban di tengah). Jenis 3 (Kuasa di tengah).

## DOMAIN 2: GETARAN, GELOMBANG, DAN BUNYI
* f = n/t (Hz). T = t/n (s). T = 1/f
* Transversal: tegak lurus. Longitudinal: searah.
* v = ? * f
* SONAR: s = (v * t) / 2

## DOMAIN 3: STRUKTUR MATERI, BUMI, BENCANA
* Molekul Unsur: Atom sejenis. Molekul Senyawa: Berbeda jenis.
* Litosfer: Kerak, Mantel, Inti Luar, Inti Dalam. Gletser = Cadangan air tawar terbesar.
* Hiposentrum: Dalam bumi. Episentrum: Permukaan bumi.`;

const fs = require('fs');
const soal = fs.readFileSync('adv-soal.txt', 'utf8');

const http = require('http');

console.log("MENGUJI OLLAMA LOCAL (LLAMA 3.2 3B) DENGAN SOAL ADVANCED...");

const payload = JSON.stringify({
    model: 'llama3.2',
    messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: soal }
    ],
    stream: false,
    options: {
        temperature: 0.0,
        num_predict: 800
    }
});

const options = { hostname: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        try {
            const ans = JSON.parse(data).message.content;
            console.log("\nJAWABAN MENTAH:\n" + ans);
        } catch(e) {
            console.log("Error parsing:", data);
        }
    });
});
req.on('error', console.error);
req.write(payload);
req.end();
