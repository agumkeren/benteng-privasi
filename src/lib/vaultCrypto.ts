/**
 * Local-only cryptography built strictly on the browser's Web Crypto API.
 * - PBKDF2 (SHA-256, 210,000 iterations) for key derivation
 * - AES-GCM 256-bit for key wrapping & document encryption
 * Neither the Master Password nor the Recovery Code is ever stored.
 */

const PBKDF2_ITERATIONS = 210_000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

export interface VaultMetaRecord {
  id: "primary";
  version: number;
  createdAt: string;
  saltPassword: Uint8Array;
  ivPassword: Uint8Array;
  wrappedKeyPassword: ArrayBuffer;
  saltRecovery: Uint8Array;
  ivRecovery: Uint8Array;
  wrappedKeyRecovery: ArrayBuffer;
}

export interface VaultDocumentMetadata {
  name: string;
  category: string;
  expiryDate?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface EncryptedVaultDocumentRecord {
  id: string;
  createdAt: string;
  metaIv: Uint8Array;
  metaCiphertext: ArrayBuffer;
  fileIv: Uint8Array;
  fileCiphertext: ArrayBuffer;
}

export interface DecryptedVaultDocument {
  id: string;
  metadata: VaultDocumentMetadata;
}

function getSubtle(): SubtleCrypto {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    throw new Error(
      "Browser Anda tidak mendukung Web Crypto API (pastikan dibuka lewat localhost atau HTTPS)."
    );
  }
  return window.crypto.subtle;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  window.crypto.getRandomValues(bytes);
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy.buffer;
}

export function generateRecoveryCode(): string {
  // Unambiguous characters (no 0/O, 1/I/L)
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(16);
  const chars: string[] = [];
  for (let i = 0; i < 16; i++) {
    chars.push(alphabet[bytes[i] % alphabet.length]);
  }
  return `BP-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars
    .slice(8, 12)
    .join("")}-${chars.slice(12, 16).join("")}`;
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

async function deriveKek(
  secret: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function wrapDekWithSecret(
  rawDek: ArrayBuffer,
  secret: string
): Promise<{
  salt: Uint8Array;
  iv: Uint8Array;
  wrappedKey: ArrayBuffer;
}> {
  const subtle = getSubtle();
  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const kek = await deriveKek(secret, salt);
  const wrappedKey = await subtle.encrypt(
    { name: "AES-GCM", iv },
    kek,
    rawDek
  );
  return { salt, iv, wrappedKey };
}

async function unwrapDekWithSecret(
  wrappedKey: ArrayBuffer,
  salt: Uint8Array,
  iv: Uint8Array,
  secret: string
): Promise<ArrayBuffer> {
  const subtle = getSubtle();
  const kek = await deriveKek(secret, salt);
  return subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    kek,
    wrappedKey
  );
}

async function importDek(rawDek: ArrayBuffer): Promise<CryptoKey> {
  const subtle = getSubtle();
  return subtle.importKey("raw", rawDek, { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function createNewVaultCrypto(masterPassword: string): Promise<{
  meta: VaultMetaRecord;
  recoveryCode: string;
  dek: CryptoKey;
}> {
  const subtle = getSubtle();
  const extractableDek = await subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const rawDek = await subtle.exportKey("raw", extractableDek);

  const recoveryCode = generateRecoveryCode();
  const normalizedRecovery = normalizeRecoveryCode(recoveryCode);

  const passWrap = await wrapDekWithSecret(rawDek, masterPassword);
  const recWrap = await wrapDekWithSecret(rawDek, normalizedRecovery);

  const meta: VaultMetaRecord = {
    id: "primary",
    version: 1,
    createdAt: new Date().toISOString(),
    saltPassword: passWrap.salt,
    ivPassword: passWrap.iv,
    wrappedKeyPassword: passWrap.wrappedKey,
    saltRecovery: recWrap.salt,
    ivRecovery: recWrap.iv,
    wrappedKeyRecovery: recWrap.wrappedKey,
  };

  const nonExtractableDek = await importDek(rawDek);
  return { meta, recoveryCode, dek: nonExtractableDek };
}

export async function unlockVaultWithPassword(
  meta: VaultMetaRecord,
  masterPassword: string
): Promise<CryptoKey> {
  try {
    const rawDek = await unwrapDekWithSecret(
      meta.wrappedKeyPassword,
      meta.saltPassword,
      meta.ivPassword,
      masterPassword
    );
    return importDek(rawDek);
  } catch {
    throw new Error("Master Password salah. Silakan periksa kembali.");
  }
}

export async function resetPasswordWithRecoveryCode(
  meta: VaultMetaRecord,
  recoveryCode: string,
  newMasterPassword: string
): Promise<{ updatedMeta: VaultMetaRecord; dek: CryptoKey }> {
  const normalized = normalizeRecoveryCode(recoveryCode);
  let rawDek: ArrayBuffer;
  try {
    rawDek = await unwrapDekWithSecret(
      meta.wrappedKeyRecovery,
      meta.saltRecovery,
      meta.ivRecovery,
      normalized
    );
  } catch {
    throw new Error("Recovery Code tidak cocok. Pastikan penulisan sudah benar.");
  }

  const newPassWrap = await wrapDekWithSecret(rawDek, newMasterPassword);
  const updatedMeta: VaultMetaRecord = {
    ...meta,
    saltPassword: newPassWrap.salt,
    ivPassword: newPassWrap.iv,
    wrappedKeyPassword: newPassWrap.wrappedKey,
  };

  const dek = await importDek(rawDek);
  return { updatedMeta, dek };
}

export async function encryptDocumentForVault(
  dek: CryptoKey,
  metadata: VaultDocumentMetadata,
  fileBuffer: ArrayBuffer
): Promise<EncryptedVaultDocumentRecord> {
  const subtle = getSubtle();
  const encoder = new TextEncoder();

  const metaIv = randomBytes(IV_LENGTH);
  const metaCiphertext = await subtle.encrypt(
    { name: "AES-GCM", iv: metaIv },
    dek,
    encoder.encode(JSON.stringify(metadata))
  );

  const fileIv = randomBytes(IV_LENGTH);
  const fileCiphertext = await subtle.encrypt(
    { name: "AES-GCM", iv: fileIv },
    dek,
    fileBuffer
  );

  const id =
    typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id,
    createdAt: metadata.createdAt,
    metaIv,
    metaCiphertext,
    fileIv,
    fileCiphertext,
  };
}

export async function decryptDocumentMetadata(
  dek: CryptoKey,
  record: EncryptedVaultDocumentRecord
): Promise<DecryptedVaultDocument> {
  const subtle = getSubtle();
  const decoder = new TextDecoder();
  const plainBuf = await subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(record.metaIv) },
    dek,
    record.metaCiphertext
  );
  const metadata = JSON.parse(decoder.decode(plainBuf)) as VaultDocumentMetadata;
  return { id: record.id, metadata };
}

export async function decryptDocumentFile(
  dek: CryptoKey,
  record: EncryptedVaultDocumentRecord,
  mimeType: string
): Promise<Blob> {
  const subtle = getSubtle();
  const plainFile = await subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(record.fileIv) },
    dek,
    record.fileCiphertext
  );
  return new Blob([plainFile], { type: mimeType });
}
