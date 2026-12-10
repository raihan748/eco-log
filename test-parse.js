const fs = require('fs');
const zlib = require('zlib');
const plist = require('plist');
const { generateConfigKey } = require('@certible/seb-node');

function parseSebFile(filePath) {
    const data = fs.readFileSync(filePath);
    const prefix = data.slice(0, 4).toString('ascii');
    let xmlData = null;
    
    if (prefix === 'plnd') {
        try { xmlData = zlib.gunzipSync(data.slice(4)).toString('utf-8'); } catch(e) { xmlData = data.slice(4).toString('utf-8'); }
    } else if (prefix === 'pswd' || prefix === 'pkhs' || prefix === 'pwcc') {
        return null;
    } else {
        try { xmlData = zlib.gunzipSync(data).toString('utf-8'); } catch(e) { xmlData = data.toString('utf-8'); }
    }
    
    if (xmlData) {
        const config = plist.parse(xmlData);
        const startURL = config.startURL || config.StartURL;
        console.log('URL:', startURL);
        const configKey = generateConfigKey(config);
        console.log('KEY:', configKey);
        return { url: startURL, configKey: configKey };
    }
    return null;
}

try {
    parseSebFile('C:\\Users\\USER\\Downloads\\New folder\\config.seb');
} catch(e) {
    console.error('CRASH:', e);
}
