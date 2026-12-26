"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eraser,
  EyeOff,
  ImagePlus,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Undo2,
  X,
} from "lucide-react";
import {
  exportCanvasToJpgDataUrl,
  RedactionBox,
  RedactionStyle,
  renderWatermarkedCanvas,
  WatermarkOptions,
} from "@/lib/watermarkCanvas";
import { formatTanggalFile, formatTanggalPendek } from "@/lib/dateUtils";
import { useSeniorMode } from "./SeniorModeContext";

export interface SafeSendPayload {
  objectUrl: string;
  fileName: string;
  docName: string;
  category: string;
  timestamp: number;
}

interface WatermarkToolProps {
  incomingFromVault: SafeSendPayload | null;
  onClearIncoming?: () => void;
}

const PRESET_COLORS = [
  { label: "Merah", hex: "#DC2626" },
  { label: "Hitam", hex: "#0F172A" },
  { label: "Biru", hex: "#1D4ED8" },
  { label: "Abu", hex: "#475569" },
  { label: "Putih", hex: "#FFFFFF" },
];

const QUICK_PURPOSES = [
  "VERIFIKASI BANK",
  "LAMAR KERJA",
  "BPJS",
  "SEWA KOS",
  "REGISTRASI SIM",
];

export function WatermarkTool({
  incomingFromVault,
  onClearIncoming,
}: WatermarkToolProps) {
  const { seniorMode } = useSeniorMode();
  const todayStr = formatTanggalPendek();

  const [purpose, setPurpose] = useState("[TUJUAN]");
  const [watermarkText, setWatermarkText] = useState(
    `UNTUK VERIFIKASI [TUJUAN] - ${todayStr}`
  );
  const [color, setColor] = useState("#DC2626");
  const [opacity, setOpacity] = useState(0.32);
  const [fontSizeScale, setFontSizeScale] = useState(28);
  const [density, setDensity] = useState<"renggang" | "sedang" | "rapat">(
    "sedang"
  );

  // Interactive redaction (Sensor / Blur) state
  const [redactionMode, setRedactionMode] = useState(false);
  const [redactionStyle, setRedactionStyle] = useState<RedactionStyle>("hitam");
  const [redactions, setRedactions] = useState<RedactionBox[]>([]);
  const [draftRedaction, setDraftRedaction] = useState<Omit<
    RedactionBox,
    "id"
  > | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [fromVaultDocName, setFromVaultDocName] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(
    null
  );
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);

  // Sync incoming document from Brankas ("Kirim Aman Auto-Watermark")
  useEffect(() => {
    if (!incomingFromVault) return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setImageSrc(incomingFromVault.objectUrl);
    setSourceLabel(incomingFromVault.fileName);
    setFromVaultDocName(incomingFromVault.docName);
    setRedactions([]);
    setDraftRedaction(null);
    setUploadError(null);
    setDownloadSuccess(false);
    setPurpose("[TUJUAN]");
    setWatermarkText(`UNTUK VERIFIKASI [TUJUAN] - ${formatTanggalPendek()}`);
  }, [incomingFromVault]);

  // Cleanup local object URL on unmount
  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
    };
  }, []);

  // Load image into HTMLImageElement whenever imageSrc changes
  useEffect(() => {
    if (!imageSrc) {
      loadedImageRef.current = null;
      setImageDims(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
      if (canvasRef.current) {
        renderWatermarkedCanvas(canvasRef.current, img, {
          text: watermarkText,
          color,
          opacity,
          fontSizeScale,
          density,
          redactions,
          draftRedaction,
        });
      }
    };
    img.onerror = () => {
      setUploadError(
        "File gambar tidak dapat dibaca. Pastikan format JPG, PNG, atau WebP."
      );
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  // Re-render canvas whenever watermark options or redactions change
  useEffect(() => {
    const img = loadedImageRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const opts: WatermarkOptions = {
      text: watermarkText,
      color,
      opacity,
      fontSizeScale,
      density,
      redactions,
      draftRedaction,
    };
    renderWatermarkedCanvas(canvas, img, opts);
  }, [
    watermarkText,
    color,
    opacity,
    fontSizeScale,
    density,
    redactions,
    draftRedaction,
  ]);

  const getNormalizedPointer = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handleCanvasPointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!redactionMode || !imageSrc) return;
    const pt = getNormalizedPointer(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = pt;
    setDraftRedaction({
      x: pt.x,
      y: pt.y,
      w: 0,
      h: 0,
      style: redactionStyle,
    });
  };

  const handleCanvasPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!redactionMode || !dragStartRef.current) return;
    const pt = getNormalizedPointer(e);
    if (!pt) return;
    const start = dragStartRef.current;
    setDraftRedaction({
      x: Math.min(start.x, pt.x),
      y: Math.min(start.y, pt.y),
      w: Math.abs(pt.x - start.x),
      h: Math.abs(pt.y - start.y),
      style: redactionStyle,
    });
  };

  const finishRedactionDrag = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    if (draftRedaction && draftRedaction.w > 0.012 && draftRedaction.h > 0.012) {
      setRedactions((prev) => [
        ...prev,
        {
          ...draftRedaction,
          id: `red-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ]);
      setDownloadSuccess(false);
    }
    setDraftRedaction(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError(
        "Mohon pilih file gambar (JPG, PNG, atau WebP) untuk diberi watermark."
      );
      return;
    }

    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    localObjectUrlRef.current = url;
    setImageSrc(url);
    setSourceLabel(file.name);
    setFromVaultDocName(null);
    setRedactions([]);
    setDraftRedaction(null);
    setUploadError(null);
    setDownloadSuccess(false);
    if (onClearIncoming) onClearIncoming();
  };

  const handleQuickPurpose = (selectedPurpose: string) => {
    setPurpose(selectedPurpose);
    setWatermarkText(`UNTUK ${selectedPurpose} - ${formatTanggalPendek()}`);
  };

  const handlePurposeInputChange = (val: string) => {
    setPurpose(val);
    const clean = val.trim() || "[TUJUAN]";
    setWatermarkText(`UNTUK VERIFIKASI ${clean} - ${formatTanggalPendek()}`);
  };

  const handleResetImage = () => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setImageSrc(null);
    setSourceLabel(null);
    setFromVaultDocName(null);
    setImageDims(null);
    setRedactions([]);
    setDraftRedaction(null);
    setRedactionMode(false);
    setDownloadSuccess(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onClearIncoming) onClearIncoming();
  };

  const handleDownloadJpg = () => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img) return;

    // Ensure clean render without any dashed draft box before export
    renderWatermarkedCanvas(canvas, img, {
      text: watermarkText,
      color,
      opacity,
      fontSizeScale,
      density,
      redactions,
      draftRedaction: null,
    });

    const jpgDataUrl = exportCanvasToJpgDataUrl(canvas, 0.92);
    const link = document.createElement("a");
    const baseName = (fromVaultDocName || sourceLabel || "dokumen")
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.href = jpgDataUrl;
    link.download = `${baseName || "dokumen"}-watermark-${formatTanggalFile()}.jpg`;
    link.click();
    setDownloadSuccess(true);
  };

  return (
    <section className="space-y-5">
      {/* Main Header & Guarantee Badge */}
      <div
        className={`rounded-2xl bg-white p-5 shadow-sm ${
          seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Watermark &amp; Sensor KTP / Ijazah Lokal
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Tambahkan tanda air diagonal bertanggal dan sensor/blur area
              sensitif (NIK, tanda tangan, alamat) sebelum mengirim dokumen.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-900 shrink-0 self-start">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            File tidak pernah diunggah ke server.
          </div>
        </div>

        {/* Banner if opened directly from Vault */}
        {fromVaultDocName && (
          <div className="mt-4 rounded-xl bg-teal-50 border border-teal-300 p-3.5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div className="text-sm text-teal-950">
                <strong>Kirim Aman dari Brankas:</strong> Dokumen{" "}
                <span className="underline font-semibold">
                  {fromVaultDocName}
                </span>{" "}
                dibuka langsung di memori browser untuk diberi watermark &amp;
                sensor. File asli polos tetap terkunci aman di brankas.
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetImage}
              aria-label="Tutup dokumen dari brankas"
              className="p-1 text-teal-800 hover:bg-teal-100 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Upload Area */}
        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
            id="watermark-file-upload"
          />

          {!imageSrc ? (
            <label
              htmlFor="watermark-file-upload"
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
                seniorMode
                  ? "border-slate-900 bg-slate-50 hover:bg-teal-50"
                  : "border-teal-300 bg-teal-50/40 hover:bg-teal-50"
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-3">
                <ImagePlus className="w-7 h-7" />
              </div>
              <span className="font-bold text-slate-900">
                Pilih Foto KTP / Ijazah dari HP atau Laptop
              </span>
              <span className="text-xs text-slate-600 mt-1">
                Format JPG, PNG, atau WebP · Diproses 100% lokal dengan HTML5
                Canvas
              </span>
            </label>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
              <div className="text-sm text-slate-700 truncate">
                <span className="font-semibold text-slate-900">File aktif:</span>{" "}
                {fromVaultDocName || sourceLabel}{" "}
                {imageDims && (
                  <span className="text-xs text-slate-500">
                    ({imageDims.w}×{imageDims.h} px)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="watermark-file-upload"
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  Ganti Foto
                </label>
                <button
                  type="button"
                  onClick={handleResetImage}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          )}

          {uploadError && (
            <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
              {uploadError}
            </div>
          )}
        </div>
      </div>

      {/* Controls & Canvas Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls Column */}
        <div
          className={`lg:col-span-5 rounded-2xl bg-white p-5 shadow-sm space-y-4 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <SlidersHorizontal className="w-5 h-5 text-teal-700" />
            Pengaturan Watermark
          </div>

          {/* Quick Purpose Helper */}
          <div>
            <label
              htmlFor="wm-purpose"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Untuk Keperluan Apa? (Opsional, otomatis mengisi teks)
            </label>
            <input
              id="wm-purpose"
              type="text"
              value={purpose === "[TUJUAN]" ? "" : purpose}
              onChange={(e) => handlePurposeInputChange(e.target.value)}
              placeholder="Mis. VERIFIKASI BANK BCA / LAMAR KERJA"
              className={`w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                seniorMode
                  ? "border-2 border-slate-900 bg-white"
                  : "border border-slate-300 bg-slate-50"
              }`}
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_PURPOSES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleQuickPurpose(item)}
                  className="rounded-lg bg-slate-100 hover:bg-teal-100 hover:text-teal-900 text-slate-700 text-xs font-semibold px-2.5 py-1 transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Full Watermark Text */}
          <div>
            <label
              htmlFor="wm-text"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              Teks Watermark Lengkap
            </label>
            <input
              id="wm-text"
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              className={`w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                seniorMode
                  ? "border-2 border-slate-900 bg-white"
                  : "border border-slate-300 bg-white"
              }`}
            />
          </div>

          {/* Color Selection */}
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-2">
              Warna Teks
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_COLORS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setColor(preset.hex)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition-all ${
                    color.toLowerCase() === preset.hex.toLowerCase()
                      ? "border-teal-700 bg-teal-50 text-teal-900 ring-2 ring-teal-600/30"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-300"
                    style={{ backgroundColor: preset.hex }}
                  />
                  {preset.label}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-slate-700 cursor-pointer">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0"
                  aria-label="Pilih warna kustom"
                />
                Lainnya
              </label>
            </div>
          </div>

          {/* Opacity Slider */}
          <div>
            <div className="flex justify-between text-sm font-semibold text-slate-800 mb-1">
              <label htmlFor="wm-opacity">Transparansi (Opasitas)</label>
              <span className="text-teal-700">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              id="wm-opacity"
              type="range"
              min={10}
              max={85}
              value={Math.round(opacity * 100)}
              onChange={(e) => setOpacity(Number(e.target.value) / 100)}
              className="w-full cursor-pointer"
            />
          </div>

          {/* Text Size Slider */}
          <div>
            <div className="flex justify-between text-sm font-semibold text-slate-800 mb-1">
              <label htmlFor="wm-size">Ukuran Teks Diagonal</label>
              <span className="text-teal-700">{fontSizeScale}</span>
            </div>
            <input
              id="wm-size"
              type="range"
              min={16}
              max={54}
              value={fontSizeScale}
              onChange={(e) => setFontSizeScale(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </div>

          {/* Density Buttons */}
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-1.5">
              Kerapatan Pola Berulang
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(["renggang", "sedang", "rapat"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDensity(item)}
                  className={`rounded-xl py-2 text-xs font-bold capitalize border transition-colors ${
                    density === item
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Canvas Preview + Interactive Sensor/Blur Column */}
        <div
          className={`lg:col-span-7 rounded-2xl bg-white p-5 shadow-sm flex flex-col justify-between ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-slate-900">
                Pratinjau Hasil Watermark
              </h3>
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                100% Lokal · Tanpa Server
              </span>
            </div>

            {/* Sensor / Blur Toolbar */}
            {imageSrc && (
              <div
                className={`mb-3 rounded-xl p-3 space-y-2.5 ${
                  redactionMode
                    ? "bg-amber-50 border border-amber-300"
                    : "bg-slate-50 border border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setRedactionMode((v) => !v)}
                    aria-pressed={redactionMode}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      redactionMode
                        ? "bg-slate-900 text-amber-300 shadow-sm"
                        : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <EyeOff className="w-4 h-4" />
                    {redactionMode
                      ? "Mode Sensor: AKTIF (Seret di Foto)"
                      : "Sensor / Blur NIK & Tanda Tangan"}
                  </button>

                  {redactions.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-lg">
                        {redactions.length} area disensor
                      </span>
                      <button
                        type="button"
                        onClick={() => setRedactions((prev) => prev.slice(0, -1))}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1.5"
                        title="Batalkan sensor terakhir"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => setRedactions([])}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold px-2.5 py-1.5"
                        title="Hapus semua sensor"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  )}
                </div>

                {redactionMode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-amber-200/80">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-amber-950">
                        Gaya Sensor:
                      </span>
                      <button
                        type="button"
                        onClick={() => setRedactionStyle("hitam")}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                          redactionStyle === "hitam"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        Kotak Hitam (Paling Aman)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRedactionStyle("mozaik")}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                          redactionStyle === "mozaik"
                            ? "bg-teal-700 text-white border-teal-700"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        Mozaik / Blur Kuat
                      </button>
                    </div>
                    <p className="text-[11px] text-amber-900">
                      Seret jari/mouse langsung pada bagian NIK, tanda tangan,
                      atau alamat di foto bawah.
                    </p>
                  </div>
                )}
              </div>
            )}

            {imageSrc ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center p-2">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={finishRedactionDrag}
                  onPointerCancel={finishRedactionDrag}
                  className={`max-w-full max-h-[460px] w-auto h-auto rounded-lg shadow-sm select-none ${
                    redactionMode ? "cursor-crosshair touch-none" : ""
                  }`}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 min-h-[280px] flex flex-col items-center justify-center p-6 text-center text-slate-500">
                <ShieldCheck className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-600">
                  Belum ada foto dipilih.
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Unggah foto KTP/ijazah di atas atau gunakan tombol{" "}
                  <strong>Kirim Aman (Auto-Watermark)</strong> dari tab Brankas.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadJpg}
              disabled={!imageSrc}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                seniorMode
                  ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                  : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
              }`}
            >
              <Download className="w-5 h-5" />
              Unduh Hasil JPG{" "}
              {redactions.length > 0 ? "(Watermark + Sensor)" : "Ber-Watermark"}
            </button>

            {downloadSuccess && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                Gambar JPG berhasil diunduh ke perangkat Anda (sensor &amp;
                watermark permanen, metadata EXIF kamera dibersihkan otomatis).
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
