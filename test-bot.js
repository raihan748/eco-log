const http = require('http');

const userQuestion = `1. Seorang playmaker basket sedang melakukan penetrasi (drive) ke arah ring. Ia memberikan gaya dorong ke depan sebesar 350 N. Saat bersamaan, seorang pemain bertahan lawan mencoba menahannya dengan gaya 200 N dari arah depan. Sepatu sang playmaker menghasilkan gaya gesek statis maksimum 180 N dengan lantai lapangan, namun karena ia terus bergerak maju, gaya gesek kinetik yang bekerja adalah 100 N melawan arah geraknya. Jika ia berhasil menerobos sejauh 2,5 meter sebelum melompat, berapakah total usaha mekanik resultan yang bekerja pada sistem tubuhnya selama pergerakan mendatar tersebut?

A. 125 Joule
B. 375 Joule
C. 500 Joule
D. 875 Joule`;

const payload = JSON.stringify({
    model: 'ExambroBot',
    prompt: userQuestion,
    stream: false
});

const options = { hostname: '127.0.0.1', port: 11434, path: '/api/generate', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            console.log(JSON.parse(data).response.trim());
        } catch(e) { console.error("Error", e); }
    });
});
req.on('error', console.error);
req.write(payload);
req.end();
