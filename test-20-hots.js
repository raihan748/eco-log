const systemPrompt = `Kamu adalah AI asisten ujian yang brilian. Jawablah 20 soal pilihan ganda di bawah ini HANYA berdasarkan kisi-kisi berikut. Jawablah dengan format "Nomor: [A/B/C/D] - [Alasan Singkat]".\n\n` + 
`# KNOWLEDGE BASE: KISI-KISI IPA KELAS 8
## DOMAIN 1: USAHA, ENERGI, DAN PESAWAT SEDERHANA
### 1. Konsep Usaha (W) dan Perpindahan (s)
* W = F * s
* Usaha Nol (W=0): Benda tidak berpindah (s = 0) atau gaya tegak lurus arah perpindahan.
### 2. Resultan Gaya
* Gaya searah ditambahkan, berlawanan arah dikurangkan.
### 3. Energi Potensial (Ep)
* Ep = m * g * h
* Energi tak bisa dimusnahkan, hanya berubah bentuk.
### 4. Tuas / Pengungkit
* w * lb = F * lk | KM = lk/lb
* Jenis 1 (Tumpu di tengah): Gunting. Jenis 2 (Beban di tengah): Gerobak. Jenis 3 (Kuasa di tengah): Sekop.

## DOMAIN 2: GETARAN, GELOMBANG, DAN BUNYI
### 1. Getaran (T & f)
* f = n/t (Hz). T = t/n (s). T = 1/f
### 2. Gelombang
* Transversal: tegak lurus (bukit lembah). Longitudinal: searah (rapatan renggangan).
* v = ? * f
### 3. Pemantulan Bunyi
* SONAR: s = (v * t) / 2

## DOMAIN 3: STRUKTUR MATERI, BUMI, BENCANA
### 1. Atom dan Molekul
* Molekul Unsur: Atom sejenis (O2, P4). Molekul Senyawa: Berbeda jenis (H2O, CO2).
### 2. Bumi & Hidrosfer
* Litosfer: Kerak, Mantel, Inti Luar, Inti Dalam. Gletser = Cadangan air tawar terbesar.
### 3. Gempa
* Hiposentrum: Dalam bumi. Episentrum: Permukaan bumi.`;

const soal = `UJIAN 20 SOAL PILIHAN GANDA HOTS:
1. Andi mendorong meja ke kanan dengan gaya 50 N, tapi ada gaya gesek 10 N ke kiri. Meja bergeser 2 m. Berapa total usaha? 
A. 100 J  B. 120 J  C. 80 J  D. 20 J

2. Budi menahan beban 1000 N di atas kepalanya selama 1 jam tanpa bergerak sedikitpun. Usaha yang dilakukan Budi adalah? 
A. 1000 J  B. 3600 J  C. 100 J  D. 0 J

3. Energi potensial kelapa m=2 kg yang berada di ketinggian 5m (g=10) adalah? 
A. 100 J  B. 50 J  C. 20 J  D. 10 J

4. Energi tidak dapat diciptakan atau dimusnahkan. Pada PLTA, urutan perubahan energinya adalah? 
A. Kinetik -> Potensial -> Listrik  B. Potensial -> Kinetik -> Listrik  C. Listrik -> Potensial -> Kinetik  D. Kinetik -> Listrik -> Potensial

5. Tuas memiliki lengan kuasa 200 cm dan lengan beban 50 cm. Keuntungan Mekanisnya (KM) adalah? 
A. 4  B. 0.25  C. 100  D. 250

6. Gunting dan tang termasuk tuas jenis ke berapa? 
A. Jenis 1  B. Jenis 2  C. Jenis 3  D. Jenis 4

7. Jika dalam 2 detik terjadi 10 getaran, berapakah frekuensinya? 
A. 20 Hz  B. 10 Hz  C. 5 Hz  D. 0.2 Hz

8. Gelombang tali arah rambatnya tegak lurus dengan arah getarnya. Termasuk gelombang? 
A. Longitudinal  B. Elektromagnetik  C. Transversal  D. Bunyi

9. Cepat rambat gelombang 10 m/s dengan panjang gelombang 2 m. Berapa frekuensinya? 
A. 20 Hz  B. 5 Hz  C. 12 Hz  D. 8 Hz

10. Kapal menembakkan SONAR ke dasar laut, pantulan kembali dalam 4 detik. Jika v bunyi di air 1500 m/s, kedalaman laut adalah? 
A. 6000 m  B. 3000 m  C. 1500 m  D. 750 m

11. Molekul O3 (Ozon) terbentuk dari 3 atom Oksigen. Termasuk apakah O3 ini? 
A. Molekul Senyawa  B. Molekul Unsur  C. Campuran Homogen  D. Ion Positif

12. CO2 (Karbon Dioksida) terdiri dari unsur Karbon dan Oksigen. Termasuk? 
A. Molekul Senyawa  B. Molekul Unsur  C. Campuran  D. Gas Mulia

13. Cadangan air tawar terbesar di hidrosfer bumi tersimpan dalam bentuk? 
A. Air Tanah  B. Sungai  C. Danau  D. Gletser

14. Pusat gempa yang berada di kedalaman perut bumi disebut? 
A. Episentrum  B. Seismograf  C. Hiposentrum  D. Tsunami

15. Gelombang bunyi merupakan gelombang longitudinal karena? 
A. Merambat di udara  B. Berupa bukit dan lembah  C. Arah rambat searah arah getar (rapatan & renggangan)  D. Bisa memantul

16. Tuas yang titik bebannya berada di antara titik tumpu dan titik kuasa adalah? 
A. Gunting  B. Gerobak roda satu  C. Pinset  D. Sekop

17. Apabila arah gaya tegak lurus dengan arah perpindahan, berapakah usahanya? 
A. Positif  B. Negatif  C. Maksimal  D. Nol

18. Alat untuk mencatat gelombang gempa disebut? 
A. Richter  B. Seismograf  C. SONAR  D. Barometer

19. Pada saat buah mangga jatuh dari pohonnya, Ep mangga akan? 
A. Tetap  B. Bertambah  C. Berkurang dan berubah jadi Kinetik  D. Nol sejak awal

20. Dua gaya searah F1=30 N dan F2=20 N mendorong balok sejauh 5m. Usahanya adalah? 
A. 250 J  B. 50 J  C. 150 J  D. 100 J`;

async function run() {
    console.log("MENGIRIM 20 SOAL HOTS KE GROQ API...\n");
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (process.env.GROQ_API_KEY || 'YOUR_GROQ_API_KEY') },
        body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: soal }],
            temperature: 0.1
        })
    });
    const data = await res.json();
    console.log(data.choices[0].message.content);
}
run();
