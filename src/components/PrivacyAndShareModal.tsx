"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  HelpCircle,
  Lock,
  Plane,
  Share2,
  ShieldCheck,
  WifiOff,
  X,
} from "lucide-react";

const APP_PUBLIC_URL = "https://benteng-privasi.vercel.app";

const FAMILY_WA_INVITE_TEXT = `Assalamualaikum / Halo Bapak, Ibu & keluarga 🙏

Ada aplikasi web gratis & aman (100% lokal di HP, tanpa mengunggah data pribadi) bernama *Benteng Privasi* untuk membantu keluarga kita terhindar dari penipuan WA/SMS & QRIS palsu:

✅ Cek pesan, tautan & screenshot WA penipuan (.apk, bank palsu, loker, kurir/pajak palsu)
✅ Cek nama penerima QRIS sebelum bayar
✅ Beri watermark & sensor NIK/tanda tangan KTP sebelum dikirim
✅ Brankas dokumen lokal terenkripsi + latihan kuis 6 kasus anti-penipuan
✅ Ada *Mode Orang Tua* (huruf besar & tombol jelas)

Buka gratis di sini (bisa dipasang di layar utama HP & dipakai offline):
${APP_PUBLIC_URL}`;

interface PrivacyAndShareModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyAndShareModal({
  open,
  onClose,
}: PrivacyAndShareModalProps) {
  const [copiedInvite, setCopiedInvite] = useState(false);

  if (!open) return null;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(FAMILY_WA_INVITE_TEXT);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShareNativeOrWa = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Benteng Privasi — Perisai Anti-Penipuan Keluarga",
          text: FAMILY_WA_INVITE_TEXT,
          url: APP_PUBLIC_URL,
        });
        return;
      } catch {
        // User cancelled or fallback to wa.me
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(FAMILY_WA_INVITE_TEXT)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bukti Privasi dan Panduan Benteng Privasi"
    >
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-teal-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg text-slate-950">
                Bukti Privasi &amp; Panduan Keluarga
              </h2>
              <p className="text-xs text-slate-600">
                Kenapa Benteng Privasi aman dipakai orang tua &amp; keluarga?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela panduan"
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* 4 Plain-Language Privacy Proofs */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-sm text-slate-900">
              4 Bukti Keamanan 100% Lokal (Zero-Upload):
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-bold text-xs text-teal-900 flex items-center gap-1.5">
                  <WifiOff className="w-4 h-4 text-teal-700 shrink-0" />
                  1. Tanpa Server &amp; Cloud
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Foto KTP, screenshot WA, dan dokumen Brankas diproses langsung
                  di memori HP/laptop Anda sendiri.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-bold text-xs text-teal-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                  2. Dikunci Header Browser (CSP)
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Aturan browser (<code className="font-mono">connect-src &apos;self&apos;</code>)
                  secara teknis memblokir pengiriman data ke server pihak ketiga.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-bold text-xs text-teal-900 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-teal-700 shrink-0" />
                  3. Enkripsi AES-GCM 256-bit
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Dokumen di Brankas diacak memakai PBKDF2 + AES-GCM 256-bit dan
                  punya cadangan terenkripsi <code className="font-mono">.bpvault</code>.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-bold text-xs text-teal-900 flex items-center gap-1.5">
                  <Plane className="w-4 h-4 text-teal-700 shrink-0" />
                  4. Uji Sendiri di Mode Pesawat
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Setelah dibuka sekali, nyalakan Mode Pesawat di HP Anda—semua
                  fitur tetap jalan normal tanpa internet!
                </p>
              </div>
            </div>
          </div>

          {/* 5-Feature Quick Family Guide */}
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-teal-700" />
              Ringkasan 5 Menu Utama:
            </h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
              <li>
                <strong>1. Cek Scam &amp; QRIS:</strong> Tempel chat, unggah
                screenshot WA (OCR lokal), atau periksa stiker QRIS sebelum bayar.
              </li>
              <li>
                <strong>2. Watermark KTP:</strong> Beri tulisan diagonal bertanggal
                + sensor kotak hitam/mozaik pada NIK &amp; tanda tangan.
              </li>
              <li>
                <strong>3. Brankas Dokumen:</strong> Simpan KTP/KK/SIM terenkripsi
                di HP sendiri dengan Auto-Lock &amp; Kirim Aman Auto-Watermark.
              </li>
              <li>
                <strong>4. Lapor Resmi:</strong> Siapkan bukti, susun kronologi
                siap salin, dan buka link resmi CekRekening.id / AduanNomor.id.
              </li>
              <li>
                <strong>5. Latihan:</strong> Kuis 6 kasus nyata untuk melatih
                keluarga &amp; orang tua (aktifkan <strong>Mode Orang Tua</strong>{" "}
                di pojok kanan atas untuk huruf besar).
              </li>
            </ul>
          </div>

          {/* Share to Family WA Group Card */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 space-y-3">
            <div>
              <h3 className="font-extrabold text-sm text-emerald-950">
                Bagikan ke Grup WA Keluarga
              </h3>
              <p className="text-xs text-emerald-900 mt-0.5">
                Ajak orang tua dan saudara memakai Benteng Privasi secara gratis
                agar seluruh keluarga makin waspada penipuan digital.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleShareNativeOrWa}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm px-4 py-2.5 shadow-sm"
              >
                <Share2 className="w-4 h-4" />
                Kirim Undangan ke WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-emerald-100/60 text-emerald-950 border border-emerald-300 font-bold text-xs sm:text-sm px-4 py-2.5"
              >
                {copiedInvite ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    Teks Tersalin!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Salin Pesan WA
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-5 py-2.5"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
