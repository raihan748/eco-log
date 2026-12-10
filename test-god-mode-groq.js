const https = require('https');

const questions = [
{
    id: 1,
    text: `Sebuah wahana nirawak penguji sistem pendingin data center bergerak dari titik asal (0,0) meter pada bidang horizontal. Wahana digerakkan oleh motor jet mini yang memberikan gaya dorong konstan sebesar 800 N ke arah Timur. Namun, sistem sirkulasi udara raksasa di dalam ruangan menghasilkan gaya hambat lateral (ke arah Selatan) yang besarnya berubah terhadap posisi sumbu-x, dirumuskan sebagai F_selatan = 40x (di mana x adalah posisi horizontal wahana dalam meter). Pada saat yang sama, kebocoran cairan pendingin di lantai menciptakan gaya gesek viskos yang melawan arah gerak instan wahana sebesar 200 N konstan. Jika wahana berhasil meluncur hingga mencapai koordinat x = 10 meter, dan akibat gaya hambat tersebut posisi koordinat y-nya bergeser sejauh 5 meter ke Selatan, berapakah usaha total aktual yang dilakukan oleh komponen gaya penggerak bersih (gaya motor dikurangi seluruh hambatan) tepat pada sumbu pergerakan utamanya (sumbu-x)?
A. 4.000 Joule
B. 6.000 Joule
C. 7.500 Joule
D. 8.000 Joule`,
    answer: 'B'
},
{
    id: 2,
    text: `Dalam sebuah misi kolonisasi planet luar, air tawar seberat 100.000 N dialirkan dari puncak tebing setinggi 500 meter masuk ke dalam pipa pesat menuju stasiun turbin di dasar lembah. Planet ini memiliki kerapatan atmosfer ekstrem yang menghasilkan gaya gesek udara di dalam pipa, menyerap 20 persen dari energi potensial gravitasi awal air dan mengubahnya menjadi energi kalor yang memanaskan air itu sendiri. Ketika air keluar dari ujung pipa, air tersebut tidak langsung menghantam turbin, melainkan melewati generator MHD (Magnetohydrodynamic) yang menyerap 50 persen dari energi kinetik sisa air untuk diubah menjadi energi listrik murni. Sisa energi kinetik akhir air barulah digunakan untuk memutar turbin mekanis konvensional dengan efisiensi turbin 80 persen. Berapakah total energi listrik gabungan (dari generator MHD dan turbin mekanis) yang berhasil dipanen dari sistem hidrosfer planet tersebut?
A. 16.000.000 Joule
B. 20.000.000 Joule
C. 32.000.000 Joule
D. 36.000.000 Joule`,
    answer: 'D'
},
{
    id: 3,
    text: `Sebuah lengan exoskeleton bionik dirancang menggunakan tuas jenis ketiga untuk mengangkat serpihan batuan reaktor seberat 2.400 N. Sendi mekanis bertindak sebagai titik tumpu, sistem aktuator silinder elektro-aktif bertindak sebagai gaya kuasa yang terletak 10 cm dari titik tumpu, dan beban batu berada di ujung lengan sepanjang 120 cm. Batang lengan bionik tersebut tidak terbuat dari logam biasa, melainkan anyaman molekul senyawa karbon-titanium yang memiliki batas regangan elastisitas kritis. Jika aktuator memberikan gaya kuasa tepat pada batas ambang maksimalnya sehingga lengan berada dalam kondisi ekuilibrium (setimbang) sesaat sebelum bergerak naik, dan tiba-tiba terjadi kegagalan struktur di mana ikatan kovalen antar atom pada jarak 40 cm dari titik tumpu putus akibat panas ekstrem, berapakah gaya kuasa baru yang harus disuplai secara instan oleh aktuator jika sisa potongan lengan sepanjang 80 cm di ujung luar jatuh bersama beban, sementara sisa lengan 40 cm di dalam ingin dipertahankan tetap setimbang oleh sistem?
A. 28.800 N
B. 9.600 N
C. 2.400 N
D. 0 N (Gaya kuasa menjadi nol karena beban luar sudah jatuh dari sistem tuas)`,
    answer: 'D'
},
{
    id: 4,
    text: `Sebuah kapal selam mendeteksi anomali struktur bawah air di perairan dalam Selat Makassar menggunakan sistem sonar aktif. Kapal selam memancarkan gelombang ultrasonik dengan frekuensi awal 40.000 Hz. Gelombang tersebut merambat lurus ke bawah menembus lapisan termoklin (lapisan air dengan penurunan suhu drastis). Di dalam lapisan termoklin tersebut, kecepatan rambat bunyi meluruh secara konstan dari 1.500 m/s menjadi 1.400 m/s, menyebabkan panjang gelombangnya menyusut. Sinyal tersebut menghantam target yang sedang bergerak menjauh dari kapal selam dengan kecepatan 20 m/s, memantul kembali, dan ditangkap oleh hidrofon kapal selam yang juga sedang bergerak maju mendekati target dengan kecepatan 10 m/s. Jika waktu total perjalanan gelombang dari dipancarkan hingga diterima kembali adalah 4 sekon, manakah analisis mengenai nilai periode gelombang pantul yang diterima oleh kapal selam tersebut yang paling akurat?
A. Periode gelombang pantul tetap konstan sebesar 2,5 x 10^-5 sekon karena frekuensi sumber tidak dipengaruhi oleh pergerakan medium dan target.
B. Periode gelombang bergeser menjadi lebih lama (frekuensi mengecil) karena efek komparatif dari kecepatan relatif target yang menjauh lebih besar daripada kecepatan kapal selam yang mendekat.
C. Periode gelombang bergeser menjadi lebih cepat (frekuensi membesar) karena penyusutan cepat rambat bunyi di lapisan termoklin memaksa partikel medium bergetar dua kali lipat.
D. Sinyal tidak dapat kembali karena perbedaan impedansi akustik di lapisan termoklin membiaskan seluruh gelombang menjauh ke arah horizontal.`,
    answer: 'B'
},
{
    id: 5,
    text: `Sebuah proyek pengeboran mantel bumi terdalam (superdeep borehole) memicu gempa tektonik lokal akibat pelepasan tegangan regangan elastis pada batuan silsium-magnesium (sima) di kedalaman 30 km. Gempa tersebut melepaskan gelombang seismik kompresional (Gelombang P) berfrekuensi 10 Hz yang merambat vertikal ke atas menuju permukaan. Tepat di kedalaman 5 km di bawah permukaan bumi, gelombang P tersebut harus melewati lapisan akuifer artesis raksasa yang berisi air tawar jenuh dengan tekanan hidrostatik luar biasa tinggi. Berdasarkan karakteristik mekanika gelombang dan struktur bumi, bagaimanakah perubahan perilaku gelombang P tersebut saat bertransisi dari medium batuan litosfer padat masuk ke dalam medium hidrosfer cair tertekan tersebut?
A. Gelombang P akan langsung terhenti dan energinya lenyap total karena gelombang kompresional mekanik mutlak tidak dapat merambat melalui medium berwujud cair.
B. Frekuensi gelombang P akan meningkat menjadi 20 Hz untuk mengkompensasi kehilangan energi mekanik akibat viskositas air yang tinggi.
C. Kecepatan rambat gelombang P akan menurun drastis karena modulus elastisitas volume (bulk modulus) air lebih kecil daripada batuan padat, namun gelombang tetap dapat merambat lolos melintasi akuifer dengan panjang gelombang yang memendek dan periode yang konstan.
D. Gelombang P akan memicu transisi fase air tanah seketika berubah menjadi kristal es gletser akibat efek piezoelektrik frekuensi seismik, menyebabkan kecepatan gelombang meningkat melampaui kecepatan cahaya lokal.`,
    answer: 'C'
}
];

