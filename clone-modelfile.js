const fs = require('fs');
const { execSync } = require('child_process');

// Read main.js
const code = fs.readFileSync('main.js', 'utf8');

// Extract examKnowledgeBase
const kbMatch = code.match(/const examKnowledgeBase = `([\s\S]*?)`;/);
let knowledgeBase = kbMatch ? kbMatch[1] : '';

// Create Modelfile content
let modelfileContent = `FROM llama3.2
PARAMETER temperature 0.0
PARAMETER num_predict 200
SYSTEM """Kamu adalah AI asisten ujian yang brilian. Jawab HANYA dengan format "Jawaban: [A/B/C/D]" TANPA ALASAN APAPUN. JANGAN BERI TEKS LAIN!

${knowledgeBase}
"""
`;

fs.writeFileSync('Modelfile', modelfileContent);
console.log("Modelfile created. Building ExambroBot via Ollama...");

try {
    const output = execSync('ollama create ExambroBot -f Modelfile');
    console.log(output.toString());
    console.log("Success! You can now run: ollama run ExambroBot");
} catch(e) {
    console.error("Error creating model:", e.message);
}
