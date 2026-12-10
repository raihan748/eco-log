const http = require('http');

const userQuestion = `1. Seorang playmaker basket sedang melakukan penetrasi (drive) ke arah ring. Ia memberikan gaya dorong ke depan sebesar 350 N. Saat bersamaan, seorang pemain bertahan lawan mencoba menahannya dengan gaya 200 N dari arah depan. Sepatu sang playmaker menghasilkan gaya gesek statis maksimum 180 N dengan lantai lapangan, namun karena ia terus bergerak maju, gaya gesek kinetik yang bekerja adalah 100 N melawan arah geraknya. Jika ia berhasil menerobos sejauh 2,5 meter sebelum melompat, berapakah total usaha mekanik resultan yang bekerja pada sistem tubuhnya selama pergerakan mendatar tersebut?

A. 125 Joule
B. 375 Joule
C. 500 Joule
D. 875 Joule`;

// Chain of Thought prompt to ensure high accuracy for math/physics
let promptText = "Bedah soal berikut langkah demi langkah. Tuliskan rumus yang kamu pakai dan hitung perlahan. Di akhir penjelasanmu, wajib tutup dengan baris bertuliskan: 'Jawaban Akhir: [HURUF]'. Hanya sebutkan abjad pilihan ganda (A/B/C/D/E).\n\n" + userQuestion;

const payload = JSON.stringify({
    model: 'ExambroBot',
    prompt: promptText,
    stream: false
});

const options = { hostname: '127.0.0.1', port: 11434, path: '/api/generate', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

console.log("Menguji Chain of Thought Mode...");
const req = http.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            const reply = JSON.parse(data).response.trim();
            console.log("== HASIL DARI AI ==");
            console.log(reply);
            
            console.log("\n== HASIL EKSTRAKSI APLIKASI ==");
            let match = reply.match(/Jawaban Akhir:\s*([A-E])/i);
            if (match) {
                console.log("Abjad yang akan diklik otomatis: " + match[1].toUpperCase());
            } else {
                console.log("Gagal mengekstrak abjad!");
            }
            
        } catch(e) { console.error("Error", e); }
    });
});
req.on('error', console.error);
req.write(payload);
req.end();
