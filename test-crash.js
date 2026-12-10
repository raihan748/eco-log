try {
    const { execSync } = require('child_process');
    console.log('Running Exam Browser Mod.exe...');
    const output = execSync('".\\dist\\win-unpacked\\Exam Browser Mod.exe"', { encoding: 'utf-8', stdio: 'pipe' });
    console.log('OUTPUT:', output);
} catch (e) {
    console.error('ERROR:', e.message);
    if (e.stdout) console.log('STDOUT:', e.stdout);
    if (e.stderr) console.error('STDERR:', e.stderr);
}
