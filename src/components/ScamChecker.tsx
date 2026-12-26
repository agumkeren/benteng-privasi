"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  History,
  ImagePlus,
  Info,
  Loader2,
  MessageSquareWarning,
  Phone,
  QrCode,
  ScanText,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  analyzeScamText,
  DEMO_CASES,
  ScamAnalysisResult,
} from "@/lib/scamAnalyzer";
import {
  ExtractedEntities,
  extractScamEntities,
} from "@/lib/entityExtractor";
import {
  addScamHistoryEntry,
  clearScamHistory,
  isScamHistoryEnabled,
  loadScamHistory,
  removeScamHistoryEntry,
  ScamHistoryEntry,
  setScamHistoryEnabled,
} from "@/lib/scamHistory";
import {
  createDemoWaScreenshotBlob,
  OcrProgressUpdate,
  runLocalScreenshotOcr,
} from "@/lib/screenshotOcr";
import { generateWaWarningCardPng } from "@/lib/warningCard";
import { formatTanggalFile } from "@/lib/dateUtils";
import { QrInspector } from "./QrInspector";
import { useSeniorMode } from "./SeniorModeContext";

export interface ReportPrefillPayload {
  kontakPelaku?: string;
  rekeningPelaku?: string;
  modus?: string;
  ringkasan?: string;
  timestamp: number;
}

interface ScamCheckerProps {
  onGoToReport?: (prefill?: ReportPrefillPayload) => void;
}

function guessReportModus(result: ScamAnalysisResult): string {
  const ids = result.indicators.map((i) => i.id);
  if (ids.some((id) => id.includes("apk") || id.includes("tilang"))) {
    return "File .APK (Undangan / Resi / Tilang)";
  }
  if (ids.some((id) => id.includes("loker-like"))) {
    return "Lowongan Kerja Tugas Like / Subscribe";
  }
  if (ids.some((id) => id.includes("saldo-nyasar"))) {
    return "Saldo Nyasar / Salah Transfer";
  }
  if (ids.some((id) => id.includes("transfer-mendesak"))) {
    return "Mengaku Kerabat / Minta Transfer Mendesak";
  }
  if (ids.some((id) => id.includes("hadiah-undian"))) {
    return "Hadiah Undian / Bansos Palsu";
  }
  return "Phishing Bank / Minta OTP";
}

