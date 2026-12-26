export type RedactionStyle = "hitam" | "mozaik";

export interface RedactionBox {
  id: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w: number; // normalized 0..1
  h: number; // normalized 0..1
  style: RedactionStyle;
}

export interface WatermarkOptions {
  text: string;
  color: string;
  opacity: number; // 0.1 to 0.9
  fontSizeScale: number; // 14 to 56 (relative scale)
  density: "renggang" | "sedang" | "rapat";
  angleDeg?: number;
  redactions?: RedactionBox[];
  draftRedaction?: Omit<RedactionBox, "id"> | null;
}

function applyRedactionBox(
  ctx: CanvasRenderingContext2D,
  targetW: number,
  targetH: number,
  box: Omit<RedactionBox, "id">
): void {
  const rx = Math.max(0, Math.round(box.x * targetW));
  const ry = Math.max(0, Math.round(box.y * targetH));
  const rw = Math.min(targetW - rx, Math.round(box.w * targetW));
  const rh = Math.min(targetH - ry, Math.round(box.h * targetH));

  if (rw < 4 || rh < 4) return;

  if (box.style === "hitam") {
    ctx.save();
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
    return;
  }

  // Heavy mosaic pixelation (works reliably on every mobile & desktop browser)
  const blockSize = Math.max(12, Math.round(Math.max(targetW, targetH) / 48));
  const smallW = Math.max(1, Math.ceil(rw / blockSize));
  const smallH = Math.max(1, Math.ceil(rh / blockSize));

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = smallW;
  tempCanvas.height = smallH;
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) return;

  tempCtx.imageSmoothingEnabled = true;
  tempCtx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, smallW, smallH);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tempCanvas, 0, 0, smallW, smallH, rx, ry, rw, rh);
  ctx.restore();
}

export function renderWatermarkedCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  options: WatermarkOptions
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Keep natural image resolution up to 2400px on longest side for crisp yet fast browser rendering
  const maxDim = 2400;
  let targetW = image.naturalWidth || image.width;
  let targetH = image.naturalHeight || image.height;
  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  canvas.width = targetW;
  canvas.height = targetH;

  // Fill white background first (in case input PNG has transparency before JPG export)
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, targetW, targetH);

  // 1. Draw original image
  ctx.drawImage(image, 0, 0, targetW, targetH);

  // 2. Apply baked-in redactions (solid black or heavy mosaic)
  if (options.redactions && options.redactions.length > 0) {
    for (const box of options.redactions) {
      applyRedactionBox(ctx, targetW, targetH, box);
    }
  }

  // 3. Draw repeating diagonal watermark on top
  const label = options.text.trim();
  if (label) {
    const baseUnit = Math.max(targetW, targetH) / 1000;
    const fontSize = Math.max(14, Math.round(options.fontSizeScale * baseUnit));

    ctx.save();
    ctx.globalAlpha = Math.min(0.95, Math.max(0.05, options.opacity));
    ctx.fillStyle = options.color;
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.shadowColor =
      options.color.toLowerCase() === "#ffffff"
        ? "rgba(0,0,0,0.45)"
        : "rgba(255,255,255,0.35)";
    ctx.shadowBlur = Math.max(2, Math.round(fontSize * 0.12));

    const angleRad = ((options.angleDeg ?? -30) * Math.PI) / 180;

    ctx.translate(targetW / 2, targetH / 2);
    ctx.rotate(angleRad);

    const textWidth = ctx.measureText(label).width;
    const densityFactor =
      options.density === "rapat"
        ? { xGap: 0.35, yMult: 2.6 }
        : options.density === "renggang"
        ? { xGap: 0.9, yMult: 4.8 }
        : { xGap: 0.6, yMult: 3.6 };

    const stepX = Math.max(
      textWidth + fontSize * 3 * densityFactor.xGap,
      fontSize * 8
    );
    const stepY = Math.max(fontSize * densityFactor.yMult, 70);

    const diagonal = Math.hypot(targetW, targetH);
    const halfDiag = diagonal / 2 + stepX;

    let rowIndex = 0;
    for (let y = -halfDiag; y <= halfDiag; y += stepY) {
      const offsetX = rowIndex % 2 === 0 ? 0 : stepX / 2;
      for (let x = -halfDiag; x <= halfDiag; x += stepX) {
        ctx.fillText(label, x + offsetX, y);
      }
      rowIndex++;
    }

    ctx.restore();
  }

  // 4. Optional live-drag guide rectangle (never shown during export)
  if (options.draftRedaction) {
    const d = options.draftRedaction;
    const dx = Math.round(d.x * targetW);
    const dy = Math.round(d.y * targetH);
    const dw = Math.round(d.w * targetW);
    const dh = Math.round(d.h * targetH);

    ctx.save();
    ctx.fillStyle =
      d.style === "hitam"
        ? "rgba(15, 23, 42, 0.72)"
        : "rgba(15, 118, 110, 0.25)";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.strokeStyle = "#0F766E";
    ctx.lineWidth = Math.max(3, Math.round(Math.max(targetW, targetH) / 280));
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(dx, dy, dw, dh);
    ctx.restore();
  }
}

export function exportCanvasToJpgDataUrl(
  canvas: HTMLCanvasElement,
  quality = 0.92
): string {
  return canvas.toDataURL("image/jpeg", quality);
}
