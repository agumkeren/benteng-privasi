import { ScamAnalysisResult } from "./scamAnalyzer";
import { formatTanggalIndonesia } from "./dateUtils";

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a privacy-safe WhatsApp Warning Card PNG (Data URL).
 * Intentionally excludes sender phone numbers, personal names, and raw pasted text.
 */
export function generateWaWarningCardPng(result: ScamAnalysisResult): string {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung Canvas 2D.");
  }

  const palette =
    result.level === "tinggi"
      ? {
          bg: "#FEF2F2",
          headerBg: "#B91C1C",
          badgeBg: "#FEE2E2",
          badgeText: "#991B1B",
          accent: "#DC2626",
          label: "RISIKO TINGGI · WASPADA PENIPUAN",
        }
      : result.level === "waspada"
      ? {
          bg: "#FFFBEB",
          headerBg: "#B45309",
          badgeBg: "#FEF3C7",
          badgeText: "#92400E",
          accent: "#D97706",
          label: "WASPADA · TERDETEKSI TANDA MENCURIGAKAN",
        }
      : {
          bg: "#F0FDFA",
          headerBg: "#0F766E",
          badgeBg: "#CCFBF1",
          badgeText: "#115E59",
          accent: "#0D9488",
          label: "INFO KEAMANAN · TETAP HATI-HATI",
        };

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Top Header Banner
  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(0, 0, width, 250);

  // Header Subtitle
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.font = "700 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("BENTENG PRIVASI · KARTU PERINGATAN KELUARGA", 64, 82);

  // Header Main Title
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 50px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("HATI-HATI PESAN MENCURIGAKAN", 64, 152);

  // Status Pill inside Header
  drawRoundedRect(ctx, 64, 178, width - 128, 52, 26);
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${palette.label}  (Skor Deteksi Awal: ${result.score}/100)`, 92, 213);

  // Main Card 1: Detected Pattern Summary (No personal data!)
  const cardX = 64;
  const cardW = width - 128;
  let y = 290;

  drawRoundedRect(ctx, cardX, y, cardW, 430, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#E2E8F0";
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "800 32px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Ciri Risiko yang Terdeteksi:", cardX + 40, y + 64);

  let bulletY = y + 120;
  const pointsToShow = result.cardPoints.slice(0, 4);
  for (const point of pointsToShow) {
    // Bullet circle
    ctx.beginPath();
    ctx.arc(cardX + 54, bulletY - 10, 10, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    ctx.fillStyle = "#1E293B";
    ctx.font = "600 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    const wrapped = wrapCanvasText(ctx, point, cardW - 120);
    for (let i = 0; i < Math.min(wrapped.length, 2); i++) {
      ctx.fillText(wrapped[i], cardX + 82, bulletY);
      bulletY += 38;
    }
    bulletY += 16;
  }

  // Main Card 2: 3 Golden Rules for Family WA Group
  y = 755;
  drawRoundedRect(ctx, cardX, y, cardW, 385, 28);
  ctx.fillStyle = "#0F172A";
  ctx.fill();

  ctx.fillStyle = "#5EEAD4";
  ctx.font = "800 32px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("3 Aturan Aman untuk Grup Keluarga:", cardX + 40, y + 64);

  const goldenRules = [
    "1. Jangan klik tautan mencurigakan atau pasang file .apk dari WA/SMS.",
    "2. Jangan pernah bagikan kode OTP, PIN, password, atau foto KTP polos.",
    "3. Cek kebenaran langsung lewat aplikasi resmi atau call center resmi.",
  ];

  let ruleY = y + 130;
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "600 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  for (const rule of goldenRules) {
    const wrapped = wrapCanvasText(ctx, rule, cardW - 88);
    for (const line of wrapped) {
      ctx.fillText(line, cardX + 44, ruleY);
      ruleY += 38;
    }
    ruleY += 18;
  }

  // Footer Disclaimer (Privacy Guarantee)
  const footerY = 1185;
  ctx.fillStyle = "#475569";
  ctx.font = "600 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const disclaimerLines = wrapCanvasText(
    ctx,
    "Catatan: Kartu ini dibuat lokal oleh Benteng Privasi tanpa menampilkan data pribadi atau nomor pengirim. Ini adalah peringatan edukatif awal (bukan tuduhan sepihak).",
    cardW
  );
  let dy = footerY;
  for (const line of disclaimerLines) {
    ctx.fillText(line, cardX, dy);
    dy += 32;
  }

  ctx.fillStyle = "#0F766E";
  ctx.font = "700 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    `Tanggal: ${formatTanggalIndonesia()} · Cek rekening/nomor resmi: cekrekening.id & aduannomor.id`,
    cardX,
    1306
  );

  return canvas.toDataURL("image/png");
}
