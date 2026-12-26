"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCopy,
  ExternalLink,
  FileCheck2,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Square,
} from "lucide-react";
import { formatTanggalIndonesia, formatTanggalISOInput } from "@/lib/dateUtils";
import { ReportPrefillPayload } from "./ScamChecker";
import { useSeniorMode } from "./SeniorModeContext";

interface ChecklistItem {
  id: string;
  title: string;
  desc: string;
}

const MANDATORY_EVIDENCE: ChecklistItem[] = [
  {
    id: "chat",
    title: "Bukti Chat Lengkap (Screenshot)",
    desc: "Tampilkan nomor HP/username pelaku, tanggal, jam, serta isi percakapan dari awal sampai akhir tanpa terpotong.",
  },
  {
    id: "transfer",
    title: "Bukti Transfer / Mutasi Rekening / E-Wallet",
    desc: "Simpan struk/bukti transfer yang memperlihatkan nama bank, nomor rekening tujuan, nominal, dan waktu transaksi.",
  },
  {
    id: "tautan",
    title: "Catat Nomor Telepon, Rekening, atau Tautan Pelaku",
    desc: "Catat nomor WA/HP pelaku, nama akun, atau alamat tautan/file .apk yang dikirimkan (jangan diklik).",
  },
  {
    id: "kronologi",
    title: "Teks Kronologi Singkat & Runtut",
    desc: "Susun urutan kejadian dengan jelas memakai formulir di bawah ini agar mudah ditempel saat melapor.",
  },
];

interface ReportAssistantProps {
  prefill?: ReportPrefillPayload | null;
}

