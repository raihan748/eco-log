const fs = require("fs");
const http = require("http");

const rawText = fs.readFileSync("30-hots.txt", "utf-8");
const questions = rawText.split(/\n(?=\d+\.\s)/).map(s => s.trim()).filter(Boolean);

async function ollamaChat(prompt) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({
            model: "ExambroBot",
            prompt: prompt,
            stream: false,
            options: { num_predict: 400 } // Keep it short so it's fast
        });

        const req = http.request({
            hostname: "127.0.0.1",
            port: 11434,
            path: "/api/generate",
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload)
            }
        }, (res) => {
            let data = "";
            res.on("data", chunk => data += chunk);
            res.on("end", () => {
                try {
                    resolve(JSON.parse(data).response);
                } catch (e) {
                    reject(e);
                }
            });
        });
        req.on("error", reject);
        req.write(payload);
        req.end();
    });
}

async function runTest() {
    console.log(`Menguji ${questions.length} soal dengan CoT...`);
    let outputLog = "";
    
    // We will just test the first 5 to show proof of concept since 30 takes a long time locally
    for (let i = 0; i < Math.min(5, questions.length); i++) {
        console.log(`Mengetes Soal ${i+1}...`);
        let promptText = "Bedah soal berikut langkah demi langkah. Di akhir penjelasanmu, wajib tutup dengan baris bertuliskan: 'Jawaban Akhir: [HURUF]'. Hanya sebutkan abjad pilihan ganda (A/B/C/D/E).\n\n" + questions[i];
        
        try {
            let reply = await ollamaChat(promptText);
            
            // Extract using our exact fallback regex from main.js
            let match = reply.match(/Jawaban Akhir:\s*([A-E])/i);
            if (!match) {
                const matches = reply.match(/\b([A-E])\b(?=\.?\s*$|[^a-z])/gi);
                if (matches) match = [matches[matches.length - 1], matches[matches.length - 1]];
            }
            
            const extracted = (match && match[1]) ? match[1].toUpperCase() : "GAGAL EKSTRAK";
            console.log(`Soal ${i+1} -> Ekstraksi: ${extracted}`);
            outputLog += `Soal ${i+1}:\nCoT Output:\n${reply.trim()}\n--- Ekstraksi: ${extracted} ---\n\n`;
        } catch(e) {
            console.error(`Error Soal ${i+1}:`, e.message);
        }
    }
    
    fs.writeFileSync("30-hots-results.txt", outputLog);
    console.log("Selesai menguji 5 soal pertama sebagai sampel. Cek 30-hots-results.txt");
}

runTest();
