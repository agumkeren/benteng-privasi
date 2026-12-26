import jsQR from "jsqr";

export interface QrisParsedInfo {
  isQris: true;
  rawPayload: string;
  crcValid: boolean;
  expectedCrc: string;
  actualCrc: string;
  pointOfInitiation: "statis" | "dinamis" | "tidak_diketahui";
  merchantName: string;
  merchantCity: string;
  countryCode: string;
  currencyCode: string;
  amountIdr: number | null;
  acquirerDomain: string | null;
  acquirerLabel: string | null;
  nmid: string | null;
  warnings: string[];
}

export interface NonQrisResult {
  isQris: false;
  rawPayload: string;
  looksLikeUrl: boolean;
}

export type QrInspectionParsed = QrisParsedInfo | NonQrisResult;

interface TlvMap {
  [tag: string]: string;
}

const ACQUIRER_LABELS: Array<{ match: string; label: string }> = [
  { match: "ID.CO.BCA", label: "Bank BCA" },
  { match: "ID.CO.BRI", label: "Bank BRI" },
  { match: "ID.CO.BANKMANDIRI", label: "Bank Mandiri" },
  { match: "ID.CO.BNI", label: "Bank BNI" },
  { match: "ID.CO.BSI", label: "Bank Syariah Indonesia (BSI)" },
  { match: "ID.DANA", label: "DANA" },
  { match: "COM.GO-JEK", label: "GoPay / Gojek" },
  { match: "ID.CO.SHOPEE", label: "ShopeePay" },
  { match: "ID.CO.AIRPAY", label: "ShopeePay / AirPay" },
  { match: "ID.OVO", label: "OVO" },
  { match: "COM.OVO", label: "OVO" },
  { match: "ID.LINKAJA", label: "LinkAja" },
  { match: "COM.NOBUBANK", label: "Bank Nobu" },
  { match: "ID.CO.CIMBNIAGA", label: "CIMB Niaga" },
  { match: "ID.CO.PERMATABANK", label: "Bank Permata" },
  { match: "ID.CO.TELKOM", label: "Finpay / Telkom" },
  { match: "ID.CO.QRIS", label: "QRIS Nasional (ASPI)" },
  { match: "ID.CO.PJSP", label: "PJSP QRIS Indonesia" },
];

