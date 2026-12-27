# Benteng Privasi

**Perisai Anti-Penipuan & Brankas Dokumen Lokal (100% Berjalan di Browser · Zero-Upload)**

🌐 **Akses Live (HTTPS & PWA Offline-Ready):** https://benteng-privasi.vercel.app

Aplikasi web mobile-first berbasis **Next.js App Router (TypeScript + Tailwind CSS)** untuk membantu masyarakat dan keluarga Indonesia menghadapi penipuan digital tanpa mengorbankan privasi.

> **Jaminan Zero-Upload:** Seluruh fitur berjalan 100% lokal di browser perangkat Anda (tanpa backend server, tanpa database cloud, tanpa API key berbayar, dikunci oleh Content Security Policy `connect-src 'self' data: blob:`, dan tidak meminta akses kontak/SMS/mikrofon).

---

## Fitur Lengkap (Versi 3.5)

1. **Pemeriksa Tautan, Pesan & Screenshot Chat WA/SMS (100% Lokal)**
   - Deteksi shortlink (`bit.ly`, `tinyurl`, `s.id`, dll.), akhiran domain rawan, alamat IP langsung, file `.apk`, kemiripan domain (typosquatting) bank/lembaga Indonesia, serta pola *social engineering* (undangan `.apk`, tarif bank Rp 150.000/OTP, loker klik-like, kurir/COD/bea cukai palsu, pajak/DJP/Coretax palsu, dan investasi bodong).
   - **Scan Screenshot Chat WA/SMS (OCR Self-Hosted):** membaca teks langsung dari tangkapan layar (termasuk Mode Gelap WA) memakai Tesseract WASM lokal tanpa CDN luar.
   - Ekstraksi otomatis **Nomor HP/WA & Nomor Rekening Bank** + tombol isi otomatis ke formulir Bukti Lapor + **Riwayat Pemeriksaan Lokal** + pembuat **Kartu Peringatan WA (PNG)**.
2. **Pemeriksa QRIS & QR Code Lokal**
   - Baca QR dari screenshot/foto (atau scan kamera opsional) memakai `jsQR`.
   - Validasi checksum **CRC-16 EMVCo QRIS**, menampilkan Nama Merchant, Kota, Penyelenggara, NMID, dan nominal otomatis untuk mencegah modus stiker QRIS tempelan palsu.
3. **Watermark & Sensor/Blur KTP / Ijazah Lokal (HTML5 Canvas)**
   - Watermark diagonal bertanggal otomatis + fitur seret **Sensor Kotak Hitam / Mozaik** untuk menutup NIK, tanda tangan, atau alamat.
   - Unduh JPG (metadata EXIF kamera dibersihkan otomatis).
4. **Brankas Dokumen Local-Only Terenkripsi**
   - Enkripsi **PBKDF2 (SHA-256, 210.000 iterasi) + AES-GCM 256-bit** memakai Web Crypto API, disimpan ke IndexedDB lokal.
   - Dilengkapi **Recovery Code offline**, **Auto-Lock otomatis**, pengukur kekuatan password, **Ekspor/Impor Cadangan Terenkripsi (`.bpvault`)**, pengingat masa berlaku dokumen di beranda, serta tombol **Kirim Aman (Auto-Watermark)**.
5. **Asisten Ringkas Bukti Lapor & Tautan Resmi**
   - Checklist bukti wajib, pembuat teks kronologi siap salin 1 klik, serta tautan langsung ke **https://cekrekening.id** dan **https://aduannomor.id**.
6. **Latihan Kuis Anti-Penipuan Keluarga (6 Kasus Nyata)**
   - Simulasi interaktif ramah orang tua lengkap dengan skor, Aturan Emas, dan **Kartu Skor & Tips Keluarga WA (PNG)**.
7. **Mode Orang Tua (Aksesibilitas), Bukti Privasi & PWA Offline**
   - Toggle di header untuk memperbesar huruf, menaikkan kontras, dan menyederhanakan navigasi lansia.
   - Modal **Privasi & Bagikan WA** untuk mengundang keluarga memakai aplikasi + bisa dipasang ke layar utama HP dan berjalan tanpa internet (Mode Pesawat).

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka **http://localhost:3000** di browser Anda.

---

## Deploy ke Vercel

```bash
npx vercel --prod
```