export function ScamChecker({ onGoToReport }: ScamCheckerProps) {
  const { seniorMode } = useSeniorMode();
  const [subMode, setSubMode] = useState<"text" | "qr">("text");

  const [inputText, setInputText] = useState("");
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [entities, setEntities] = useState<ExtractedEntities>({
    phones: [],
    bankAccounts: [],
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [cardPngUrl, setCardPngUrl] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  // Local check history (browser-only, opt-out supported)
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [historyItems, setHistoryItems] = useState<ScamHistoryEntry[]>([]);

  // Local Screenshot OCR state (100% self-hosted Tesseract WASM)
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgressUpdate | null>(null);
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrMetaNote, setOcrMetaNote] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const ocrInputRef = useRef<HTMLInputElement | null>(null);
  const ocrUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setHistoryEnabled(isScamHistoryEnabled());
    setHistoryItems(loadScamHistory());
    return () => {
      if (ocrUrlRef.current) {
        URL.revokeObjectURL(ocrUrlRef.current);
      }
    };
  }, []);

  const runAnalysis = (textToCheck: string, recordToHistory = true) => {
    const trimmed = textToCheck.trim();
    if (!trimmed) {
      setResult(null);
      setEntities({ phones: [], bankAccounts: [] });
      setCardPngUrl(null);
      return;
    }
    const analysis = analyzeScamText(trimmed);
    const extracted = extractScamEntities(trimmed);
    setResult(analysis);
    setEntities(extracted);
    setCardPngUrl(null);
    setCardError(null);
    setShareNote(null);

    if (recordToHistory && historyEnabled) {
      setHistoryItems(addScamHistoryEntry(trimmed, analysis));
    }
  };

  const handleToggleHistory = () => {
    const next = !historyEnabled;
    setHistoryEnabled(next);
    setScamHistoryEnabled(next);
    if (!next) {
      clearScamHistory();
      setHistoryItems([]);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistoryItems(removeScamHistoryEntry(id));
  };

  const handleClearAllHistory = () => {
    clearScamHistory();
    setHistoryItems([]);
  };

  const handleLoadDemo = (sampleText: string) => {
    setInputText(sampleText);
    runAnalysis(sampleText);
  };

  const handleClear = () => {
    setInputText("");
    setResult(null);
    setEntities({ phones: [], bankAccounts: [] });
    setCardPngUrl(null);
    setCardError(null);
    setShareNote(null);
    setOcrMetaNote(null);
    setOcrError(null);
    if (ocrUrlRef.current) {
      URL.revokeObjectURL(ocrUrlRef.current);
      ocrUrlRef.current = null;
    }
    setOcrPreviewUrl(null);
  };

  const processScreenshotBlob = async (blob: Blob) => {
    if (ocrUrlRef.current) {
      URL.revokeObjectURL(ocrUrlRef.current);
    }
    const preview = URL.createObjectURL(blob);
    ocrUrlRef.current = preview;
    setOcrPreviewUrl(preview);
    setOcrBusy(true);
    setOcrError(null);
    setOcrMetaNote(null);
    setOcrProgress({ label: "Menyiapkan pembacaan lokal...", percent: 5 });

    try {
      const ocrRes = await runLocalScreenshotOcr(blob, (update) => {
        setOcrProgress(update);
      });

      if (!ocrRes.text) {
        setOcrError(
          "Tidak ditemukan teks yang bisa dibaca pada gambar ini. Pastikan screenshot chat cukup jelas dan tidak buram."
        );
        return;
      }

      setInputText(ocrRes.text);
      runAnalysis(ocrRes.text, true);
      setOcrMetaNote(
        ocrRes.wasDarkMode
          ? "Teks berhasil dibaca 100% lokal (Mode Gelap WA otomatis diterangkan untuk akurasi lebih baik)."
          : "Teks berhasil dibaca dari screenshot 100% lokal di browser tanpa mengunggah gambar."
      );
    } catch (err) {
      setOcrError(
        err instanceof Error
          ? err.message
          : "Gagal membaca teks dari screenshot secara lokal."
      );
    } finally {
      setOcrBusy(false);
      setOcrProgress(null);
    }
  };

  const handleUploadScreenshot = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (ocrInputRef.current) ocrInputRef.current.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setOcrError("Mohon pilih file gambar screenshot (JPG, PNG, atau WebP).");
      return;
    }
    await processScreenshotBlob(file);
  };

  const handleDemoScreenshotOcr = async () => {
    try {
      const demoBlob = await createDemoWaScreenshotBlob();
      await processScreenshotBlob(demoBlob);
    } catch {
      setOcrError("Gagal membuat contoh screenshot WA.");
    }
  };

  const handleCopyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleForwardToReport = () => {
    if (!onGoToReport) return;
    if (!result) {
      onGoToReport();
      return;
    }
    const phoneStr = entities.phones.map((p) => p.display).join(", ");
    const bankStr = entities.bankAccounts.map((b) => b.display).join(", ");
    onGoToReport({
      kontakPelaku: phoneStr || undefined,
      rekeningPelaku: bankStr || undefined,
      modus: guessReportModus(result),
      ringkasan:
        result.indicators.length > 0
          ? `Terdeteksi pesan/tautan mencurigakan (${result.headline}). Indikator utama: ${result.cardPoints
              .slice(0, 2)
              .join(" ")}`
          : undefined,
      timestamp: Date.now(),
    });
  };

  const handleReceiveFromQr = (decodedText: string) => {
    setSubMode("text");
    setInputText(decodedText);
    runAnalysis(decodedText);
  };

  const handleGenerateCard = () => {
    if (!result) return;
    try {
      const pngUrl = generateWaWarningCardPng(result);
      setCardPngUrl(pngUrl);
      setCardError(null);
      setShareNote(null);
    } catch (err) {
      setCardError(
        err instanceof Error
          ? err.message
          : "Gagal membuat gambar Kartu Peringatan WA."
      );
    }
  };

  const handleDownloadCard = () => {
    if (!cardPngUrl) return;
    const link = document.createElement("a");
    link.href = cardPngUrl;
    link.download = `kartu-peringatan-wa-${formatTanggalFile()}.png`;
    link.click();
  };

  const handleShareCard = async () => {
    if (!cardPngUrl) return;
    try {
      const res = await fetch(cardPngUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `kartu-peringatan-wa-${formatTanggalFile()}.png`,
        { type: "image/png" }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Peringatan Keamanan Digital — Benteng Privasi",
          text: "Waspada pesan/tautan mencurigakan. Cek ringkasannya pada gambar berikut.",
          files: [file],
        });
        setShareNote("Kartu berhasil dibagikan.");
      } else {
        handleDownloadCard();
        setShareNote(
          "Perangkat ini belum mendukung kirim langsung—gambar sudah diunduh agar bisa dikirim lewat WhatsApp."
        );
      }
    } catch {
      // User cancelled share
    }
  };

  const hasEntities =
    entities.phones.length > 0 || entities.bankAccounts.length > 0;

  const riskStyles =
    result?.level === "tinggi"
      ? {
          wrap: "bg-rose-50 border-rose-300",
          badge: "bg-rose-700 text-white",
          bar: "bg-rose-600",
          title: "text-rose-900",
          icon: <ShieldAlert className="w-7 h-7 text-rose-700 shrink-0" />,
          label: "RISIKO TINGGI",
        }
      : result?.level === "waspada"
      ? {
          wrap: "bg-amber-50 border-amber-300",
          badge: "bg-amber-700 text-white",
          bar: "bg-amber-500",
          title: "text-amber-950",
          icon: <AlertTriangle className="w-7 h-7 text-amber-700 shrink-0" />,
          label: "WASPADA",
        }
      : {
          wrap: "bg-emerald-50 border-emerald-300",
          badge: "bg-emerald-700 text-white",
          bar: "bg-emerald-600",
          title: "text-emerald-950",
          icon: <ShieldCheck className="w-7 h-7 text-emerald-700 shrink-0" />,
          label: "RISIKO RENDAH",
        };

  return (
    <section className="space-y-5">
      {/* Sub-mode switcher: Pesan/Tautan vs QRIS/QR Code */}
      <div
        className={`grid grid-cols-2 gap-2 p-1.5 rounded-2xl ${
          seniorMode
            ? "bg-slate-100 border-2 border-slate-900"
            : "bg-slate-200/70 border border-slate-200"
        }`}
      >
        <button
          type="button"
          onClick={() => setSubMode("text")}
          className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-bold transition-all ${
            subMode === "text"
              ? seniorMode
                ? "bg-slate-950 text-white shadow"
                : "bg-white text-teal-900 shadow-sm"
              : "text-slate-700 hover:text-slate-950"
          }`}
        >
          <MessageSquareWarning className="w-4 h-4 shrink-0" />
          <span>Cek Pesan &amp; Tautan</span>
        </button>

        <button
          type="button"
          onClick={() => setSubMode("qr")}
          className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-bold transition-all ${
            subMode === "qr"
              ? seniorMode
                ? "bg-slate-950 text-white shadow"
                : "bg-white text-teal-900 shadow-sm"
              : "text-slate-700 hover:text-slate-950"
          }`}
        >
          <QrCode className="w-4 h-4 shrink-0" />
          <span>Cek QRIS &amp; QR Code</span>
        </button>
      </div>

      {/* SUB-MODE B: QRIS & QR INSPECTOR */}
      {subMode === "qr" && (
        <QrInspector onSendDecodedToScamChecker={handleReceiveFromQr} />
      )}

      {/* SUB-MODE A: TEXT & URL SCAM CHECKER */}
      {subMode === "text" && (
        <>
          {/* Intro Card */}
          <div
            className={`rounded-2xl bg-white p-5 shadow-sm ${
              seniorMode
                ? "border-2 border-slate-900"
                : "border border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Pemeriksa Tautan &amp; Pola Pesan Scam
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Tempel pesan WhatsApp/SMS atau tautan (URL) mencurigakan.
                  Mendeteksi tautan berisiko, peniruan bank, pola penipuan,
                  sekaligus mengekstrak nomor HP &amp; rekening secara 100%
                  lokal.
                </p>
              </div>
            </div>

            {/* 3 Contoh Kasus Demo */}
            <div className="mb-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                Coba Contoh Kasus Demo:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DEMO_CASES.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleLoadDemo(demo.sampleText)}
                    className={`text-left rounded-xl px-3.5 py-2.5 transition-all ${
                      seniorMode
                        ? "border-2 border-slate-900 bg-slate-100 hover:bg-teal-50 text-slate-950"
                        : "border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-slate-800"
                    }`}
                  >
                    <div className="font-semibold text-sm">{demo.label}</div>
                    {!seniorMode && (
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {demo.shortDesc}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Screenshot OCR Upload Box (100% Local Self-Hosted Tesseract) */}
            <div
              className={`mb-4 rounded-xl p-3.5 space-y-2.5 ${
                seniorMode
                  ? "bg-teal-50 border-2 border-slate-900"
                  : "bg-teal-50/60 border border-teal-200"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                    <ScanText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      Malas Copy-Paste? Scan Screenshot Chat WA / SMS
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Unggah tangkapan layar chat (termasuk Mode Gelap) — dibaca
                      otomatis <strong>100% lokal di browser</strong> tanpa
                      mengunggah gambar.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    ref={ocrInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadScreenshot}
                    disabled={ocrBusy}
                    className="hidden"
                    id="scam-screenshot-ocr-input"
                  />
                  <label
                    htmlFor="scam-screenshot-ocr-input"
                    className={`cursor-pointer inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      ocrBusy
                        ? "opacity-50 pointer-events-none bg-teal-700 text-white"
                        : seniorMode
                        ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                        : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
                    }`}
                  >
                    <ImagePlus className="w-4 h-4" />
                    Unggah Screenshot WA
                  </label>
                  <button
                    type="button"
                    disabled={ocrBusy}
                    onClick={handleDemoScreenshotOcr}
                    className="inline-flex items-center gap-1 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                    Contoh Screenshot
                  </button>
                </div>
              </div>

              {ocrBusy && ocrProgress && (
                <div className="rounded-xl bg-white border border-teal-200 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                      {ocrProgress.label}
                    </span>
                    <span>{ocrProgress.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-teal-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700 transition-all duration-200"
                      style={{ width: `${Math.max(8, ocrProgress.percent)}%` }}
                    />
                  </div>
                </div>
              )}

              {ocrError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs font-medium text-rose-800">
                  {ocrError}
                </div>
              )}

              {ocrPreviewUrl && !ocrBusy && (
                <div className="flex items-center gap-3 rounded-xl bg-white border border-teal-200 p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ocrPreviewUrl}
                    alt="Pratinjau screenshot chat yang dipindai"
                    className="w-16 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                  />
                  <div className="text-xs text-slate-700 leading-snug">
                    {ocrMetaNote ? (
                      <span className="text-emerald-800 font-semibold">
                        ✓ {ocrMetaNote}
                      </span>
                    ) : (
                      <span>Pratinjau gambar screenshot yang dipilih.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Text Input */}
            <label
              htmlFor="scam-input"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Tempel Teks Pesan WA / SMS atau Alamat Tautan (URL):
            </label>
            <textarea
              id="scam-input"
              rows={seniorMode ? 5 : 4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Contoh: Tempel isi chat WA undangan .apk, tawaran kerja like/subscribe, atau tautan yang mengaku dari bank..."
              className={`w-full rounded-xl p-3.5 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                seniorMode
                  ? "border-2 border-slate-900 bg-white text-base"
                  : "border border-slate-300 bg-slate-50/60 text-sm"
              }`}
            />

            <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => runAnalysis(inputText)}
                disabled={!inputText.trim()}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3 transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  seniorMode
                    ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                    : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
                }`}
              >
                <Search className="w-5 h-5" />
                Periksa Risiko Sekarang
              </button>
              {inputText && (
                <button
                  type="button"
                  onClick={handleClear}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold px-4 py-3 transition-colors ${
                    seniorMode
                      ? "border-2 border-slate-900 bg-white text-slate-950 hover:bg-slate-100"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  Bersihkan
                </button>
              )}
            </div>
          </div>

          {/* Analysis Result */}
          {result && (
            <div className="space-y-4">
              {/* Score Summary Card */}
              <div
                className={`rounded-2xl p-5 ${riskStyles.wrap} ${
                  seniorMode ? "border-2 border-slate-900" : "border"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {riskStyles.icon}
                    <div>
                      <span
                        className={`inline-block text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${riskStyles.badge}`}
                      >
                        {riskStyles.label}
                      </span>
                      <h3
                        className={`text-lg font-bold mt-1 ${riskStyles.title}`}
                      >
                        {result.headline}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-600">
                      Skor Deteksi Awal
                    </div>
                    <div
                      className={`text-3xl font-extrabold ${riskStyles.title}`}
                    >
                      {result.score}
                      <span className="text-base font-semibold text-slate-500">
                        /100
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-3 bg-white/80 rounded-full overflow-hidden mt-3 border border-black/10">
                  <div
                    className={`h-full transition-all duration-300 ${riskStyles.bar}`}
                    style={{ width: `${Math.max(6, result.score)}%` }}
                  />
                </div>

                <p className="text-sm text-slate-800 mt-3 leading-relaxed">
                  {result.summary}
                </p>

                {/* WA Warning Card & Report CTA */}
                <div className="mt-4 pt-4 border-t border-black/10 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={handleGenerateCard}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold text-sm transition-colors ${
                      seniorMode
                        ? "bg-slate-950 text-white hover:bg-slate-800 border-2 border-slate-950"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    <Share2 className="w-4 h-4" />
                    Buat Kartu Peringatan WA (PNG)
                  </button>
                  {onGoToReport &&
                    (result.level !== "rendah" || hasEntities) && (
                      <button
                        type="button"
                        onClick={handleForwardToReport}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-sm transition-colors ${
                          seniorMode
                            ? "bg-white text-slate-950 border-2 border-slate-950 hover:bg-slate-100"
                            : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <ExternalLink className="w-4 h-4" />
                        {hasEntities
                          ? "Isi Otomatis Bukti Lapor"
                          : "Siapkan Bukti Lapor"}
                      </button>
                    )}
                </div>
              </div>

              {/* EXTRACTED PHONE & BANK ACCOUNT ENTITIES CARD */}
              {hasEntities && (
                <div
                  className={`rounded-2xl bg-white p-5 shadow-sm space-y-3 ${
                    seniorMode
                      ? "border-2 border-slate-900"
                      : "border border-indigo-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900">
                        Nomor HP &amp; Rekening Terdeteksi di Pesan
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Salin cepat untuk dicek di situs resmi pemerintah atau
                        otomatis isikan ke formulir Bukti Lapor.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {entities.phones.map((phone) => (
                      <div
                        key={phone.normalized}
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
                            <Phone className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase text-slate-500">
                              Nomor HP / WA
                            </div>
                            <div className="font-mono font-bold text-sm text-slate-900">
                              {phone.display}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyValue(
                                `phone-${phone.normalized}`,
                                phone.normalized
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5"
                          >
                            {copiedKey === `phone-${phone.normalized}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Salin
                              </>
                            )}
                          </button>
                          <a
                            href="https://aduannomor.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold px-2.5 py-1.5"
                          >
                            Cek di AduanNomor.id
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}

                    {entities.bankAccounts.map((acc) => (
                      <div
                        key={`${acc.bankLabel}-${acc.accountNumber}`}
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase text-slate-500">
                              Rekening / E-Wallet ({acc.bankLabel})
                            </div>
                            <div className="font-mono font-bold text-sm text-slate-900">
                              {acc.accountNumber}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyValue(
                                `acc-${acc.accountNumber}`,
                                acc.accountNumber
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5"
                          >
                            {copiedKey === `acc-${acc.accountNumber}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Salin
                              </>
                            )}
                          </button>
                          <a
                            href="https://cekrekening.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-2.5 py-1.5"
                          >
                            Cek di CekRekening.id
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Generated WA Warning Card Preview */}
              {cardError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                  {cardError}
                </div>
              )}

              {cardPngUrl && (
                <div
                  className={`rounded-2xl bg-white p-5 shadow-sm ${
                    seniorMode
                      ? "border-2 border-slate-900"
                      : "border border-slate-200"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <h4 className="font-bold text-slate-900">
                        Pratinjau Kartu Peringatan Grup WA Keluarga
                      </h4>
                      <p className="text-xs text-slate-600">
                        Aman dibagikan: tidak mencantumkan nomor HP, nama, atau
                        isi pesan pribadi pengirim.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadCard}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm px-4 py-2.5"
                      >
                        <Download className="w-4 h-4" />
                        Unduh PNG
                      </button>
                      <button
                        type="button"
                        onClick={handleShareCard}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-sm px-4 py-2.5"
                      >
                        <Share2 className="w-4 h-4" />
                        Bagikan
                      </button>
                    </div>
                  </div>

                  {shareNote && (
                    <div className="mb-3 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs text-teal-900">
                      {shareNote}
                    </div>
                  )}

                  <div className="max-w-md mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cardPngUrl}
                      alt="Kartu Peringatan WhatsApp Benteng Privasi"
                      className="w-full h-auto block"
                    />
                  </div>
                </div>
              )}

              {/* Technical Reasons List */}
              <div
                className={`rounded-2xl bg-white p-5 shadow-sm ${
                  seniorMode
                    ? "border-2 border-slate-900"
                    : "border border-slate-200"
                }`}
              >
                <h4 className="font-bold text-slate-900 mb-3">
                  Alasan Teknis &amp; Indikator Terdeteksi (
                  {result.indicators.length})
                </h4>

                {result.indicators.length === 0 ? (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="text-sm text-emerald-900">
                      Tidak ada pola shortlink berisiko, domain palsu lembaga,
                      atau frasa penipuan umum yang cocok dengan aturan deteksi
                      lokal.
                    </div>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {result.indicators.map((ind) => (
                      <li
                        key={ind.id}
                        className={`rounded-xl p-3.5 ${
                          ind.severity === "tinggi"
                            ? "bg-rose-50/70 border border-rose-200"
                            : "bg-amber-50/70 border border-amber-200"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900">
                            {ind.title}
                          </span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              ind.severity === "tinggi"
                                ? "bg-rose-200 text-rose-900"
                                : "bg-amber-200 text-amber-900"
                            }`}
                          >
                            {ind.severity === "tinggi"
                              ? "Indikator Kuat"
                              : "Perlu Waspada"}{" "}
                            (+{ind.points})
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                          {ind.detail}
                        </p>
                        {ind.evidence && (
                          <div className="mt-2 inline-block max-w-full break-all rounded-lg bg-white/90 border border-slate-200 px-2.5 py-1 text-xs font-mono text-slate-700">
                            Terdeteksi: {ind.evidence}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Safety Recommendations */}
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <h5 className="font-bold text-sm text-slate-900 mb-2">
                    Langkah Aman yang Disarankan:
                  </h5>
                  <ul className="space-y-1.5">
                    {result.safetyActions.map((action, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <span className="font-bold text-teal-700">•</span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="rounded-xl bg-slate-100 border border-slate-200 p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>Disclaimer Deteksi Awal:</strong> Hasil pemeriksaan
                  ini dihasilkan dari aturan (rule-based) secara lokal di
                  browser Anda sebagai peringatan dini. Hasil ini{" "}
                  <strong>bukan tuduhan sepihak</strong> terhadap pihak mana pun
                  dan <strong>bukan jaminan keamanan 100%</strong>. Selalu
                  lakukan konfirmasi melalui kanal resmi bank atau instansi
                  terkait.
                </p>
              </div>
            </div>
          )}

          {/* Local Scam Check History */}
          <div
            className={`rounded-2xl bg-white p-5 shadow-sm space-y-3 ${
              seniorMode
                ? "border-2 border-slate-900"
                : "border border-slate-200"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-teal-700" />
                <h4 className="font-bold text-sm text-slate-900">
                  Riwayat Pemeriksaan Lokal ({historyItems.length})
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleHistory}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition-colors ${
                    historyEnabled
                      ? "bg-teal-50 text-teal-900 border-teal-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
                  }`}
                >
                  Simpan Riwayat: {historyEnabled ? "Aktif" : "Mati"}
                </button>
                {historyItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllHistory}
                    className="rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 text-xs font-bold"
                  >
                    Hapus Semua
                  </button>
                )}
              </div>
            </div>

            {!historyEnabled ? (
              <p className="text-xs text-slate-500">
                Penyimpanan riwayat lokal dimatikan. Pesan yang diperiksa tidak
                dicatat sama sekali di browser ini.
              </p>
            ) : historyItems.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada riwayat. Pemeriksaan pesan terakhir akan tersimpan
                hanya di browser perangkat ini agar mudah dibuka ulang.
              </p>
            ) : (
              <ul className="space-y-2">
                {historyItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(item.rawText);
                        runAnalysis(item.rawText, false);
                      }}
                      className="text-left flex-1 min-w-0 group"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            item.level === "tinggi"
                              ? "bg-rose-700 text-white"
                              : item.level === "waspada"
                              ? "bg-amber-600 text-white"
                              : "bg-emerald-700 text-white"
                          }`}
                        >
                          {item.level} ({item.score})
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate group-hover:text-teal-800">
                          {item.topReason}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                        {item.snippet}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistoryItem(item.id)}
                      aria-label="Hapus riwayat ini"
                      className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