function groqChat(prompt) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: 'Kamu adalah asisten ujian IPA cerdas tingkat lanjut.' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.0
        });

        const options = {
            hostname: 'api.groq.com',
            port: 443,
            path: '/openai/v1/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + (process.env.GROQ_API_KEY || 'YOUR_GROQ_API_KEY'),
                'Content-Length': Buffer.byteLength(payload)
            },
            timeout: 60000
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    if (json.choices && json.choices.length > 0) {
                        resolve(json.choices[0].message.content);
                    } else {
                        resolve('Error: ' + JSON.stringify(json));
                    }
                } catch (e) {
                    resolve(data);
                }
            });
        });

        req.on('error', (e) => resolve('Error: ' + e.message));
        req.on('timeout', () => { req.destroy(); resolve('Timeout'); });
        req.write(payload);
        req.end();
    });
}

async function runTest() {
    let correct = 0;
    console.log("=== STARTING GOD MODE TEST (GROQ LLAMA-3.3-70B & TAG FORMAT) ===");
    
    for (const q of questions) {
        console.log(`\nMenjawab Soal ${q.id}...`);
        const startTime = Date.now();
        
        const prompt = `Tugasmu adalah memecahkan soal pilihan ganda berikut secara sistematis dan akurat.
Langkah-langkah responmu:
1. Tulis seluruh penalaran, coret-coretan, dan hitungan fisikamu di dalam tag <rahasia>...</rahasia>.
2. Di baris paling akhir, tentukan pilihan jawaban paling tepat dan tuliskan huruf opsinya saja di dalam tag <jawaban>...</jawaban> (contoh: jika jawaban paling tepat adalah A, tulis <jawaban>A</jawaban>). JANGAN memilih opsi yang tidak ada dalam soal!

Berikut adalah soalnya:
${q.text}`;
        
        let rawReply = await groqChat(prompt);
        const timeTaken = ((Date.now() - startTime) / 1000).toFixed(1);
        
        // Match tag <jawaban>
        let match = rawReply.match(/<jawaban>\s*([A-E])\s*<\/jawaban>/i);
        let aiAnswer = match ? match[1].toUpperCase() : 'UNKNOWN';
        
        // Fallback: search rawReply for the last standalone A-E letter
        if (aiAnswer === 'UNKNOWN') {
            const matches = rawReply.toUpperCase().match(/\b([A-E])\b(?=\.?\s*$|[^A-Z])/g);
            if (matches) aiAnswer = matches[matches.length - 1];
        }
        
        const isCorrect = aiAnswer === q.answer;
        if (isCorrect) correct++;
        
        console.log(`Jawaban AI: ${aiAnswer} | Kunci: ${q.answer} | Status: ${isCorrect ? 'BENAR' : 'SALAH'}`);
        console.log(`Waktu proses: ${timeTaken} detik`);
        console.log("Coretan Rahasia Llama:\n" + rawReply);
        console.log("------------------------------------------");
    }
    
    console.log(`\nSKOR AKHIR: ${correct} / ${questions.length} (${(correct/questions.length)*100}%)`);
}

runTest();
