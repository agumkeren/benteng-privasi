# Benteng Privasi

**Perisai Anti-Penipuan & Brankas Dokumen Lokal (100% Berjalan di Browser · Zero-Upload)**

Aplikasi web mobile-first & PWA Offline-Ready yang dibuat dengan **Next.js App Router (TypeScript + Tailwind CSS)** untuk membantu masyarakat dan keluarga Indonesia menghadapi penipuan digital tanpa mengorbankan privasi.

> **Jaminan Zero-Upload:** Seluruh fitur berjalan 100% lokal di browser perangkat Anda (tanpa backend server, tanpa database cloud, tanpa API key berbayar, dan tidak meminta akses kontak/SMS/mikrofon).

---

## Fitur Utama

1. **Pemeriksa Tautan & Pola Pesan Scam (Lokal / Rule-Based)**
   - Deteksi shortlink (`bit.ly`, `tinyurl`, `s.id`, dll.), akhiran domain rawan, alamat IP langsung, file `.apk`, kemiripan domain (typosquatting) bank/lembaga Indonesia, dan pola *social engineering* khas Indonesia.
   - Ekstraksi otomatis **Nomor HP/WA & Nomor Rekening Bank** dalam pesan + tombol isi otomatis ke formulir Bukti Lapor.
   - Pembuat **Kartu Peringatan WA (PNG)** yang aman dibagikan ke grup keluarga (tanpa data pribadi pengirim).
2. **Pemeriksa QRIS & QR Code Lokal**
   - Baca QR dari screenshot/foto (atau scan kamera opsional) memakai `jsQR` secara lokal.
   - Validasi checksum **CRC-16 EMVCo QRIS**, menampilkan Nama Merchant, Kota, Penyelenggara, NMID, dan nominal otomatis untuk mencegah modus stiker QRIS palsu.
3. **Watermark & Sensor/Blur KTP / Ijazah Lokal (HTML5 Canvas)**
   - Watermark diagonal bertanggal otomatis + fitur seret **Sensor Kotak Hitam / Mozaik** untuk menutup NIK, tanda tangan, atau alamat.
   - Unduh JPG (metadata EXIF kamera dibersihkan otomatis).
4. **Brankas Dokumen Local-Only Terenkripsi**
   - Enkripsi **PBKDF2 (SHA-256, 210.000 iterasi) + AES-GCM 256-bit** memakai Web Crypto API bawaan browser, disimpan ke IndexedDB lokal.
   - Dilengkapi **Recovery Code offline**, **Auto-Lock otomatis**, indikator kekuatan password, **Ekspor/Impor Cadangan Terenkripsi (`.bpvault`)**, serta tombol **Kirim Aman (Auto-Watermark)** langsung ke alat Watermark.
5. **Asisten Ringkas Bukti Lapor & Tautan Resmi**
   - Checklist bukti wajib, pembuat teks kronologi siap salin 1 klik, serta tautan langsung ke **https://cekrekening.id** dan **https://aduannomor.id**.
6. **Mode Orang Tua (Aksesibilitas) & PWA Offline**
   - Toggle di header untuk memperbesar huruf, menaikkan kontras, dan menyederhanakan navigasi lansia.
   - Bisa dipasang ke layar utama HP dan tetap berjalan tanpa koneksi internet.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka **http://localhost:3000** di browser Anda.

---

## Deploy Gratis ke Internet via Vercel

### Cara 1: Langsung dari Terminal (Paling Cepat)
```bash
npx vercel login
npx vercel --prod
```

### Cara 2: Lewat GitHub + Vercel Dashboard
1. Unggah proyek ini ke repositori GitHub Anda.
2. Buka [vercel.com](https://vercel.com), masuk dengan akun GitHub, klik **Add New → Project**, pilih repositori `benteng-privasi`, lalu klik **Deploy**.
3. Dalam ~1 menit, aplikasi langsung aktif dengan alamat **HTTPS** gratis sehingga bisa dipasang sebagai aplikasi PWA di HP keluarga.
