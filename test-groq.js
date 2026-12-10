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
* **Hukum Kekekalan Energi**: Energi tidak dapat diciptakan/dimusnahkan, hanya berubah bentuk. Contoh: Air terjun (Ep -> Ek -> Listrik).`;

const message = 'Soal HOTS: Ani dan Budi mendorong sebuah lemari. Ani mendorong ke kanan dengan gaya 50 N, dan Budi mendorong ke kiri dengan gaya 20 N. Lemari bergeser sejauh 3 meter ke kanan. Hitunglah total usaha yang dilakukan dan tentukan apakah usaha tersebut positif atau negatif!';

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
}).then(res => res.json()).then(data => console.log(data.choices[0].message.content)).catch(console.error);
