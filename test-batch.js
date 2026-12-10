const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah soal HANYA berdasarkan kisi-kisi berikut. Jika jawabannya ada di kisi-kisi, berikan jawaban langsung sesuai teks tersebut. JANGAN membuat teori baru jika bertentangan dengan kisi-kisi ini.\n\n` + 
`# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8
## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA
### 1. Konsep Usaha (W) dan Perpindahan (s)
* **Definisi Fisika**: Usaha terjadi jika gaya yang diberikan pada benda menyebabkan benda tersebut mengalami perpindahan yang searah dengan gaya.
* **Formulasi Dasar**: W = F * s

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
    * **Jenis 3 (Kuasa di tengah)**: Pinset, stapler, sekop.

## DOMAIN 2: GETARAN, GELOMBANG, DAN BUNYI
### 1. Getaran dan Hubungan Periode (T) & Frekuensi (f)
* **Frekuensi (f)**: Banyaknya getaran per detik (Hz). f = n/t
* **Periode (T)**: Waktu untuk 1 getaran penuh (s). T = t/n

### 2. Gelombang
* **Gelombang Transversal**: Arah rambat tegak lurus arah getar (bukit & lembah).
* **Gelombang Longitudinal**: Arah rambat searah dengan arah getar (rapatan & renggangan).
* **Rumus**: v = ? * f

## DOMAIN 3: STRUKTUR MATERI, STRUKTUR BUMI, DAN BENCANA ALAM
### 1. Karakteristik Atom dan Molekul
* **Molekul Unsur**: Gabungan atom SEJENIS. Contoh: O2, H2.
* **Molekul Senyawa**: Gabungan atom BERBEDA JENIS. Contoh: H2O, CO2, NaCl.

### 2. Struktur Bumi & Komponen Hidrosfer
* **Hidrosfer**: Laut, Sungai, Rawa, Air Tanah (akuifer), Gletser (cadangan air tawar terbesar).

### 3. Mitigasi dan Mekanisme Gempa Bumi
* **Hiposentrum**: Pusat gempa di DALAM bumi.
* **Episentrum**: Pusat gempa di PERMUKAAN bumi.`;

const questions = [
    "Soal 1 (Gelombang): Sebuah gelombang tali memiliki jarak antara dua bukit terdekat 4 meter. Jika dalam 10 sekon terjadi 5 gelombang penuh, hitunglah cepat rambat gelombang tersebut!",
    "Soal 2 (Gempa): Sebuah stasiun mendeteksi adanya patahan kerak bumi sejauh 15 km di bawah laut yang memicu tsunami. Termasuk episentrum atau hiposentrumkah titik 15 km di bawah bumi tersebut? Jelaskan berdasarkan kisi-kisi!",
    "Soal 3 (Pesawat Sederhana): Seseorang memindahkan pasir dengan gerobak roda satu. Berdasarkan kisi-kisi, gerobak roda satu termasuk tuas jenis berapa? Dimana letak bebannya?",
    "Soal 4 (Energi): Air terjun dengan ketinggian 20 meter menjatuhkan 500 kg air setiap detiknya. Jika g = 10 m/s^2, berapakah energi potensial air tersebut? Berubah jadi energi apakah saat jatuh?",
    "Soal 5 (Atom): Tumbuhan menyerap gas CO2 dari udara. Berdasarkan kisi-kisi, apakah CO2 termasuk molekul unsur atau molekul senyawa? Jelaskan!"
];

async function runTests() {
    console.log("MEMULAI PENGUJIAN BATCH (5 SOAL HOTS) KE GROQ API...\n");
    for(let i=0; i<questions.length; i++) {
        console.log(`\n======================================`);
        console.log(`PENGUJIAN ${questions[i]}`);
        console.log(`======================================`);
        
        try {
            const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (process.env.GROQ_API_KEY || 'YOUR_GROQ_API_KEY') },
                body: JSON.stringify({
                    model: 'llama-3.3-70b-versatile',
                    messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: questions[i] }],
                    temperature: 0.1
                })
            });
            const data = await res.json();
            console.log(`JAWABAN AI:\n${data.choices[0].message.content}\n`);
        } catch(e) {
            console.error("Gagal", e);
        }
    }
}
runTests();
