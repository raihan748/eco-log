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
            options: { num_predict: 50, temperature: 0.0 }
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
    console.log(`Menguji ${questions.length} soal dengan TERMINATOR MODE...`);
    let outputLog = "";
    
    for (let i = 0; i < questions.length; i++) {
        let promptText = "Tugasmu HANYA menjawab soal pilihan ganda berikut dengan SATU HURUF abjad opsi yang paling benar (contoh: A, B, C, D, atau E). JANGAN BERIKAN TEKS LAIN APAPUN. JANGAN MENJELASKAN APAPUN. HANYA SATU HURUF!\n\n" + questions[i];
        
        try {
            let reply = await ollamaChat(promptText);
            reply = reply.trim().toUpperCase();
            
            let match = reply.match(/\b([A-E])\b/i);
            if (!match) {
                const matches = reply.match(/\b([A-E])\b(?=\.?\s*$|[^a-z])/gi);
                if (matches) match = [matches[matches.length - 1], matches[matches.length - 1]];
            }
            
            const extracted = (match && match[1]) ? match[1].toUpperCase() : "GAGAL EKSTRAK";
            console.log(`Soal ${i+1} -> Jawaban Llama: ${extracted}`);
            outputLog += `Soal ${i+1}:\nRaw AI Output: ${reply}\nEkstraksi: ${extracted}\n\n`;
        } catch(e) {
            console.error(`Error Soal ${i+1}:`, e.message);
        }
    }
    
    fs.writeFileSync("30-hots-term-results.txt", outputLog);
    console.log("Selesai menguji 30 soal. Cek 30-hots-term-results.txt");
}

runTest();
