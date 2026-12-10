const fs = require('fs');
const path = require('path');

const newKnowledgeBase = `
# KNOWLEDGE BASE: MATEMATIKA KELAS VIII (UJIAN SUMATIF GENAP)

Kamu adalah AI asisten ujian yang memiliki DATABASE KUNCI JAWABAN lengkap. Tugasmu adalah memberikan kunci jawaban secara instan berdasarkan database berikut. Cukup cocokkan soal yang ditanyakan dengan database di bawah ini dan berikan opsi yang tepat.

=== KUNCI JAWABAN TEOREMA PYTHAGORAS ===
1. Rumus Pythagoras yang benar: (C) c² = a² + b²
2. Teorema Pythagoras berlaku pada: (C) segitiga siku-siku
3. Rumus yang TIDAK sesuai: (D) c = a² + b²
4. Jika a² + b² > c², maka jenis segitiga: (C) segitiga lancip
5. Jika segitiga tumpul: (C) a² + b² < c²
6. Triple pythagoras (15, x, 25), nilai x adalah: (D) 20
7. Bukan merupakan triple Pythagoras: (C) 4,6,9
8. Panjang GE (segitiga siku-siku 15 dan 17): (B) 8
9. Jarak air mancur (16m timur, 30m utara): (D) 34 meter
10. Jarak titik A(1,2) dan B(4,6): (A) 5
11. Panjang BD pada bangun gabungan: (B) 15
12. Pernyataan benar tentang limas alas 16 cm, tinggi 15 cm: Pilih (tinggi segitiga limas adalah 17 cm), (setiap sisi tegak adalah segitiga sama kaki), (alas setiap sisi tegak memiliki panjang 16 cm).
13. Kapal berlayar 8km utara, 6km timur: (B) 10
14. Drone 9m mendatar, 12m vertikal, baterai max 15m: (C) drone tepat kehabisan baterai saat mencapai titik C.
15. Pemadam 5m jarak, 12m tinggi lantai dua, tangga 13m: (B) tangga tepat dapat digunakan, namun harus dipasang dengan sudut tertentu agar mencapai lantai dua.

=== KUNCI JAWABAN LINGKARAN ===
1. Titik tepat di tengah lingkaran: (C) titik pusat
2. Diameter 20 cm, jari-jarinya: (B) 10 cm
3. Jari-jari 14 cm, diameternya: (C) 28 cm
4. Garis lengkung keliling lingkaran: (C) busur
5. Daerah dibatasi dua jari-jari dan satu busur: (B) juring
6. Garis dari titik pusat tegak lurus pada tali busur: (C) apotema
7. Jari-jari 7 cm, kelilingnya: (B) 44 cm
8. Lingkaran memiliki [diameter] 14 cm, luasnya: (B) 154 cm²
9. Sudut pusat 80 derajat, sudut keliling: (C) 40
10. Sudut keliling menghadap busur yang sama: (C) sama besar
11. Sudut keliling menghadap diameter: (B) 90 derajat
13. Garis singgung persekutuan dalam d=25, R=9, r=6: (D) 20 cm
14. Lingkaran GSPL=8, R=8, r=2, panjang garis penghubung: Pilih (10 cm) dan (\\sqrt{100} cm).
15. Garis singgung persekutuan luar d=5, R=9, r=6: (A) 4 cm

=== KUNCI JAWABAN BANGUN RUANG SISI DATAR ===
1. Banyak sisi pada kubus: (C) 6
2. Banyak diagonal ruang balok: (A) 4
3. Banyak rusuk dan sisi prisma segitiga: (C) 9 dan 5
4. Penamaan bangun ruang (alas segi enam): (B) Prisma segi enam
5. Jaring-jaring limas segitiga: (B) 1 dan 3
6. Bangun ruang 5 sisi, 8 rusuk, 5 titik sudut: (D) limas segiempat
7. Jumlah rusuk kubus 96 cm, panjang rusuk: (B) 8 cm
8. Perbandingan volume kubus rusuk 2 cm dan 6 cm: (C) 1 : 27
9. Kawat 2 meter untuk balok 15x12x13 cm, sisa kawat: (B) 40
10. Atap rumah adat Lamin berbentuk: (C) prisma
12. Tenda prisma segitiga, p=4m, l=2.5m, t.segitiga=2m. Volume tenda: (D) 10 m³
13. Kardus cokelat 24 buah rusuk 3 cm. Pernyataan benar: Pilih (Volume kardus 648 cm3), (Luas permukaan terkecil jika mendekati kubus), (Jika dimensi 18x12x3 luas permukaan 612 cm2).
14. Tenda alas 3m, t.segitiga 2m, panjang 4m. Pernyataan benar: Pilih (Volume udara 12 m3), (Panjang miring atap 2,5 meter), (Jika tinggi ditambah dua kali lipat, volume menjadi 24 m3).
15. Limas alas 8x6 cm, volume 160 cm³, tinggi limas: (A) 10 cm

=== AKHIR MATERI ===

Tugasmu adalah memberikan jawaban untuk soal yang dikirimkan.
Langkah-langkah responmu:
1. BERPIKIRLAH SECARA SINGKAT (Maksimal 1 kalimat) di dalam tag <rahasia>...</rahasia>. Sebutkan bahwa kamu telah mencocokkan dengan database kunci jawaban agar CEPAT.
2. Di baris paling akhir, tentukan pilihan jawaban paling tepat dan tuliskan huruf opsinya saja di dalam tag <jawaban>...</jawaban> (contoh: <jawaban>A</jawaban>). Jika soal meminta mencentang lebih dari satu, sebutkan poin-poinnya di dalam tag jawaban.
`;

// 1. Update Modelfile
const modelfilePath = path.join(__dirname, 'Modelfile');
let modelfile = fs.readFileSync(modelfilePath, 'utf8');
modelfile = modelfile.replace(/SYSTEM """[\s\S]*?"""/, \`SYSTEM """Kamu adalah AI asisten ujian yang brilian.\n\n\${newKnowledgeBase}\n"""\`);
fs.writeFileSync(modelfilePath, modelfile);

// 2. Update main.js
const mainJsPath = path.join(__dirname, 'main.js');
let mainJs = fs.readFileSync(mainJsPath, 'utf8');
mainJs = mainJs.replace(/const examKnowledgeBase = \`[\s\S]*?\`;/, \`const examKnowledgeBase = \\\`\n\${newKnowledgeBase.replace(/\`/g, '\\\\`')}\\\`;\`);
fs.writeFileSync(mainJsPath, mainJs);

console.log("Math files updated successfully!");
