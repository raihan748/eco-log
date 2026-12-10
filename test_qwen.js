const http = require('http');

const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah soal HANYA berdasarkan kisi-kisi berikut. Jika jawabannya ada di kisi-kisi, berikan jawaban langsung sesuai teks tersebut. JANGAN membuat teori baru jika bertentangan dengan kisi-kisi ini.

# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8

## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA
### 1. Konsep Usaha (W) dan Perpindahan (s)
* **Definisi Fisika**: Usaha terjadi jika gaya yang diberikan pada benda menyebabkan benda tersebut mengalami perpindahan yang searah dengan gaya.
* **Formulasi Dasar**: W = F * s
* **Syarat Nilai Usaha**:
    * **Usaha Positif**: Gaya searah dengan perpindahan.
    * **Usaha Negatif**: Gaya berlawanan arah dengan perpindahan (misal: gaya gesek).
    * **Usaha Nol (W=0)**: Benda tidak berpindah (s = 0) atau gaya tegak lurus dengan arah perpindahan.

### 2. Analisis Dua Kondisi Gaya Berbeda (Gaya Segaris/Resultan)
* **Aturan Arah Gaya**: Gaya searah ditambahkan, berlawanan arah dikurangkan. Rumus W = ΣF * s.

### 3. Energi Potensial (Ep) dan Perubahan Energi
* **Energi Potensial Gravitasi**: Ep = m * g * h
* **Hukum Kekekalan Energi**: Energi tidak dapat diciptakan/dimusnahkan, hanya berubah bentuk.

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
* Hubungan berbanding terbalik: T = 1/f atau f = 1/T

### 2. Gelombang
* **Gelombang Transversal**: Arah rambat tegak lurus arah getar (bukit & lembah).
* **Gelombang Longitudinal**: Arah rambat searah dengan arah getar (rapatan & renggangan).
* **Rumus**: v = λ * f

### 3. Pemantulan Bunyi yang Bermanfaat
* **SONAR**: s = (v * t) / 2

## DOMAIN 3: STRUKTUR MATERI, STRUKTUR BUMI, DAN BENCANA ALAM
### 1. Karakteristik Atom dan Molekul
* **Molekul Unsur**: Gabungan atom SEJENIS. Contoh: O2, H2.
* **Molekul Senyawa**: Gabungan atom BERBEDA JENIS. Contoh: H2O, CO2, NaCl.

### 2. Struktur Bumi & Komponen Hidrosfer
* **Litosfer**: Kerak Bumi, Mantel Bumi, Inti Luar, Inti Dalam.
* **Hidrosfer**: Laut, Sungai, Rawa, Air Tanah (akuifer), Gletser.

### 3. Mitigasi dan Mekanisme Gempa Bumi
* **Hiposentrum**: Pusat gempa di DALAM bumi.
* **Episentrum**: Pusat gempa di PERMUKAAN bumi.
* **Seismograf**: Alat pencatat gempa.
`;

const question = `Soal 1 (Integrasi Indikator 1, 3, dan 5: Mekanika Vektor & Disipasi Termal Fluida Kental)

Sebuah wahana nirawak penguji sistem pendingin data center bergerak dari titik asal (0,0) meter pada bidang horizontal. Wahana digerakkan oleh motor jet mini yang memberikan gaya dorong konstan sebesar 800 N ke arah Timur. Namun, sistem sirkulasi udara raksasa di dalam ruangan menghasilkan gaya hambat lateral (ke arah Selatan) yang besarnya berubah terhadap posisi sumbu-x, dirumuskan sebagai F_selatan = 40x (di mana x adalah posisi horizontal wahana dalam meter). Pada saat yang sama, kebocoran cairan pendingin di lantai menciptakan gaya gesek viskos yang melawan arah gerak instan wahana sebesar 200 N konstan. Jika wahana berhasil meluncur hingga mencapai koordinat x = 10 meter, dan akibat gaya hambat tersebut posisi koordinat y-nya bergeser sejauh 5 meter ke Selatan, berapakah usaha total aktual yang dilakukan oleh komponen gaya penggerak bersih (gaya motor dikurangi seluruh hambatan) tepat pada sumbu pergerakan utamanya (sumbu-x)?
A. 4.000 Joule
B. 6.000 Joule
C. 7.500 Joule
D. 8.000 Joule`;

const prompt = `Tugasmu adalah memecahkan soal pilihan ganda berikut secara sistematis dan akurat.
Langkah-langkah responmu:
1. Tulis seluruh penalaran, coret-coretan, dan hitungan fisikamu di dalam tag <rahasia>...</rahasia>.
2. Di baris paling akhir, tentukan pilihan jawaban paling tepat dan tuliskan huruf opsinya saja di dalam tag <jawaban>...</jawaban> (contoh: jika jawaban paling tepat adalah A, tulis <jawaban>A</jawaban>). JANGAN memilih opsi yang tidak ada dalam soal!

Berikut adalah soalnya:
` + question;

const data = JSON.stringify({
  model: 'qwen2.5:7b',
  prompt: prompt,
  system: systemPrompt,
  stream: false,
  options: {
    temperature: 0.0,
    num_ctx: 2048,
    num_thread: 2
  }
});

const options = {
  hostname: '127.0.0.1',
  port: 11434,
  path: '/api/generate',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = http.request(options, (res) => {
  let responseBody = '';
  res.on('data', (chunk) => {
    responseBody += chunk;
  });
  res.on('end', () => {
    try {
      const parsed = JSON.parse(responseBody);
      console.log(parsed.response);
    } catch (e) {
      console.log('Error parsing response:', responseBody);
    }
  });
});

req.on('error', (e) => {
console.error('Problem with request: ' + e.message);
});

req.write(data);
req.end();
