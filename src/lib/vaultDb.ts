import {
  EncryptedVaultDocumentRecord,
  VaultMetaRecord,
} from "./vaultCrypto";

const DB_NAME = "benteng-privasi-vault-v1";
const DB_VERSION = 1;
const STORE_META = "vault_meta";
const STORE_DOCS = "documents";

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("Browser tidak mendukung IndexedDB untuk penyimpanan lokal."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Gagal membuka IndexedDB lokal."));
  });
}

export async function getVaultMeta(): Promise<VaultMetaRecord | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readonly");
    const store = tx.objectStore(STORE_META);
    const req = store.get("primary");
    req.onsuccess = () => resolve((req.result as VaultMetaRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultMeta(meta: VaultMetaRecord): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readwrite");
    tx.objectStore(STORE_META).put(meta);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveEncryptedDocument(
  doc: EncryptedVaultDocumentRecord
): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, "readwrite");
    tx.objectStore(STORE_DOCS).put(doc);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllEncryptedDocuments(): Promise<
  EncryptedVaultDocumentRecord[]
> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, "readonly");
    const req = tx.objectStore(STORE_DOCS).getAll();
    req.onsuccess = () => {
      const items = (req.result as EncryptedVaultDocumentRecord[]) ?? [];
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getEncryptedDocumentById(
  id: string
): Promise<EncryptedVaultDocumentRecord | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, "readonly");
    const req = tx.objectStore(STORE_DOCS).get(id);
    req.onsuccess = () =>
      resolve((req.result as EncryptedVaultDocumentRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteEncryptedDocument(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, "readwrite");
    tx.objectStore(STORE_DOCS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function wipeEntireVault(): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_DOCS], "readwrite");
    tx.objectStore(STORE_META).clear();
    tx.objectStore(STORE_DOCS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function restoreVaultFromBackup(
  meta: VaultMetaRecord,
  docs: EncryptedVaultDocumentRecord[]
): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_META, STORE_DOCS], "readwrite");
    const metaStore = tx.objectStore(STORE_META);
    const docsStore = tx.objectStore(STORE_DOCS);

    metaStore.clear();
    docsStore.clear();

    metaStore.put(meta);
    for (const doc of docs) {
      docsStore.put(doc);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
