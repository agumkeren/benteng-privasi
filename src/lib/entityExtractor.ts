export interface ExtractedPhone {
  raw: string;
  normalized: string; // e.g., 081234567890
  display: string; // e.g., 0812-3456-7890
}

export interface ExtractedBankAccount {
  bankLabel: string;
  accountNumber: string;
  display: string;
}

export interface ExtractedEntities {
  phones: ExtractedPhone[];
  bankAccounts: ExtractedBankAccount[];
}

function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("62")) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

function formatPhoneDisplay(normalized: string): string {
  if (normalized.length >= 10) {
    return `${normalized.slice(0, 4)}-${normalized.slice(4, 8)}-${normalized.slice(
      8
    )}`;
  }
  return normalized;
}

const BANK_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "BCA", regex: /\b(?:bank\s*)?bca\b/i },
  { label: "BRI", regex: /\b(?:bank\s*)?bri\b/i },
  { label: "BNI", regex: /\b(?:bank\s*)?bni\b/i },
  { label: "Mandiri", regex: /\b(?:bank\s*)?mandiri\b/i },
  { label: "BSI", regex: /\b(?:bank\s*)?bsi\b/i },
  { label: "CIMB Niaga", regex: /\bcimb(?:\s*niaga)?\b/i },
  { label: "Permata", regex: /\b(?:bank\s*)?permata\b/i },
  { label: "BTN", regex: /\b(?:bank\s*)?btn\b/i },
  { label: "Danamon", regex: /\bdanamon\b/i },
  { label: "SeaBank", regex: /\bseabank\b/i },
  { label: "Bank Jago", regex: /\b(?:bank\s*)?jago\b/i },
  { label: "Blu by BCA", regex: /\bblu\b/i },
  { label: "DANA", regex: /\bdana\b/i },
  { label: "OVO", regex: /\bovo\b/i },
  { label: "GoPay", regex: /\bgopay\b/i },
  { label: "ShopeePay", regex: /\bshopeepay\b/i },
  { label: "LinkAja", regex: /\blinkaja\b/i },
];

/**
 * Extracts Indonesian phone/WA numbers and bank/e-wallet account numbers
 * purely locally using regex heuristics (no network calls).
 */
export function extractScamEntities(text: string): ExtractedEntities {
  const phones: ExtractedPhone[] = [];
  const seenPhones = new Set<string>();

  // 1. Indonesian mobile / WA numbers: +62 8xx, 628xx, 08xx (9–14 digits total)
  const phoneRegex =
    /(?:^|[^\d])((?:\+?62|0)[\s.-]?8\d{2}[\s.-]?\d{3,4}[\s.-]?\d{3,5})(?!\d)/g;
  let match: RegExpExecArray | null;
  while ((match = phoneRegex.exec(text)) !== null) {
    const raw = match[1].trim();
    const normalized = normalizeIndonesianPhone(raw);
    if (normalized.length < 10 || normalized.length > 14) continue;
    if (seenPhones.has(normalized)) continue;
    seenPhones.add(normalized);
    phones.push({
      raw,
      normalized,
      display: formatPhoneDisplay(normalized),
    });
  }

  // 2. Bank / E-Wallet Account Numbers
  const bankAccounts: ExtractedBankAccount[] = [];
  const seenAccounts = new Set<string>();

  // Pattern A: Explicit bank/e-wallet name followed closely by 8–16 digits
  const bankWithNumRegex =
    /\b((?:bank\s*)?(?:bca|bri|bni|mandiri|bsi|cimb(?:\s*niaga)?|permata|btn|danamon|seabank|jago|mega|ocbc|dana|ovo|gopay|shopeepay|linkaja))\b[\s:./-]*(?:no\.?\s*rek(?:ening)?|rek(?:ening)?|va|virtual\s*account)?[\s:./-]*(\d[\d\s-]{7,18}\d)/gi;

  while ((match = bankWithNumRegex.exec(text)) !== null) {
    const rawBank = match[1].trim();
    const digits = match[2].replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 16) continue;
    // Skip if it's actually a mobile number already captured (except e-wallet numbers if explicitly paired with DANA/OVO/GoPay)
    const isEwallet = /(dana|ovo|gopay|shopeepay|linkaja)/i.test(rawBank);
    if (!isEwallet && seenPhones.has(normalizeIndonesianPhone(digits))) {
      continue;
    }
    const matchedBank =
      BANK_PATTERNS.find((b) => b.regex.test(rawBank))?.label ??
      rawBank.toUpperCase();
    const key = `${matchedBank}:${digits}`;
    if (seenAccounts.has(key)) continue;
    seenAccounts.add(key);
    bankAccounts.push({
      bankLabel: matchedBank,
      accountNumber: digits,
      display: `${matchedBank} · ${digits}`,
    });
  }

  // Pattern B: "rekening / norek / no. rek / tf ke" followed by 8–16 digits
  const rekCueRegex =
    /\b(?:no\.?\s*rek(?:ening)?|norek|rekening(?:\s*tujuan)?|virtual\s*account)\b[\s:./-]*(?:(?:bank\s*)?[a-zA-Z]{2,12}[\s:./-]*)?(\d[\d\s-]{7,18}\d)/gi;

  while ((match = rekCueRegex.exec(text)) !== null) {
    const fullSnippet = match[0];
    const digits = match[1].replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 16) continue;
    if (seenPhones.has(normalizeIndonesianPhone(digits))) continue;

    // Skip if already captured by Pattern A
    const alreadyCaptured = bankAccounts.some(
      (acc) => acc.accountNumber === digits
    );
    if (alreadyCaptured) continue;

    const matchedBank =
      BANK_PATTERNS.find((b) => b.regex.test(fullSnippet))?.label ??
      "Rekening Bank";

    seenAccounts.add(`${matchedBank}:${digits}`);
    bankAccounts.push({
      bankLabel: matchedBank,
      accountNumber: digits,
      display: `${matchedBank} · ${digits}`,
    });
  }

  return { phones, bankAccounts };
}
