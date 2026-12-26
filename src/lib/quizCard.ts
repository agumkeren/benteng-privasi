import { formatTanggalIndonesia } from "./dateUtils";
import { getQuizRank } from "./scamQuizData";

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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a cheerful, privacy-safe 1080x1080 PNG Quiz Score & Family Tips Card
 * ready to share into family WhatsApp groups.
 */
export function generateQuizShareCardPng(score: number, total: number): string {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung Canvas 2D.");
  }

  const rank = getQuizRank(score, total);

  // Soft background
  ctx.fillStyle = "#F0FDFA";
  ctx.fillRect(0, 0, size, size);

  // Top Header
  ctx.fillStyle = "#0F766E";
  ctx.fillRect(0, 0, size, 260);

  ctx.fillStyle = "#CCFBF1";
  ctx.font = "700 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("BENTENG PRIVASI · LATIHAN ANTI-PENIPUAN KELUARGA", 64, 84);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 50px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("HASIL KUIS KEBAL PENIPUAN", 64, 156);

  // Score Pill
  drawRoundedRect(ctx, 64, 184, size - 128, 52, 26);
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`Skor: ${score} dari ${total} Benar  ·  ${rank.title}`, 92, 219);

  // Middle Card: 3 Golden Rules
  drawRoundedRect(ctx, 64, 300, size - 128, 490, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#99F6E4";
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = "800 34px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("3 Kebiasaan Wajib Keluarga Aman Digital:", 108, 368);

  const tips = [
    "1. Jangan pernah klik/pasang file .apk dari WA atau tautan tidak resmi.",
    "2. Kode OTP, PIN, dan foto KTP polos adalah rahasia—jangan dibagikan.",
    "3. Cek nama penerima QRIS & telepon langsung keluarga jika ada kabar darurat.",
  ];

  let y = 442;
  ctx.fillStyle = "#1E293B";
  ctx.font = "600 30px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  for (const tip of tips) {
    const lines = wrapText(ctx, tip, size - 216);
    for (const line of lines) {
      ctx.fillText(line, 108, y);
      y += 42;
    }
    y += 28;
  }

  // Bottom CTA Banner
  drawRoundedRect(ctx, 64, 825, size - 128, 155, 24);
  ctx.fillStyle = "#0F172A";
  ctx.fill();

  ctx.fillStyle = "#5EEAD4";
  ctx.font = "800 30px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Yuk uji ketangkasan keluarga Anda juga (Gratis & 100% Lokal):", 104, 885);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 32px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("https://benteng-privasi.vercel.app", 104, 942);

  // Date footer
  ctx.fillStyle = "#475569";
  ctx.font = "600 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    `Dibuat lokal tanpa data pribadi · ${formatTanggalIndonesia()}`,
    64,
    1034
  );

  return canvas.toDataURL("image/png");
}
