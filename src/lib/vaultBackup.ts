import {
  EncryptedVaultDocumentRecord,
  VaultMetaRecord,
} from "./vaultCrypto";
import {
  getAllEncryptedDocuments,
  getVaultMeta,
  restoreVaultFromBackup,
} from "./vaultDb";

interface SerializedVaultMeta {
  id: "primary";
  version: number;
  createdAt: string;
  saltPassword: string;
  ivPassword: string;
  wrappedKeyPassword: string;
  saltRecovery: string;
  ivRecovery: string;
  wrappedKeyRecovery: string;
}

interface SerializedEncryptedDoc {
  id: string;
  createdAt: string;
  metaIv: string;
  metaCiphertext: string;
  fileIv: string;
  fileCiphertext: string;
}

export interface VaultBackupPayload {
  format: "benteng-privasi-vault-backup";
  version: 1;
  exportedAt: string;
  docCount: number;
  meta: SerializedVaultMeta;
  documents: SerializedEncryptedDoc[];
}

/**
 * Chunked Base64 encoder that safely handles multi-megabyte Uint8Arrays
 * without triggering call-stack overflow.
 */
function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(""));
}

function bufferToBase64(buffer: ArrayBuffer): string {
  return bytesToBase64(new Uint8Array(buffer));
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function base64ToBuffer(base64: string): ArrayBuffer {
  return base64ToBytes(base64).buffer;
}

/**
 * Exports ONLY encrypted ciphertext + PBKDF2 salts/IVs from IndexedDB.
 * Plaintext files, Master Password, and Recovery Code are NEVER included.
 */
export async function exportEncryptedVaultBackup(): Promise<{
  blob: Blob;
  docCount: number;
  exportedAt: string;
}> {
  const meta = await getVaultMeta();
  if (!meta) {
    throw new Error("Brankas belum dibuat, tidak ada data untuk dicadangkan.");
  }
  const docs = await getAllEncryptedDocuments();
  const exportedAt = new Date().toISOString();

  const payload: VaultBackupPayload = {
    format: "benteng-privasi-vault-backup",
    version: 1,
    exportedAt,
    docCount: docs.length,
    meta: {
      id: "primary",
      version: meta.version,
      createdAt: meta.createdAt,
      saltPassword: bytesToBase64(new Uint8Array(meta.saltPassword)),
      ivPassword: bytesToBase64(new Uint8Array(meta.ivPassword)),
      wrappedKeyPassword: bufferToBase64(meta.wrappedKeyPassword),
      saltRecovery: bytesToBase64(new Uint8Array(meta.saltRecovery)),
      ivRecovery: bytesToBase64(new Uint8Array(meta.ivRecovery)),
      wrappedKeyRecovery: bufferToBase64(meta.wrappedKeyRecovery),
    },
    documents: docs.map((doc) => ({
      id: doc.id,
      createdAt: doc.createdAt,
      metaIv: bytesToBase64(new Uint8Array(doc.metaIv)),
      metaCiphertext: bufferToBase64(doc.metaCiphertext),
      fileIv: bytesToBase64(new Uint8Array(doc.fileIv)),
      fileCiphertext: bufferToBase64(doc.fileCiphertext),
    })),
  };

  const json = JSON.stringify(payload);
  const blob = new Blob([json], { type: "application/json" });
  return { blob, docCount: docs.length, exportedAt };
}

/**
 * Validates and imports a .bpvault encrypted backup into local IndexedDB.
 * After import, the user must unlock it with the original Master Password or Recovery Code.
 */
export async function importEncryptedVaultBackup(file: File): Promise<{
  docCount: number;
  exportedAt: string;
}> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      "File tidak valid. Pastikan Anda memilih file cadangan .bpvault asli dari Benteng Privasi."
    );
  }

  const data = parsed as Partial<VaultBackupPayload>;
  if (
    !data ||
    data.format !== "benteng-privasi-vault-backup" ||
    data.version !== 1 ||
    !data.meta ||
    !Array.isArray(data.documents)
  ) {
    throw new Error(
      "Format file cadangan tidak dikenali atau sudah rusak. Gunakan file .bpvault versi 1."
    );
  }

  const m = data.meta;
  if (
    !m.saltPassword ||
    !m.ivPassword ||
    !m.wrappedKeyPassword ||
    !m.saltRecovery ||
    !m.ivRecovery ||
    !m.wrappedKeyRecovery
  ) {
    throw new Error("Data kunci enkripsi pada file cadangan tidak lengkap.");
  }

  const restoredMeta: VaultMetaRecord = {
    id: "primary",
    version: m.version || 1,
    createdAt: m.createdAt || new Date().toISOString(),
    saltPassword: base64ToBytes(m.saltPassword),
    ivPassword: base64ToBytes(m.ivPassword),
    wrappedKeyPassword: base64ToBuffer(m.wrappedKeyPassword),
    saltRecovery: base64ToBytes(m.saltRecovery),
    ivRecovery: base64ToBytes(m.ivRecovery),
    wrappedKeyRecovery: base64ToBuffer(m.wrappedKeyRecovery),
  };

  const restoredDocs: EncryptedVaultDocumentRecord[] = data.documents.map(
    (doc) => {
      if (
        !doc.id ||
        !doc.metaIv ||
        !doc.metaCiphertext ||
        !doc.fileIv ||
        !doc.fileCiphertext
      ) {
        throw new Error("Sebagian data dokumen terenkripsi rusak atau tidak lengkap.");
      }
      return {
        id: doc.id,
        createdAt: doc.createdAt || new Date().toISOString(),
        metaIv: base64ToBytes(doc.metaIv),
        metaCiphertext: base64ToBuffer(doc.metaCiphertext),
        fileIv: base64ToBytes(doc.fileIv),
        fileCiphertext: base64ToBuffer(doc.fileCiphertext),
      };
    }
  );

  await restoreVaultFromBackup(restoredMeta, restoredDocs);
  return {
    docCount: restoredDocs.length,
    exportedAt: data.exportedAt || "",
  };
}
