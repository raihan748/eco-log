const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah 30 soal pilihan ganda di bawah ini HANYA berdasarkan kisi-kisi berikut. Jawab dengan format "Nomor: [A/B/C/D]" TANPA ALASAN APAPUN. Contoh: "1. A\n2. B". JANGAN BERI TEKS LAIN!\n\n` + 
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

const soal = `1. Sebuah benda didorong dengan gaya 40 N tapi tertahan tembok keras. Usaha yang terjadi? 
A. 40 J  B. 0 J  C. 400 J  D. Negatif
2. Gaya tarik Ani 20 N ke kanan, Budi 30 N ke kanan. Meja geser 2 m. Total usaha? 
A. 20 J  B. 60 J  C. 100 J  D. 10 J
3. Tarik tambang: Grup A tarik 100N kiri, Grup B 120N kanan. Bergeser 1 m. Usaha total? 
A. 20 J  B. 220 J  C. 100 J  D. 120 J
4. Berjalan membawa kardus di atas kepala ke depan sejauh 10m. Usaha melawan gravitasi bumi? 
A. Positif  B. Negatif  C. Maksimal  D. Nol
5. Batu 5 kg di ketinggian 4 m. g=10. Energi Potensial? 
A. 200 J  B. 50 J  C. 20 J  D. 0 J
6. Air terjun PLTA mengubah energi potensial menjadi energi apa sebelum akhirnya memutar turbin listrik? 
A. Kimia  B. Cahaya  C. Kinetik  D. Nuklir
7. Hukum Kekekalan Energi menyatakan bahwa energi... 
A. Bisa dimusnahkan  B. Tidak bisa diciptakan/dimusnahkan  C. Hanya ada bumi  D. Berasal dari matahari saja
8. Gunting memiliki titik tumpu di antara tuas dan beban. Tuas jenis? 
A. 1  B. 2  C. 3  D. 4
9. Pembuka tutup botol (beban di tengah). Tuas jenis? 
A. 1  B. 2  C. 3  D. 4
10. Sekop dan Pinset (kuasa di tengah). Tuas jenis? 
A. 1  B. 2  C. 3  D. 4
11. Lengan kuasa 100 cm, lengan beban 25 cm. Keuntungan mekanis? 
A. 100  B. 25  C. 4  D. 0.25
12. Dalam 1 menit terjadi 600 getaran. Frekuensinya? 
A. 600 Hz  B. 10 Hz  C. 60 Hz  D. 1 Hz
13. Waktu untuk 1 getaran penuh disebut? 
A. Frekuensi  B. Periode  C. Amplitudo  D. Gelombang
14. Jika T = 0.5 s, maka frekuensi f adalah? 
A. 0.5 Hz  B. 2 Hz  C. 5 Hz  D. 1 Hz
15. Gelombang cahaya berupa bukit dan lembah, arah tegak lurus. Disebut? 
A. Longitudinal  B. Elektromagnetik  C. Transversal  D. Mekanik
16. Gelombang bunyi berupa rapatan dan renggangan. Disebut? 
A. Transversal  B. Berdiri  C. Elektromagnetik  D. Longitudinal
17. Panjang gelombang 5 m, frekuensi 10 Hz. Kecepatan rambat? 
A. 50 m/s  B. 2 m/s  C. 0.5 m/s  D. 15 m/s
18. Pantulan SONAR butuh 6 detik (bolak-balik). v=1500 m/s. Jarak ke dasar? 
A. 9000 m  B. 4500 m  C. 1500 m  D. 3000 m
19. Prinsip USG menggunakan sifat bunyi yaitu? 
A. Pembiasan  B. Pemantulan  C. Interferensi  D. Difraksi
20. Oksigen (O2) termasuk molekul? 
A. Senyawa  B. Unsur  C. Campuran  D. Ion
21. Karbon Dioksida (CO2) termasuk molekul? 
A. Unsur  B. Campuran  C. Senyawa  D. Kation
22. Lapisan terdalam bumi yang wujudnya padat (besi nikel) disebut? 
A. Kerak  B. Mantel  C. Inti Dalam  D. Inti Luar
23. Cadangan air tawar terbesar di Bumi adalah? 
A. Danau  B. Air Tanah  C. Rawa  D. Gletser
24. Pusat gempa bumi yang letaknya berada jauh di bawah permukaan bumi disebut? 
A. Hiposentrum  B. Episentrum  C. Seismograf  D. Vulkanik
25. Pusat gempa yang diukur tepat di atas permukaan bumi disebut? 
A. Hiposentrum  B. Episentrum  C. Tektonik  D. Litosfer
26. Jika KM sebuah tuas adalah 5, dan beban 500 N, gaya kuasa yang butuh dikeluarkan? 
A. 100 N  B. 50 N  C. 2500 N  D. 500 N
27. Jika s=0, maka nilai W pasti? 
A. Positif  B. Negatif  C. Maksimal  D. Nol
28. Cepat rambat gelombang v=10 m/s, T=2 s. Panjang gelombang? (Rumus v=lamda/T) 
A. 5 m  B. 20 m  C. 10 m  D. 2 m
29. Molekul H2O (Air) digolongkan sebagai? 
A. Unsur  B. Senyawa  C. Homogen  D. Heterogen
30. Tuas jenis 2 sangat efektif karena? 
A. Beban berada di tengah lk dan lb  B. Tumpu di ujung  C. Beban di tengah sehingga lengan kuasa pasti lebih panjang dari lengan beban  D. Kuasa di tengah`;

const kunciJawaban = ['B', 'C', 'A', 'D', 'A', 'C', 'B', 'A', 'B', 'C', 'C', 'B', 'B', 'B', 'C', 'D', 'A', 'B', 'B', 'B', 'C', 'C', 'D', 'A', 'B', 'A', 'D', 'B', 'B', 'C'];

const http = require('http');

console.log("MENGHITUNG SKOR OLLAMA LOCAL (LLAMA 3.2 3B)...");

const payload = JSON.stringify({
    model: 'llama3.2',
    messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: soal }
    ],
    stream: false,
    options: {
        temperature: 0.1,
        num_predict: 500 // batasi prediksi biar cepat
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
            
            // Hitung skor
            let benar = 0;
            let match;
            const regex = /\d+\.\s*([A-D])/g;
            let i = 0;
            while ((match = regex.exec(ans)) !== null && i < 30) {
                if (match[1] === kunciJawaban[i]) benar++;
                i++;
            }
            console.log(`\nSKOR AKHIR: ${(benar/30)*100}`);
        } catch(e) {
            console.log("Error parsing:", data);
        }
    });
});
req.on('error', console.error);
req.write(payload);
req.end();