export function computeCrc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${tag}${len}${value}`;
}

function parseTlv(payload: string): TlvMap | null {
  const result: TlvMap = {};
  let index = 0;

  while (index < payload.length) {
    if (index + 4 > payload.length) return null;
    const tag = payload.slice(index, index + 2);
    const lenStr = payload.slice(index + 2, index + 4);
    if (!/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    const valueStart = index + 4;
    const valueEnd = valueStart + len;
    if (valueEnd > payload.length) return null;
    result[tag] = payload.slice(valueStart, valueEnd);
    index = valueEnd;
  }

  return result;
}

function mapAcquirerDomain(domain: string | null): string | null {
  if (!domain) return null;
  const upper = domain.toUpperCase();
  const found = ACQUIRER_LABELS.find((item) => upper.includes(item.match));
  return found ? found.label : domain;
}

export function buildDemoQrisPayload(): string {
  const merchantAccount26 =
    buildTlv("00", "ID.DANA.WWW") +
    buildTlv("01", "936009153000123456") +
    buildTlv("02", "000123456789") +
    buildTlv("03", "UMI");

  const nationalAccount51 =
    buildTlv("00", "ID.CO.QRIS.WWW") +
    buildTlv("02", "ID1020030405067") +
    buildTlv("03", "UMI");

  const withoutCrc =
    buildTlv("00", "01") +
    buildTlv("01", "11") +
    buildTlv("26", merchantAccount26) +
    buildTlv("51", nationalAccount51) +
    buildTlv("52", "5812") +
    buildTlv("53", "360") +
    buildTlv("58", "ID") +
    buildTlv("59", "WARUNG KOPI NUSANTARA") +
    buildTlv("60", "JAKARTA SELATAN") +
    buildTlv("61", "12190") +
    "6304";

  return withoutCrc + computeCrc16Ccitt(withoutCrc);
}

export const DEMO_QR_SAMPLES = {
  validQris: {
    label: "Demo QRIS Resmi (Merchant)",
    description: "Contoh stiker QRIS EMVCo valid untuk cek nama penerima & kota",
    payload: buildDemoQrisPayload(),
  },
  phishingQr: {
    label: "Demo QR Palsu (Link .apk)",
    description: "Contoh QR palsu yang diam-diam mengarah ke tautan phishing .apk",
    payload: "https://qris-verifikasi-bca.xyz/Klaim_Hadiah_QRIS.apk",
  },
};

export function inspectQrPayload(rawPayload: string): QrInspectionParsed {
  const payload = rawPayload.trim();

  // EMVCo QRIS always starts with Payload Format Indicator "000201"
  if (!payload.startsWith("000201")) {
    const looksLikeUrl =
      /^https?:\/\//i.test(payload) ||
      /^(?:www\.|bit\.ly|tinyurl\.com|s\.id)/i.test(payload) ||
      /\.(xyz|top|com|id|co\.id|click|site|online|apk)(\/|$|\?)/i.test(payload);
    return {
      isQris: false,
      rawPayload: payload,
      looksLikeUrl,
    };
  }

  const root = parseTlv(payload);
  if (!root || !root["59"]) {
    return {
      isQris: false,
      rawPayload: payload,
      looksLikeUrl: /^https?:\/\//i.test(payload),
    };
  }

  // Validate CRC-16 (Tag 63)
  const crcTagIdx = payload.lastIndexOf("6304");
  let crcValid = false;
  let expectedCrc = "";
  let actualCrc = root["63"] ?? "";
  if (crcTagIdx !== -1 && crcTagIdx + 8 === payload.length) {
    const bodyForCrc = payload.slice(0, crcTagIdx + 4);
    expectedCrc = computeCrc16Ccitt(bodyForCrc);
    actualCrc = payload.slice(crcTagIdx + 4).toUpperCase();
    crcValid = expectedCrc === actualCrc;
  }

  // Initiation method
  const poi =
    root["01"] === "11"
      ? "statis"
      : root["01"] === "12"
      ? "dinamis"
      : "tidak_diketahui";

  const merchantName = (root["59"] || "(Tidak tercantum)").trim();
  const merchantCity = (root["60"] || "(Tidak tercantum)").trim();
  const countryCode = (root["58"] || "").toUpperCase();
  const currencyCode = root["53"] || "";

  let amountIdr: number | null = null;
  if (root["54"]) {
    const num = Number(root["54"]);
    if (!Number.isNaN(num) && num > 0) {
      amountIdr = num;
    }
  }

  // Extract Acquirer (Tags 26..50) and National Merchant ID (Tag 51)
  let acquirerDomain: string | null = null;
  let nmid: string | null = null;

  for (let t = 26; t <= 51; t++) {
    const tagStr = String(t);
    if (!root[tagStr]) continue;
    const sub = parseTlv(root[tagStr]);
    if (!sub) continue;

    if (t === 51) {
      if (sub["02"]) nmid = sub["02"];
      if (!acquirerDomain && sub["00"]) acquirerDomain = sub["00"];
    } else {
      if (!acquirerDomain && sub["00"]) acquirerDomain = sub["00"];
      if (!nmid && sub["02"] && sub["02"].toUpperCase().startsWith("ID")) {
        nmid = sub["02"];
      }
    }
  }

  const warnings: string[] = [];
  if (!crcValid) {
    warnings.push(
      "Checksum keamanan CRC-16 QRIS tidak valid. QR ini mungkin rusak atau pernah dimodifikasi secara tidak sah."
    );
  }
  if (countryCode && countryCode !== "ID") {
    warnings.push(
      `Kode negara penerima adalah "${countryCode}" (bukan Indonesia / ID). Pastikan transaksi lintas negara ini memang Anda kenal.`
    );
  }
  if (currencyCode && currencyCode !== "360") {
    warnings.push(
      `Kode mata uang bukan Rupiah/IDR (kode: ${currencyCode}).`
    );
  }
  if (amountIdr !== null) {
    warnings.push(
      `QRIS ini sudah menyertakan nominal otomatis Rp ${amountIdr.toLocaleString(
        "id-ID"
      )}. Pastikan jumlah tersebut sesuai tagihan Anda.`
    );
  }
  if (
    /(hadiah|undian|bansos|verifikasi|admin|cs\s*bank|tarif|klaim|dana\s*kaget)/i.test(
      merchantName
    )
  ) {
    warnings.push(
      `Nama merchant "${merchantName}" mengandung kata yang sering dipakai modus penipuan. Jangan transfer sebelum memastikan keasliannya.`
    );
  }

  return {
    isQris: true,
    rawPayload: payload,
    crcValid,
    expectedCrc,
    actualCrc,
    pointOfInitiation: poi,
    merchantName,
    merchantCity,
    countryCode: countryCode || "-",
    currencyCode: currencyCode || "-",
    amountIdr,
    acquirerDomain,
    acquirerLabel: mapAcquirerDomain(acquirerDomain),
    nmid,
    warnings,
  };
}

/**
 * Decodes a QR code locally from an uploaded Image File using HTML5 Canvas + jsQR.
 */
export async function decodeQrFromImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pilih file gambar (JPG, PNG, atau WebP) yang berisi QR Code.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gambar tidak bisa dibaca oleh browser."));
      el.src = objectUrl;
    });

    // Try up to two scales (fast medium + full res up to 1600px) for highest accuracy on phone screenshots
    const maxDims = [1000, 1600];
    for (const maxDim of maxDims) {
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) continue;

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth",
      });
      if (decoded?.data) {
        return decoded.data;
      }
    }

    throw new Error(
      "QR Code tidak ditemukan pada gambar tersebut. Pastikan foto QR cukup jelas, tidak terpotong, dan pencahayaan baik."
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
