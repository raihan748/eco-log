const http = require('http');

const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah soal berikut secara "X-Ray Mode". Artinya, sebelum menjawab, bedah soal ini langkah demi langkah, tunjukkan rumus yang kamu pakai, hitung matematika untuk setiap paragraf, dan jelaskan logikamu seperti seorang profesor Fisika. Setelah selesai membedah, berikan kesimpulan "Jawaban Akhir: [A/B/C/D]".\n\n` + 
`# KISI-KISI ILMU IPA KELAS 8:\n` + 
`- Usaha (W) = F * s. Gaya searah ditambahkan. Total usaha path-dependent (akumulasi).\n` + 
`- Resultan perpindahan (Pythagoras): sqrt(x^2 + y^2).\n` + 
`- Tuas: KM = lk / lb. Gaya Kuasa = Beban / KM.\n` + 
`- Tuas Jenis 1 (Tumpu di tengah), Jenis 2 (Beban di tengah), Jenis 3 (Kuasa di tengah).\n` + 
`- Frekuensi (f) = 1 / Periode (T).\n` + 
`- Jarak Sonar/Gema (s) = (v * t) / 2.\n` + 
`- Gelombang Primer (P) tiba sebelum Sekunder (S). Episentrum di laut picu tsunami.\n\n` + 
`PERTANYAAN:\n` + 
`Studi Kasus: Insiden Fasilitas "Abyss-8" ... (teks soal dari pengguna)`;

const userQuestion = `Fasilitas riset bawah laut "Abyss-8" dibangun di cekungan samudra yang berbatasan langsung dengan palung laut aktif di zona subduksi lempeng tektonik. Suatu hari, sensor seismik dasar laut mendeteksi datangnya Gelombang Primer (P) yang kemudian disusul oleh Gelombang Sekunder (S). Guncangan besar ini memicu struktur "base isolator" pada fondasi fasilitas bekerja ekstrem meredam getaran seismik. Di permukaan samudra tepat di atas fasilitas, massa kolom air laut dalam terangkat naik membentuk gelombang transversal raksasa.

Di dalam fasilitas, kerusakan terjadi. Sebuah puing beton bermassa 200 kg runtuh dan memblokir akses ke palka kapsul darurat. Teknisi A mendorong puing itu lurus ke arah Utara sejauh 5 meter dengan gaya dorong 400 N, sementara Teknisi B menarik puing tersebut dari sisi berlawanan menggunakan tali ke arah Utara juga dengan gaya 150 N. Setelah maju 5 meter, lorong tersebut runtuh, memaksa mereka berbelok 90 derajat ke arah Timur. Mereka kembali mendorong puing sejauh 12 meter lurus ke Timur dengan resultan gaya dorong konstan sebesar 250 N searah lintasan.

Tiba di palka darurat, mereka mendapati pintu baja palka seberat 1.000 N macet. Mereka menggunakan sebatang tuas besi baja (paduan molekul yang sangat rapat) sepanjang 2 meter. Teknisi menyelipkan ujung tuas ke bawah pintu (sebagai beban) tepat pada jarak 0,5 meter dari batas lantai beton yang digunakan sebagai titik tumpu utama, lalu mereka menekan ujung tuas yang lain.

Setelah berhasil mencongkel pintu, mereka masuk ke dalam kapsul penyelamat. Mesin kapsul dihidupkan, memicu baling-baling penggerak berputar stabil dengan periode 0,02 sekon. Untuk menghindari benturan dengan karang saat bermanuver naik, sistem navigasi kapsul menembakkan sinyal gelombang ultrasonik ke arah dasar laut. Pantulan gema sonar tersebut ditangkap kembali oleh sensor tepat 4 detik kemudian. (Diketahui cepat rambat bunyi di dalam air laut tersebut adalah 1.500 m/s).

Berdasarkan keseluruhan analisis lintas-konsep dari peristiwa di atas, pilihlah SATU evaluasi ilmiah di bawah ini yang SELURUH pernyataannya bernilai BENAR dan akurat secara Fisika, Kimia, dan Ilmu Bumi!

A. Gempa tektonik dari zona subduksi litosfer tersebut memicu tsunami di area hidrosfer, yang dibuktikan dengan datangnya Gelombang S lebih dulu daripada Gelombang P. Total usaha mekanik untuk memindahkan puing adalah 5.750 Joule. Tuas yang digunakan berjenis pertama dengan gaya kuasa minimal 250 N. Kapsul berada pada jarak 6.000 meter dari dasar laut saat sonar ditembakkan.

B. Base isolator bekerja dengan mengubah energi kinetik gempa sepenuhnya menjadi energi bunyi tanpa sisa. Karena lintasan puing berbelok 90 derajat membentuk segitiga siku-siku, perpindahan totalnya adalah 13 meter, sehingga total usaha secara absolut bernilai nol. Baling-baling kapsul memiliki frekuensi 0,5 Hz dan sonar menggunakan gelombang audiosonik.

C. Episentrum di zona subduksi berpotensi memindahkan kolom air hidrosfer yang menjadi cikal bakal tsunami. Walaupun jarak perpindahan lurus (resultan vektor) puing dari awal ke akhir adalah 13 meter, total akumulasi usaha mekanik berdasarkan lintasan dorongnya bernilai 5.750 Joule. Tuas tersebut berfungsi sebagai tuas jenis kedua yang memberikan Keuntungan Mekanis 4, sehingga pintu dapat diangkat dengan gaya 250 N. Baling-baling bergetar dengan frekuensi 50 Hz, dan posisi kapsul tepat 3.000 meter di atas dasar laut.

D. Air laut dan baja tuas sama-sama diklasifikasikan murni sebagai molekul unsur padat dan cair. Usaha yang dilakukan saat mendorong ke Utara (2.750 Joule) saling meniadakan dengan usaha saat mendorong ke Timur (3.000 Joule) akibat perbedaan sumbu gravitasi. Tuas jenis ketiga tersebut membutuhkan gaya kuasa 4.000 N, dan pemantulan sonar membuktikan bahwa gelombang mekanik tidak membutuhkan medium untuk merambat.`;

const payload = JSON.stringify({
    model: 'llama3.2',
    messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userQuestion }
    ],
    stream: true,
    options: { temperature: 0.0, num_predict: 2000 }
});

const options = { hostname: '127.0.0.1', port: 11434, path: '/api/chat', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

console.log("==========================================");
console.log("X-RAY MODE ACTIVATED. INITIATING ANALYSIS...");
console.log("==========================================\n");

const req = http.request(options, (res) => {
    res.on('data', (chunk) => { 
        try {
            const part = JSON.parse(chunk.toString());
            if(part.message && part.message.content) {
                process.stdout.write(part.message.content);
            }
        } catch(e){}
    });
});
req.on('error', console.error);
req.write(payload);
req.end();
