import type { Worker } from "tesseract.js";

export interface OcrProgressUpdate {
  label: string;
  percent: number;
}

export interface ScreenshotOcrResult {
  text: string;
  confidence: number;
  wasDarkMode: boolean;
}

let cachedWorkerPromise: Promise<Worker> | null = null;
let activeProgressCallback: ((update: OcrProgressUpdate) => void) | null = null;

function translateTesseractStatus(status: string, progress: number): OcrProgressUpdate {
  const pct = Math.round(Math.min(100, Math.max(0, progress * 100)));
  if (status.includes("loading tesseract core")) {
    return { label: "Menyiapkan mesin OCR lokal...", percent: Math.max(10, Math.round(pct * 0.25)) };
  }
  if (status.includes("initializing tesseract")) {
    return { label: "Mengaktifkan pembaca lokal...", percent: 30 };
  }
  if (status.includes("loading language")) {
    return {
      label: "Memuat kamus Bahasa Indonesia (lokal)...",
      percent: 30 + Math.round(pct * 0.25),
    };
  }
  if (status.includes("initializing api")) {
    return { label: "Menyiapkan pembacaan teks...", percent: 58 };
  }
  if (status.includes("recognizing text")) {
    return {
      label: "Membaca teks dari screenshot...",
      percent: 60 + Math.round(pct * 0.38),
    };
  }
  return { label: "Memproses gambar secara lokal...", percent: Math.max(15, pct) };
}

async function getLocalOcrWorker(): Promise<Worker> {
  if (!cachedWorkerPromise) {
    cachedWorkerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      // 100% self-hosted on our own origin — zero third-party CDN calls, works under strict Zero-Upload CSP
      const worker = await createWorker("ind", 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/tesseract-core-lstm.wasm.js",
        langPath: "/ocr/lang",
        gzip: false,
        workerBlobURL: false,
        logger: (m) => {
          if (activeProgressCallback && typeof m.status === "string") {
            activeProgressCallback(
              translateTesseractStatus(m.status, typeof m.progress === "number" ? m.progress : 0)
            );
          }
        },
      });
      return worker;
    })().catch((err) => {
      cachedWorkerPromise = null;
      throw err;
    });
  }
  return cachedWorkerPromise;
}

/**
 * Prepares a WhatsApp / SMS screenshot on an offscreen HTML5 Canvas:
 * - Resizes to an OCR-optimal width (900..1400px)
 * - Detects Dark Mode screenshots (average luminance < 115) and auto-inverts to dark text on white
 * - Applies crisp grayscale contrast boost
 */
async function preprocessScreenshotForOcr(
  fileOrBlob: Blob
): Promise<{ canvas: HTMLCanvasElement; wasDarkMode: boolean }> {
  const objectUrl = URL.createObjectURL(fileOrBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("Gambar screenshot tidak dapat dibaca oleh browser."));
      el.src = objectUrl;
    });

    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    const maxWidth = 1400;
    const minWidth = 900;
    if (targetW > maxWidth) {
      const ratio = maxWidth / targetW;
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    } else if (targetW < minWidth && targetW > 0) {
      const ratio = Math.min(2, minWidth / targetW);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("Browser tidak mendukung HTML5 Canvas 2D.");
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const data = imgData.data;

    // Sample luminance to detect Dark Mode WA screenshots
    let lumSum = 0;
    let sampleCount = 0;
    for (let i = 0; i < data.length; i += 16) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lumSum += lum;
      sampleCount++;
    }
    const avgLum = sampleCount > 0 ? lumSum / sampleCount : 255;
    const wasDarkMode = avgLum < 115;

    // Convert to clean high-contrast grayscale (and invert if Dark Mode)
    const contrast = 1.25;
    for (let i = 0; i < data.length; i += 4) {
      let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (wasDarkMode) {
        gray = 255 - gray;
      }
      gray = Math.min(255, Math.max(0, (gray - 128) * contrast + 128));
      data[i] = gray;
      data[i + 1] = gray;
      data[i + 2] = gray;
      data[i + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
    return { canvas, wasDarkMode };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function cleanRecognizedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function runLocalScreenshotOcr(
  fileOrBlob: Blob,
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<ScreenshotOcrResult> {
  onProgress?.({ label: "Menyiapkan gambar screenshot...", percent: 8 });
  const { canvas, wasDarkMode } = await preprocessScreenshotForOcr(fileOrBlob);

  activeProgressCallback = onProgress ?? null;
  try {
    const worker = await getLocalOcrWorker();
    const { data } = await worker.recognize(canvas);
    onProgress?.({ label: "Selesai membaca teks!", percent: 100 });
    return {
      text: cleanRecognizedText(data.text || ""),
      confidence: Math.round(data.confidence || 0),
      wasDarkMode,
    };
  } finally {
    activeProgressCallback = null;
  }
}

/**
 * Generates a realistic WhatsApp scam chat screenshot PNG locally on Canvas
 * so users can immediately test local OCR without needing a real scam screenshot.
 */
export async function createDemoWaScreenshotBlob(): Promise<Blob> {
  const width = 820;
  const height = 520;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  // WA Chat Wallpaper background
  ctx.fillStyle = "#ECE5DD";
  ctx.fillRect(0, 0, width, height);

  // WA Header bar
  ctx.fillStyle = "#075E54";
  ctx.fillRect(0, 0, width, 74);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("CS BANK RESMI (+62 813-0000-8899)", 32, 46);

  // Incoming White Chat Bubble
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(28, 102, width - 56, 384, 18);
  ctx.fill();

  // Crisp Dark Text inside bubble
  ctx.fillStyle = "#111827";
  ctx.font = "600 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const lines = [
    "PERINGATAN PENTING BANK BRI:",
    "",
    "Terdeteksi perubahan tarif transaksi Rp 150.000",
    "per bulan pada rekening Anda mulai hari ini.",
    "",
    "Segera batalkan dan masukkan kode OTP di:",
    "https://bri-batal-tarif.top/verifikasi",
    "",
    "Hubungi admin WA 0813-0000-8899 atau biaya",
    "pembatalan ke BRI 001234567890 sebelum blokir.",
  ];

  let y = 148;
  for (const line of lines) {
    ctx.fillText(line, 54, y);
    y += 34;
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat gambar contoh screenshot."));
      },
      "image/png"
    );
  });
}
