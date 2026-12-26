"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ImagePlus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
} from "lucide-react";
import {
  decodeQrFromImageFile,
  DEMO_QR_SAMPLES,
  inspectQrPayload,
  QrInspectionParsed,
} from "@/lib/qrisParser";
import { analyzeScamText, ScamAnalysisResult } from "@/lib/scamAnalyzer";
import { useSeniorMode } from "./SeniorModeContext";

interface QrInspectorProps {
  onSendDecodedToScamChecker?: (decodedText: string) => void;
}

export function QrInspector({ onSendDecodedToScamChecker }: QrInspectorProps) {
  const { seniorMode } = useSeniorMode();

  const [parsed, setParsed] = useState<QrInspectionParsed | null>(null);
  const [scamCheck, setScamCheck] = useState<ScamAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const evaluatePayload = useCallback((raw: string) => {
    setErrorMsg(null);
    const inspected = inspectQrPayload(raw);
    setParsed(inspected);

    if (!inspected.isQris) {
      setScamCheck(analyzeScamText(inspected.rawPayload));
    } else {
      setScamCheck(null);
    }
  }, []);

  const handleUploadQrImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;

    stopCamera();
    setDecoding(true);
    setErrorMsg(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      evaluatePayload(decoded);
    } catch (err) {
      setParsed(null);
      setScamCheck(null);
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal membaca QR Code dari gambar."
      );
    } finally {
      setDecoding(false);
    }
  };

  const handleStartCamera = async () => {
    setErrorMsg(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMsg(
        "Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Unggah Foto / Screenshot QR."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream once video element mounts
      window.setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});

        const offscreen = document.createElement("canvas");
        const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

        scanTimerRef.current = window.setInterval(() => {
          if (
            !video ||
            video.readyState < 2 ||
            video.videoWidth === 0 ||
            !offCtx
          ) {
            return;
          }
          offscreen.width = video.videoWidth;
          offscreen.height = video.videoHeight;
          offCtx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
          const imgData = offCtx.getImageData(
            0,
            0,
            offscreen.width,
            offscreen.height
          );
          const found = jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: "dontInvert",
          });
          if (found?.data) {
            stopCamera();
            evaluatePayload(found.data);
          }
        }, 250);
      }, 120);
    } catch {
      stopCamera();
      setErrorMsg(
        "Izin kamera ditolak atau kamera tidak tersedia. Anda tetap bisa memeriksa QR lewat tombol Unggah Foto / Screenshot."
      );
    }
  };

  const handleClear = () => {
    stopCamera();
    setParsed(null);
    setScamCheck(null);
    setErrorMsg(null);
  };

  return (
    <div
      className={`rounded-2xl bg-white p-5 shadow-sm space-y-4 ${
        seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full mb-1.5">
            <QrCode className="w-3.5 h-3.5" />
            Cek QRIS &amp; QR Code Lokal
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Periksa Isi QRIS / QR Code Sebelum Scan Bayar atau Buka Link
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Unggah screenshot/foto QR (atau scan kamera opsional) untuk mengecek{" "}
            <strong>nama merchant penerima QRIS</strong> serta mendeteksi QR
            palsu yang diam-diam mengarah ke link phishing atau file{" "}
            <code className="font-mono font-semibold">.apk</code>.
          </p>
        </div>
      </div>

      {/* 2 Demo Buttons */}
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
          Coba Contoh Demo QR:
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => evaluatePayload(DEMO_QR_SAMPLES.validQris.payload)}
            className={`text-left rounded-xl px-3.5 py-2.5 transition-colors ${
              seniorMode
                ? "border-2 border-slate-900 bg-slate-100 hover:bg-teal-50 text-slate-950"
                : "border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-slate-800"
            }`}
          >
            <div className="font-semibold text-sm">
              {DEMO_QR_SAMPLES.validQris.label}
            </div>
            {!seniorMode && (
              <div className="text-xs text-slate-500 mt-0.5">
                {DEMO_QR_SAMPLES.validQris.description}
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => evaluatePayload(DEMO_QR_SAMPLES.phishingQr.payload)}
            className={`text-left rounded-xl px-3.5 py-2.5 transition-colors ${
              seniorMode
                ? "border-2 border-slate-900 bg-slate-100 hover:bg-rose-50 text-slate-950"
                : "border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-300 text-slate-800"
            }`}
          >
            <div className="font-semibold text-sm">
              {DEMO_QR_SAMPLES.phishingQr.label}
            </div>
            {!seniorMode && (
              <div className="text-xs text-slate-500 mt-0.5">
                {DEMO_QR_SAMPLES.phishingQr.description}
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Upload Screenshot or Optional Camera Scan */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleUploadQrImage}
        className="hidden"
        id="qr-image-upload"
      />

      <div className="flex flex-col sm:flex-row gap-2.5">
        <label
          htmlFor="qr-image-upload"
          className={`flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl font-bold px-4 py-3 text-sm transition-colors ${
            seniorMode
              ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
              : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
          }`}
        >
          <ImagePlus className="w-4 h-4" />
          {decoding ? "Membaca QR..." : "Unggah Foto / Screenshot QR"}
        </label>

        {!cameraActive ? (
          <button
            type="button"
            onClick={handleStartCamera}
            className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold px-4 py-3 text-sm transition-colors ${
              seniorMode
                ? "bg-white text-slate-950 border-2 border-slate-950 hover:bg-slate-100"
                : "bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200"
            }`}
          >
            <Camera className="w-4 h-4" />
            Scan Kamera (Opsional)
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="inline-flex items-center justify-center gap-2 rounded-xl font-bold px-4 py-3 text-sm bg-rose-700 text-white hover:bg-rose-800"
          >
            <CameraOff className="w-4 h-4" />
            Hentikan Kamera
          </button>
        )}

        {parsed && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold px-3.5 py-3 text-sm"
          >
            <Trash2 className="w-4 h-4" />
            Bersihkan
          </button>
        )}
      </div>

      {/* Live Camera Preview (only when explicitly started) */}
      {cameraActive && (
        <div className="rounded-2xl overflow-hidden border-2 border-teal-600 bg-slate-950 relative">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-72 object-cover"
          />
          <div className="bg-slate-900/90 text-white text-xs px-3.5 py-2 text-center">
            Arahkan kamera ke stiker QRIS atau QR Code. Pemindaian berlangsung
            100% lokal tanpa menyimpan video.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* RESULT A: VALID / EMVCo QRIS */}
      {parsed && parsed.isQris && (
        <div className="space-y-3">
          <div
            className={`rounded-2xl p-4 ${
              parsed.warnings.length > 0 || !parsed.crcValid
                ? "bg-amber-50 border border-amber-300"
                : "bg-emerald-50 border border-emerald-300"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                {parsed.warnings.length > 0 || !parsed.crcValid ? (
                  <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0" />
                ) : (
                  <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Format QRIS EMVCo Terdeteksi
                  </div>
                  <h4 className="font-extrabold text-base sm:text-lg text-slate-950 flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-teal-800 shrink-0" />
                    {parsed.merchantName}
                  </h4>
                </div>
              </div>

              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                  parsed.crcValid
                    ? "bg-emerald-700 text-white"
                    : "bg-rose-700 text-white"
                }`}
              >
                {parsed.crcValid
                  ? "Checksum CRC-16 Valid"
                  : "Checksum CRC-16 Tidak Valid!"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm bg-white/85 rounded-xl p-3.5 border border-black/10">
              <div>
                <div className="text-xs text-slate-500 font-semibold">
                  Nama Penerima / Merchant
                </div>
                <div className="font-extrabold text-slate-950">
                  {parsed.merchantName}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">
                  Kota &amp; Negara
                </div>
                <div className="font-bold text-slate-900">
                  {parsed.merchantCity} ({parsed.countryCode})
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">
                  Tipe QRIS
                </div>
                <div className="font-bold text-slate-900">
                  {parsed.pointOfInitiation === "statis"
                    ? "Statis (Nominal diisi pembeli)"
                    : parsed.pointOfInitiation === "dinamis"
                    ? "Dinamis (Nominal otomatis)"
                    : "Tidak tercantum"}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 font-semibold">
                  Penyelenggara / Acquirer
                </div>
                <div className="font-bold text-slate-900">
                  {parsed.acquirerLabel || "-"}
                </div>
              </div>
              {parsed.nmid && (
                <div>
                  <div className="text-xs text-slate-500 font-semibold">
                    NMID (ID Merchant Nasional)
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-800">
                    {parsed.nmid}
                  </div>
                </div>
              )}
              {parsed.amountIdr !== null && (
                <div>
                  <div className="text-xs text-slate-500 font-semibold">
                    Nominal Terkunci di QR
                  </div>
                  <div className="font-extrabold text-rose-700">
                    Rp {parsed.amountIdr.toLocaleString("id-ID")}
                  </div>
                </div>
              )}
            </div>

            {parsed.warnings.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {parsed.warnings.map((w, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs sm:text-sm font-medium text-rose-900"
                  >
                    ⚠️ {w}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 rounded-xl bg-white/90 border border-teal-200 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-slate-800">
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                <strong>Langkah Wajib Sebelum Bayar:</strong> Cocokkan{" "}
                <strong>Nama Penerima ({parsed.merchantName})</strong> dan{" "}
                <strong>Kota ({parsed.merchantCity})</strong> dengan nama
                toko/masjid/penjual di hadapan Anda. Waspadai modus stiker QRIS
                tempelan palsu!
              </span>
            </div>
          </div>
        </div>
      )}

      {/* RESULT B: NON-QRIS (URL / PHISHING / TEXT) */}
      {parsed && !parsed.isQris && (
        <div
          className={`rounded-2xl p-4 space-y-3 ${
            scamCheck?.level === "tinggi"
              ? "bg-rose-50 border border-rose-300"
              : scamCheck?.level === "waspada"
              ? "bg-amber-50 border border-amber-300"
              : "bg-slate-50 border border-slate-300"
          }`}
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className={`w-6 h-6 shrink-0 mt-0.5 ${
                scamCheck?.level === "tinggi"
                  ? "text-rose-700"
                  : scamCheck?.level === "waspada"
                  ? "text-amber-700"
                  : "text-slate-700"
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                  Bukan QRIS Pembayaran Resmi
                </span>
                {scamCheck && (
                  <span
                    className={`text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                      scamCheck.level === "tinggi"
                        ? "bg-rose-700 text-white"
                        : scamCheck.level === "waspada"
                        ? "bg-amber-600 text-white"
                        : "bg-emerald-700 text-white"
                    }`}
                  >
                    Skor Risiko: {scamCheck.score}/100 (
                    {scamCheck.level.toUpperCase()})
                  </span>
                )}
              </div>

              <h4 className="font-bold text-slate-950 mt-1.5">
                {parsed.looksLikeUrl
                  ? "QR ini berisi Tautan (URL), BUKAN QRIS Pembayaran!"
                  : "QR ini berisi teks biasa (bukan format QRIS)."}
              </h4>

              <div className="mt-2 rounded-xl bg-white border border-slate-200 p-3 text-xs font-mono break-all text-slate-800">
                {parsed.rawPayload}
              </div>

              {scamCheck && scamCheck.indicators.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {scamCheck.indicators.slice(0, 3).map((ind) => (
                    <li
                      key={ind.id}
                      className="text-xs sm:text-sm text-rose-950 font-medium"
                    >
                      • <strong>{ind.title}:</strong> {ind.cardSummary}
                    </li>
                  ))}
                </ul>
              )}

              {onSendDecodedToScamChecker && (
                <button
                  type="button"
                  onClick={() => onSendDecodedToScamChecker(parsed.rawPayload)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2.5"
                >
                  Analisis Lengkap &amp; Buat Kartu Peringatan WA →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
