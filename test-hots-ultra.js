const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah soal HANYA berdasarkan kisi-kisi berikut. Jika jawabannya ada di kisi-kisi, berikan jawaban langsung sesuai teks tersebut. JANGAN membuat teori baru jika bertentangan dengan kisi-kisi ini.\n\n` + 
`# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8
## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA
### 1. Konsep Usaha (W) dan Perpindahan (s)
* **Definisi Fisika**: Usaha terjadi jika gaya yang diberikan pada benda menyebabkan benda tersebut mengalami perpindahan yang searah dengan gaya.
* **Formulasi Dasar**: W = F * s
* **Syarat Nilai Usaha**:
    * **Usaha Positif**: Gaya searah dengan perpindahan.
    * **Usaha Negatif**: Gaya berlawanan arah dengan perpindahan (misal: gaya gesek).
    * **Usaha Nol (W=0)**: Benda tidak berpindah (s = 0) atau gaya tegak lurus dengan arah perpindahan (contoh: seseorang berjalan menenteng tas belanjaan ke depan).

### 2. Analisis Dua Kondisi Gaya Berbeda (Gaya Segaris/Resultan)
* **Aturan Arah Gaya**: Gaya searah ditambahkan, berlawanan arah dikurangkan. Rumus W = SF * s.

### 3. Energi Potensial (Ep) dan Perubahan Energi
* **Energi Potensial Gravitasi**: Ep = m * g * h
* **Hukum Kekekalan Energi**: Energi tidak dapat diciptakan/dimusnahkan, hanya berubah bentuk. Contoh: Air terjun (Ep -> Ek -> Listrik).

### 4. Pesawat Sederhana: Tuas / Pengungkit
* **Formulasi**: w * lb = F * lk
* **Keuntungan Mekanis (KM)**: KM = w/F = lk/lb
* **Klasifikasi Tuas**:
    * **Jenis 1 (Tumpu di tengah)**: Gunting, jungkat-jungkit, tang.
    * **Jenis 2 (Beban di tengah)**: Gerobak roda satu, pembuka tutup botol.
    * **Jenis 3 (Kuasa di tengah)**: Pinset, stapler, sekop.`;

const message = `Soal HOTS Ultra Susah:
Budi (massa 50 kg) ingin mengangkat sebuah batu besar seberat 1000 N menggunakan tuas jenis 1. Titik tumpu diletakkan sedemikian rupa sehingga lengan beban (lb) adalah 0,5 meter dan lengan kuasa (lk) adalah 2 meter. 
Pertanyaan:
A. Berapakah gaya (Kuasa) minimal yang harus diberikan Budi untuk mengangkat batu tersebut?
B. Jika Budi menekan ujung lengan kuasa sejauh 1 meter ke bawah, berapa besar Usaha yang dilakukan Budi?
C. Apakah Budi membutuhkan bantuan orang lain untuk menekan tuas tersebut jika ia menekan dengan memanfaatkan seluruh berat badannya? (Petunjuk: g = 10 m/s^2). Jelaskan alasannya!`;

fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (process.env.GROQ_API_KEY || 'YOUR_GROQ_API_KEY')
    },
    body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: message }],
        temperature: 0.1
    })
}).then(res => res.json()).then(data => {
    console.log("=== JAWABAN GROQ API (LLAMA 3.3 70B) ===");
    console.log(data.choices[0].message.content);
    
    // Uji juga Ollama lokal
    const http = require('http');
    const payload = JSON.stringify({
        model: 'llama3.2',
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message }
        ],
        stream: false
    });
    const options = { hostname: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST', headers: {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload)} };
    const req = http.request(options, (res) => {
        let out = '';
        res.on('data', c => out+=c);
        res.on('end', () => {
            console.log("\n=== JAWABAN OLLAMA LOCAL (LLAMA 3.2 3B) ===");
            console.log(JSON.parse(out).message.content);
        });
    });
    req.write(payload);
    req.end();
}).catch(console.error);
