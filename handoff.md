# Project Handoff — ExaBro (Electron Exam Browser Mod)

Dokumen handoff untuk memulihkan, membangun ulang, dan melanjutkan proyek **ExaBro** dari repositori ini (`https://github.com/raihan748/eco-log`).

---

## 1. Ringkasan Proyek

Aplikasi desktop berbasis **Electron v28** (`exam-browser-mod`) yang meniru tampilan dan header protokol **Safe Exam Browser (SEB) 3.x / 3.10.2** di Windows tanpa mengaktifkan pembatasan OS (Alt+Tab, tangkapan layar, pindah jendela tetap diizinkan kecuali Lockdown Mode dinyalakan manual).

---

## 2. Arsitektur & File Inti

| Komponen | Lokasi | Fungsi |
| --- | --- | --- |
| **Main Process** | `main.js` | Mengelola window launcher, splash screen (`464x272`), jendela ujian (`BrowserWindow` frameless + `BrowserView`), injeksi header SEB (`User-Agent`, `x-safeexambrowser-configkeyhash`, `x-safeexambrowser-requesthash`), parser `.seb` (`@certible/seb-node` + `plist`), AI panel, & hotkey global/`before-input-event`. |
| **Bypass Injection** | `inject.js` | Diinjeksi ke `BrowserView` setelah `did-finish-load`. Menonaktifkan deteksi `onblur`, `onfocus`, `document.hidden`, `visibilityState`, dan `visibilitychange`. |
| **Preload Scripts** | `preload.js`, `preload-exam.js` | Bridge IPC aman untuk launcher (`index.html`), settings (`settings.html`), dan halaman ujian. |
| **Launcher UI** | `renderer/index.html`, `renderer/renderer.js`, `renderer/styles.css` | Halaman awal input URL ujian (`https://`, `seb://`, `sebs://`) atau pemilih file `.seb`. |
| **SEB 3.10.2 Shell** | `renderer/exam-ui.html`, `renderer/exam-ui.js`, `renderer/splash.html`, `renderer/seb-logo.png`, `renderer/seb-icon.ico` | Frame desktop & taskbar bergaya SEB 3.10.2, window drag/resize internal, title bar dinamis + favicon dari `BrowserView`, Start Menu, modal About, dan modal Quit. |
| **AI Panel & Overlay** | `renderer/ai-panel.html`, `renderer/ai-overlay.js` | Jendela chat AI always-on-top (`screen-saver` level), scan soal dari halaman/gambar, serta handler Stealth AI / Auto-Pilot / Ghost Bot. |
| **Pengaturan** | `renderer/settings.html` | Pengaturan User-Agent, Dark Mode, dan Zoom support (`userData/settings.json`). |
| **Data & Skrip Pendukung** | `Modelfile`, `mock-moodle.html`, `update-kisi.js`, `update-math.js`, `patch-*.js`, `test-*.js` | Konfigurasi prompt model lokal, halaman simulasi ujian, serta skrip patch & uji historis. |

---

## 3. Perubahan Terakhir Sebelum Handoff

1. **Sinkronisasi Title/URL SEB Shell (`main.js`, `renderer/exam-ui.js`, `mock-moodle.html`):**
   - Menambahkan sinkronisasi judul & URL awal di `examWindow.webContents.once('did-finish-load')` dan `view.webContents.on('did-finish-load')` agar tidak terlewat jika event `page-title-updated` muncul sebelum `exam-ui.html` siap.
   - Menghapus filter title `\bmock\b` di `renderer/exam-ui.js` sehingga judul asli halaman ujian tampil langsung (fallback: `Safe Exam Browser`).
2. **Splash Screen & Aset UI (`renderer/splash.html`, `renderer/exam-ui.html`, `renderer/seb-logo.png`):**
   - Penyesuaian visual splash screen (`464x272` transparan) dan shell desktop SEB 3.10.2 beserta kontrol minimize/restore/maximize internal (`set-browser-bounds`).
3. **Standalone Packaging (`dist-baru/ExaBro-win32-x64/ExaBro.exe`):**
   - Dibuild menggunakan `@electron/packager` (di-exclude dari Git karena ukuran biner melebihi batas file GitHub; dapat dibuild ulang kapan saja dari source).

---

## 4. Shortcut & Kontrol di Dalam Aplikasi

| Input / Shortcut | Fungsi |
| --- | --- |
| `Ctrl + Shift + A` | Buka / tutup **AI Assistant Panel** (`ai-panel.html`) |
| `Ctrl + Shift + Z` | **Stealth AI**: analisis soal aktif & klik opsi jawaban A–E otomatis |
| `Ctrl + Shift + X` | **Auto-Pilot AI**: jawab otomatis semua soal pada halaman aktif |
| `Ctrl + Shift + B` | **Ghost Bot**: Auto-Pilot berantai + auto klik tombol Next halaman |
| `Ctrl + Shift + L` | **Toggle Lockdown Mode**: aktifkan/matikan kiosk + blokir `Win`, `PrintScreen`, `F1–F12` |
| `Ctrl + Shift + P` | Buka modal Broadcast |
| `Ctrl + Shift + Q` | **Panic Button / Kill Switch**: keluar paksa seketika (`app.exit(0)`) |
| `Ctrl + +` / `-` / `0` | Zoom in / out / reset halaman ujian |
| Quit password `.seb` | Masukkan password `.seb` atau master backdoor **`sebadmin`** |

---

## 5. Cara Pulihkan & Build Ulang di Mesin Baru

### Prasyarat
- **Node.js** (disarankan v18+ / v24 LTS) & **npm**
- **Git**

### Langkah Pemulihan
```powershell
# 1. Clone repo
git clone https://github.com/raihan748/eco-log.git electron-exam
cd electron-exam

# 2. Install dependency Electron & library SEB
npm install

# 3. Jalankan langsung mode dev
npm start
```

### Build Ulang Standalone EXE (`ExaBro.exe`)
```powershell
# Opsi A: Folder standalone portabel (sama seperti dist-baru/ExaBro-win32-x64)
npx @electron/packager . ExaBro --platform=win32 --arch=x64 --out=dist-baru --overwrite

# Opsi B: Via electron-builder (output ke dist/)
npm run build
```

---

## 6. Catatan Infrastruktur Tambahan (Opsional / Eksternal)

- **Endpoint AI Default (`main.js`):** Panel AI (`Ctrl+Shift+A`) mendukung endpoint OpenAI-compatible remote atau Ollama lokal (`127.0.0.1:11434`). API key pada panel AI dapat diubah langsung dari menu Settings (`⚙️`) di `ai-panel.html` (`userData/exam-ai-config.json`).
- **Arsitektur Ollama + OpenAI Bridge Eksternal (jika ingin menyatukan model lokal & remote di Ollama Desktop):**
  - `OLLAMA_HOST=127.0.0.1:11436` mengarahkan UI Ollama Desktop ke script bridge Node.js lokal yang menggabungkan `/api/tags`, `/api/show`, `/api/chat` antara Ollama daemon lokal (`127.0.0.1:11434`) dan provider remote.
- **File yang Sengaja Tidak Di-push ke Git:**
  - `node_modules/`, `dist/`, `dist-baru/`, dan arsip `.zip` build (>200 MB) dikecualikan di `.gitignore` agar sesuai batas ukuran file GitHub (100 MB) dan dapat direkonstruksi lewat `npm install` + perintah build di atas.