export function ReportAssistant({ prefill }: ReportAssistantProps) {
  const { seniorMode } = useSeniorMode();

  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [tanggal, setTanggal] = useState(formatTanggalISOInput());
  const [jam, setJam] = useState("");
  const [platform, setPlatform] = useState("WhatsApp");
  const [modus, setModus] = useState("Phishing Bank / Minta OTP");
  const [kontakPelaku, setKontakPelaku] = useState("");
  const [rekeningPelaku, setRekeningPelaku] = useState("");
  const [nominalKerugian, setNominalKerugian] = useState("");
  const [ringkasan, setRingkasan] = useState("");
  const [copied, setCopied] = useState(false);
  const [prefillNotice, setPrefillNotice] = useState(false);

  useEffect(() => {
    if (!prefill) return;
    setKontakPelaku(prefill.kontakPelaku ?? "");
    setRekeningPelaku(prefill.rekeningPelaku ?? "");
    if (prefill.modus) setModus(prefill.modus);
    setRingkasan(prefill.ringkasan ?? "");
    setPrefillNotice(true);
  }, [prefill]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = MANDATORY_EVIDENCE.filter(
    (item) => checkedIds[item.id]
  ).length;

  const formattedChronology = useMemo(() => {
    const tglLabel = tanggal
      ? formatTanggalIndonesia(new Date(`${tanggal}T00:00:00`))
      : "-";
    const waktuLabel = jam ? `${tglLabel}, pukul ${jam} WIB` : tglLabel;

    return [
      "LAPORAN KRONOLOGI SINGKAT DUGAAN PENIPUAN DIGITAL",
      "================================================",
      `1. Waktu Kejadian       : ${waktuLabel}`,
      `2. Media / Platform     : ${platform}`,
      `3. Dugaan Modus         : ${modus}`,
      `4. Nomor / Akun Pelaku  : ${kontakPelaku.trim() || "(belum diisi)"}`,
      `5. Rekening / E-Wallet  : ${rekeningPelaku.trim() || "(tidak ada / belum diisi)"}`,
      `6. Perkiraan Kerugian   : ${nominalKerugian.trim() || "Rp 0 (percobaan penipuan / belum transfer)"}`,
      "",
      "7. Uraian Singkat Kejadian:",
      ringkasan.trim() ||
        "Pelaku menghubungi melalui media tersebut dengan modus di atas dan mengarahkan saya untuk melakukan tindakan mencurigakan (mengeklik tautan / memasang file / mentransfer dana).",
      "",
      "8. Lampiran Bukti yang Disiapkan:",
      `- Bukti chat lengkap: ${checkedIds.chat ? "Siap dilampirkan" : "Belum dicentang"}`,
      `- Bukti transfer/mutasi: ${checkedIds.transfer ? "Siap dilampirkan" : "Belum dicentang"}`,
      `- Catatan nomor/tautan pelaku: ${checkedIds.tautan ? "Siap dilampirkan" : "Belum dicentang"}`,
    ].join("\n");
  }, [
    tanggal,
    jam,
    platform,
    modus,
    kontakPelaku,
    rekeningPelaku,
    nominalKerugian,
    ringkasan,
    checkedIds,
  ]);

  const handleCopyChronology = async () => {
    try {
      await navigator.clipboard.writeText(formattedChronology);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleResetForm = () => {
    setTanggal(formatTanggalISOInput());
    setJam("");
    setPlatform("WhatsApp");
    setModus("Phishing Bank / Minta OTP");
    setKontakPelaku("");
    setRekeningPelaku("");
    setNominalKerugian("");
    setRingkasan("");
  };

  return (
    <section className="space-y-5">
      {/* Official Government Links (Top Priority for Urgent Cases) */}
      <div
        className={`rounded-2xl bg-white p-5 shadow-sm ${
          seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
        }`}
      >
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            Tautan Resmi Cek &amp; Lapor Pemerintah Indonesia
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Gunakan kanal resmi di bawah ini untuk memeriksa atau melaporkan
            nomor rekening bank dan nomor telepon penipu secara langsung.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <a
            href="https://cekrekening.id"
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex flex-col justify-between rounded-2xl p-4 transition-all ${
              seniorMode
                ? "border-2 border-slate-950 bg-teal-50 hover:bg-teal-100"
                : "border border-teal-200 bg-teal-50/60 hover:bg-teal-50 hover:border-teal-400"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-teal-800 bg-white px-2.5 py-0.5 rounded-full border border-teal-200">
                  Kanal Resmi Komdigi
                </span>
                <ExternalLink className="w-4 h-4 text-teal-800 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                CekRekening.id
              </h3>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                Cek apakah nomor rekening tujuan pernah dilaporkan sebagai
                penipuan, atau laporkan rekening penipu secara resmi.
              </p>
            </div>
            <div className="mt-3 text-xs font-bold text-teal-800 underline underline-offset-2">
              Buka https://cekrekening.id →
            </div>
          </a>

          <a
            href="https://aduannomor.id"
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex flex-col justify-between rounded-2xl p-4 transition-all ${
              seniorMode
                ? "border-2 border-slate-950 bg-indigo-50 hover:bg-indigo-100"
                : "border border-indigo-200 bg-indigo-50/60 hover:bg-indigo-50 hover:border-indigo-400"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
                  Kanal Resmi Komdigi
                </span>
                <ExternalLink className="w-4 h-4 text-indigo-800 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                AduanNomor.id
              </h3>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                Laporkan nomor telepon, SMS, atau WhatsApp yang melakukan
                penipuan, phishing, atau penyalahgunaan identitas.
              </p>
            </div>
            <div className="mt-3 text-xs font-bold text-indigo-800 underline underline-offset-2">
              Buka https://aduannomor.id →
            </div>
          </a>
        </div>

        <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
            <strong>Jika terlanjur mentransfer uang atau membocorkan OTP:</strong>{" "}
            Segera hubungi call center resmi bank Anda untuk meminta pemblokiran
            akun/rekening darurat, lalu buat Laporan Polisi (LP) di Polres/Polsek
            terdekat.
          </p>
        </div>
      </div>

      {/* Mandatory Evidence Checklist */}
      <div
        className={`rounded-2xl bg-white p-5 shadow-sm ${
          seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-teal-700" />
            <h3 className="text-lg font-bold text-slate-900">
              Checklist Bukti Wajib Sebelum Melapor
            </h3>
          </div>
          <span className="text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full">
            {completedCount} / {MANDATORY_EVIDENCE.length} Siap
          </span>
        </div>

        <div className="space-y-2.5">
          {MANDATORY_EVIDENCE.map((item) => {
            const checked = Boolean(checkedIds[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                className={`w-full text-left rounded-xl p-3.5 flex items-start gap-3 transition-colors ${
                  checked
                    ? "bg-emerald-50 border border-emerald-300"
                    : seniorMode
                    ? "bg-white border-2 border-slate-900 hover:bg-slate-50"
                    : "bg-slate-50 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {checked ? (
                  <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div
                    className={`font-bold text-sm ${
                      checked ? "text-emerald-950 line-through" : "text-slate-900"
                    }`}
                  >
                    {item.title}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chronology Generator Form */}
      <div
        className={`rounded-2xl bg-white p-5 shadow-sm space-y-4 ${
          seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Pembuat Teks Kronologi Siap Salin
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Isi seperlunya—seluruh teks disusun lokal di browser dan tidak
              dikirim ke mana pun.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleResetForm();
              setPrefillNotice(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Form
          </button>
        </div>

        {prefillNotice && (
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs sm:text-sm text-teal-950 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>
              Nomor HP, rekening, dan modus yang terdeteksi dari{" "}
              <strong>Cek Scam</strong> sudah diisikan otomatis ke formulir di
              bawah. Silakan lengkapi atau langsung salin!
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="rep-date"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Tanggal Kejadian
            </label>
            <input
              id="rep-date"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
          <div>
            <label
              htmlFor="rep-time"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Perkiraan Jam (Opsional)
            </label>
            <input
              id="rep-time"
              type="time"
              value={jam}
              onChange={(e) => setJam(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="rep-platform"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Media / Platform
            </label>
            <select
              id="rep-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="Telepon Seluler">Telepon Seluler</option>
              <option value="Telegram">Telegram</option>
              <option value="Instagram / Facebook">Instagram / Facebook</option>
              <option value="Marketplace (Shopee/Tokopedia)">
                Marketplace (Shopee/Tokopedia)
              </option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="rep-modus"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Jenis Modus
            </label>
            <select
              id="rep-modus"
              value={modus}
              onChange={(e) => setModus(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="Phishing Bank / Minta OTP">
                Phishing Bank / Minta OTP
              </option>
              <option value="File .APK (Undangan / Resi / Tilang)">
                File .APK (Undangan / Resi / Tilang)
              </option>
              <option value="Lowongan Kerja Tugas Like / Subscribe">
                Lowongan Kerja Tugas Like / Subscribe
              </option>
              <option value="Saldo Nyasar / Salah Transfer">
                Saldo Nyasar / Salah Transfer
              </option>
              <option value="Mengaku Kerabat / Minta Transfer Mendesak">
                Mengaku Kerabat / Minta Transfer Mendesak
              </option>
              <option value="Penipuan Belanja Online">
                Penipuan Belanja Online
              </option>
              <option value="Hadiah Undian / Bansos Palsu">
                Hadiah Undian / Bansos Palsu
              </option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="rep-kontak"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Nomor HP / Akun Pelaku
            </label>
            <input
              id="rep-kontak"
              type="text"
              value={kontakPelaku}
              onChange={(e) => setKontakPelaku(e.target.value)}
              placeholder="Mis. 0812-xxxx-xxxx atau @akunpalsu"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="rep-rek"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Bank / E-Wallet &amp; No. Rekening Pelaku
            </label>
            <input
              id="rep-rek"
              type="text"
              value={rekeningPelaku}
              onChange={(e) => setRekeningPelaku(e.target.value)}
              placeholder="Mis. Bank XYZ 1234567890 a.n. ..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="rep-nominal"
            className="block text-sm font-semibold text-slate-800 mb-1"
          >
            Perkiraan Nominal Kerugian (Jika Ada)
          </label>
          <input
            id="rep-nominal"
            type="text"
            value={nominalKerugian}
            onChange={(e) => setNominalKerugian(e.target.value)}
            placeholder="Mis. Rp 0 (belum sempat transfer) atau Rp 1.500.000"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <label
            htmlFor="rep-ringkasan"
            className="block text-sm font-semibold text-slate-800 mb-1"
          >
            Ringkasan Kejadian Singkat
          </label>
          <textarea
            id="rep-ringkasan"
            rows={3}
            value={ringkasan}
            onChange={(e) => setRingkasan(e.target.value)}
            placeholder="Ceritakan singkat awal dihubungi pelaku, tautan/file yang dikirim, dan apa yang terjadi..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        {/* Copy-Ready Output */}
        <div className="pt-2 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-teal-700" />
              Pratinjau Teks Kronologi Siap Salin:
            </span>
          </div>

          <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-900 text-slate-100 p-4 text-xs sm:text-sm font-mono leading-relaxed overflow-x-auto">
            {formattedChronology}
          </pre>

          <button
            type="button"
            onClick={handleCopyChronology}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 transition-colors ${
              copied
                ? "bg-emerald-700 text-white"
                : seniorMode
                ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-5 h-5" />
                Teks Kronologi Tersalin! Siap Ditempel ke Formulir Laporan
              </>
            ) : (
              <>
                <ClipboardCopy className="w-5 h-5" />
                Salin Teks Kronologi
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
