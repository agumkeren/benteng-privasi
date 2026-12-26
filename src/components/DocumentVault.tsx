"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  FolderUp,
  KeyRound,
  Lock,
  Plus,
  Send,
  Shield,
  ShieldAlert,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import {
  createNewVaultCrypto,
  decryptDocumentFile,
  decryptDocumentMetadata,
  DecryptedVaultDocument,
  encryptDocumentForVault,
  resetPasswordWithRecoveryCode,
  unlockVaultWithPassword,
  VaultMetaRecord,
} from "@/lib/vaultCrypto";
import {
  deleteEncryptedDocument,
  getAllEncryptedDocuments,
  getEncryptedDocumentById,
  getVaultMeta,
  saveEncryptedDocument,
  saveVaultMeta,
  wipeEntireVault,
} from "@/lib/vaultDb";
import {
  exportEncryptedVaultBackup,
  importEncryptedVaultBackup,
} from "@/lib/vaultBackup";
import {
  clearExpiryReminderSummary,
  isExpiryReminderEnabled,
  setExpiryReminderEnabled,
  syncExpiryReminderFromVault,
} from "@/lib/expiryReminder";
import { evaluatePasswordStrength } from "@/lib/passwordStrength";
import {
  formatBytes,
  formatTanggalFile,
  getExpiryStatus,
} from "@/lib/dateUtils";
import { SafeSendPayload } from "./WatermarkTool";
import { useSeniorMode } from "./SeniorModeContext";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const AUTOLOCK_STORAGE_KEY = "benteng-privasi-vault-autolock-min";

const CATEGORIES = [
  "KTP",
  "KK",
  "SIM",
  "Paspor",
  "Ijazah",
  "Polis Asuransi",
  "BPJS / Kesehatan",
  "Lainnya",
];

const AUTOLOCK_OPTIONS = [
  { minutes: 2, label: "2 menit" },
  { minutes: 5, label: "5 menit" },
  { minutes: 10, label: "10 menit" },
  { minutes: 0, label: "Mati" },
];

interface DocumentVaultProps {
  onSafeSendToWatermark: (payload: SafeSendPayload) => void;
}

type VaultView =
  | "loading"
  | "setup"
  | "show-recovery"
  | "locked"
  | "recovery"
  | "unlocked";

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function DocumentVault({ onSafeSendToWatermark }: DocumentVaultProps) {
  const { seniorMode } = useSeniorMode();

  const [view, setView] = useState<VaultView>("loading");
  const [vaultMeta, setVaultMeta] = useState<VaultMetaRecord | null>(null);
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [documents, setDocuments] = useState<DecryptedVaultDocument[]>([]);

  // Auth inputs
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState("");
  const [generatedRecovery, setGeneratedRecovery] = useState<string | null>(
    null
  );
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [confirmedSavedRecovery, setConfirmedSavedRecovery] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);

  // Backup / Restore (.bpvault)
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-Lock timer & Home Expiry Reminder preference
  const [autoLockMinutes, setAutoLockMinutes] = useState<number>(5);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(300);
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(true);
  const lastActivityRef = useRef<number>(Date.now());

  // Add document form
  const [showAddForm, setShowAddForm] = useState(false);
  const [docName, setDocName] = useState("");
  const [docCategory, setDocCategory] = useState("KTP");
  const [docExpiry, setDocExpiry] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docSaving, setDocSaving] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // Filter & Preview modal
  const [filterCategory, setFilterCategory] = useState("Semua");
  const [previewDoc, setPreviewDoc] = useState<{
    name: string;
    mimeType: string;
    url: string;
  } | null>(null);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);

  const passwordStrength = evaluatePasswordStrength(password);

  // Load persisted Auto-Lock & Expiry Reminder preferences
  useEffect(() => {
    setReminderEnabled(isExpiryReminderEnabled());
    try {
      const saved = window.localStorage.getItem(AUTOLOCK_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if ([0, 2, 5, 10].includes(parsed)) {
          setAutoLockMinutes(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadVaultState = useCallback(async () => {
    try {
      const meta = await getVaultMeta();
      setVaultMeta(meta);
      if (!meta) {
        setView("setup");
      } else {
        setView("locked");
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Gagal memuat penyimpanan lokal browser."
      );
      setView("setup");
    }
  }, []);

  useEffect(() => {
    loadVaultState();
  }, [loadVaultState]);

  // Revoke preview URL when modal closes or unmounts
  useEffect(() => {
    return () => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
      }
    };
  }, [previewDoc]);

  const handleLockVault = useCallback(
    (reasonMessage?: string) => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
        setPreviewDoc(null);
      }
      setDek(null);
      setDocuments([]);
      setShowAddForm(false);
      setBackupSuccessMsg(null);
      setStatusNotice(reasonMessage ?? null);
      setView("locked");
    },
    [previewDoc]
  );

  // Auto-Lock activity tracker & wall-clock countdown while vault is unlocked
  useEffect(() => {
    if (view !== "unlocked" || autoLockMinutes <= 0) return;

    const totalSec = autoLockMinutes * 60;
    lastActivityRef.current = Date.now();
    setRemainingSeconds(totalSec);

    const resetActivity = () => {
      lastActivityRef.current = Date.now();
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    for (const ev of events) {
      window.addEventListener(ev, resetActivity, { passive: true });
    }

    const checkTimer = () => {
      const elapsedSec = (Date.now() - lastActivityRef.current) / 1000;
      const left = totalSec - elapsedSec;
      if (left <= 0) {
        handleLockVault(
          `Brankas otomatis dikunci karena tidak aktif selama ${autoLockMinutes} menit untuk menjaga keamanan dokumen Anda.`
        );
      } else {
        setRemainingSeconds(left);
      }
    };

    const intervalId = window.setInterval(checkTimer, 1000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkTimer();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      for (const ev of events) {
        window.removeEventListener(ev, resetActivity);
      }
    };
  }, [view, autoLockMinutes, handleLockVault]);

  const handleChangeAutoLock = (minutes: number) => {
    setAutoLockMinutes(minutes);
    lastActivityRef.current = Date.now();
    setRemainingSeconds(minutes * 60);
    try {
      window.localStorage.setItem(AUTOLOCK_STORAGE_KEY, String(minutes));
    } catch {
      // Ignore storage errors
    }
  };

  const loadDecryptedDocuments = async (activeDek: CryptoKey) => {
    const encryptedRecords = await getAllEncryptedDocuments();
    const decryptedList: DecryptedVaultDocument[] = [];
    for (const rec of encryptedRecords) {
      try {
        const item = await decryptDocumentMetadata(activeDek, rec);
        decryptedList.push(item);
      } catch {
        // Skip unreadable records
      }
    }
    setDocuments(decryptedList);
    syncExpiryReminderFromVault(decryptedList);
  };

  // Setup new vault
  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setStatusNotice(null);

    if (password.length < 8) {
      setAuthError("Master Password minimal 8 karakter agar enkripsi kuat.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Konfirmasi Master Password tidak cocok.");
      return;
    }

    setAuthLoading(true);
    try {
      const { meta, recoveryCode, dek: newDek } =
        await createNewVaultCrypto(password);
      await saveVaultMeta(meta);
      setVaultMeta(meta);
      setDek(newDek);
      setGeneratedRecovery(recoveryCode);
      setConfirmedSavedRecovery(false);
      setPassword("");
      setConfirmPassword("");
      setDocuments([]);
      setView("show-recovery");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Gagal membuat brankas lokal."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Unlock existing vault
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultMeta) return;
    setAuthError(null);
    setStatusNotice(null);
    setAuthLoading(true);
    try {
      const unlockedDek = await unlockVaultWithPassword(vaultMeta, password);
      setDek(unlockedDek);
      await loadDecryptedDocuments(unlockedDek);
      setPassword("");
      lastActivityRef.current = Date.now();
      setView("unlocked");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Gagal membuka brankas."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Recover vault using Recovery Code
  const handleRecoverVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultMeta) return;
    setAuthError(null);
    setStatusNotice(null);

    if (!recoveryCodeInput.trim()) {
      setAuthError("Masukkan Recovery Code yang pernah Anda catat.");
      return;
    }
    if (password.length < 8) {
      setAuthError("Master Password baru minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Konfirmasi Master Password baru tidak cocok.");
      return;
    }

    setAuthLoading(true);
    try {
      const { updatedMeta, dek: recoveredDek } =
        await resetPasswordWithRecoveryCode(
          vaultMeta,
          recoveryCodeInput,
          password
        );
      await saveVaultMeta(updatedMeta);
      setVaultMeta(updatedMeta);
      setDek(recoveredDek);
      await loadDecryptedDocuments(recoveredDek);
      setPassword("");
      setConfirmPassword("");
      setRecoveryCodeInput("");
      lastActivityRef.current = Date.now();
      setView("unlocked");
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Pemulihan brankas gagal."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Export encrypted .bpvault backup
  const handleExportBackup = async () => {
    setBackupBusy(true);
    setBackupSuccessMsg(null);
    setDocError(null);
    try {
      const { blob, docCount } = await exportEncryptedVaultBackup();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `cadangan-brankas-${formatTanggalFile()}.bpvault`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setBackupSuccessMsg(
        `Cadangan terenkripsi (${docCount} dokumen) berhasil diunduh sebagai file .bpvault. Simpan file ini di flashdisk atau Google Drive—isinya tetap terkunci AES-GCM 256-bit.`
      );
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : "Gagal membuat cadangan brankas."
      );
    } finally {
      setBackupBusy(false);
    }
  };

  // Import encrypted .bpvault backup
  const handleImportBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (importInputRef.current) importInputRef.current.value = "";
    if (!file) return;

    if (vaultMeta) {
      const ok = window.confirm(
        "Mengimpor file cadangan (.bpvault) akan mengganti isi brankas lokal di browser ini dengan isi dari file cadangan.\n\nLanjutkan pemulihan cadangan?"
      );
      if (!ok) return;
    }

    setBackupBusy(true);
    setAuthError(null);
    setStatusNotice(null);
    try {
      const { docCount } = await importEncryptedVaultBackup(file);
      const refreshedMeta = await getVaultMeta();
      setVaultMeta(refreshedMeta);
      setDek(null);
      setDocuments([]);
      setPassword("");
      setConfirmPassword("");
      setStatusNotice(
        `Cadangan terenkripsi berhasil dimuat (${docCount} dokumen). Silakan masukkan Master Password (atau gunakan Recovery Code) dari brankas cadangan Anda untuk membukanya.`
      );
      setView("locked");
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Gagal memulihkan file cadangan .bpvault."
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleToggleExpiryReminder = () => {
    const next = !reminderEnabled;
    setReminderEnabled(next);
    setExpiryReminderEnabled(next);
    if (next && view === "unlocked") {
      syncExpiryReminderFromVault(documents);
    }
  };

  // Wipe vault completely
  const handleWipeVault = async () => {
    await wipeEntireVault();
    clearExpiryReminderSummary();
    if (previewDoc?.url) {
      URL.revokeObjectURL(previewDoc.url);
      setPreviewDoc(null);
    }
    setDek(null);
    setVaultMeta(null);
    setDocuments([]);
    setShowWipeConfirm(false);
    setPassword("");
    setConfirmPassword("");
    setRecoveryCodeInput("");
    setAuthError(null);
    setStatusNotice(null);
    setView("setup");
  };

  const handleCopyRecovery = async () => {
    if (!generatedRecovery) return;
    try {
      await navigator.clipboard.writeText(generatedRecovery);
      setCopiedRecovery(true);
      setTimeout(() => setCopiedRecovery(false), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  // Add encrypted document
  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dek) return;
    setDocError(null);

    const trimmedName = docName.trim();
    if (!trimmedName) {
      setDocError("Nama dokumen wajib diisi (misalnya: KTP Pribadi).");
      return;
    }
    if (!docFile) {
      setDocError("Pilih file gambar (JPG/PNG/WebP) atau PDF terlebih dahulu.");
      return;
    }
    if (docFile.size > MAX_FILE_BYTES) {
      setDocError(
        `Ukuran file melebihi batas 5 MB (ukuran file Anda: ${formatBytes(
          docFile.size
        )}).`
      );
      return;
    }

    const allowed =
      docFile.type.startsWith("image/") || docFile.type === "application/pdf";
    if (!allowed) {
      setDocError("Hanya mendukung gambar (JPG, PNG, WebP) atau PDF.");
      return;
    }

    setDocSaving(true);
    try {
      const arrayBuffer = await docFile.arrayBuffer();
      const record = await encryptDocumentForVault(
        dek,
        {
          name: trimmedName,
          category: docCategory,
          expiryDate: docExpiry || undefined,
          fileName: docFile.name,
          mimeType: docFile.type,
          fileSize: docFile.size,
          createdAt: new Date().toISOString(),
        },
        arrayBuffer
      );

      await saveEncryptedDocument(record);
      await loadDecryptedDocuments(dek);

      setDocName("");
      setDocCategory("KTP");
      setDocExpiry("");
      setDocFile(null);
      setShowAddForm(false);
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : "Gagal mengenkripsi & menyimpan file."
      );
    } finally {
      setDocSaving(false);
    }
  };

  // Bridge: Safe Send directly to Watermark (without saving plain file to disk!)
  const handleSafeSendWatermark = async (doc: DecryptedVaultDocument) => {
    if (!dek) return;
    setBusyDocId(doc.id);
    try {
      const encrypted = await getEncryptedDocumentById(doc.id);
      if (!encrypted) return;
      const blob = await decryptDocumentFile(dek, encrypted, doc.metadata.mimeType);
      const objectUrl = URL.createObjectURL(blob);
      onSafeSendToWatermark({
        objectUrl,
        fileName: doc.metadata.fileName,
        docName: doc.metadata.name,
        category: doc.metadata.category,
        timestamp: Date.now(),
      });
    } catch {
      setDocError("Gagal membuka dokumen untuk Auto-Watermark.");
    } finally {
      setBusyDocId(null);
    }
  };

  // View decrypted preview in-memory modal
  const handlePreviewDoc = async (doc: DecryptedVaultDocument) => {
    if (!dek) return;
    setBusyDocId(doc.id);
    try {
      const encrypted = await getEncryptedDocumentById(doc.id);
      if (!encrypted) return;
      const blob = await decryptDocumentFile(dek, encrypted, doc.metadata.mimeType);
      if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
      const url = URL.createObjectURL(blob);
      setPreviewDoc({
        name: doc.metadata.name,
        mimeType: doc.metadata.mimeType,
        url,
      });
    } finally {
      setBusyDocId(null);
    }
  };

  // Download plain original file (with caution confirmation)
  const handleDownloadOriginal = async (doc: DecryptedVaultDocument) => {
    if (!dek) return;
    const ok = window.confirm(
      `Unduh file asli "${doc.metadata.name}" tanpa watermark?\n\nTips aman: Jika ingin mengirim KTP/dokumen ke pihak lain, sebaiknya gunakan tombol "Kirim Aman (Auto-Watermark)".`
    );
    if (!ok) return;

    setBusyDocId(doc.id);
    try {
      const encrypted = await getEncryptedDocumentById(doc.id);
      if (!encrypted) return;
      const blob = await decryptDocumentFile(dek, encrypted, doc.metadata.mimeType);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = doc.metadata.fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDeleteDoc = async (doc: DecryptedVaultDocument) => {
    const ok = window.confirm(
      `Hapus permanen dokumen "${doc.metadata.name}" dari brankas lokal perangkat ini?`
    );
    if (!ok) return;
    await deleteEncryptedDocument(doc.id);
    setDocuments((prev) => {
      const next = prev.filter((item) => item.id !== doc.id);
      syncExpiryReminderFromVault(next);
      return next;
    });
  };

  const filteredDocs =
    filterCategory === "Semua"
      ? documents
      : documents.filter((d) => d.metadata.category === filterCategory);

  const localWarningBanner = (
    <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
      <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
        <strong>Peringatan Penyimpanan Lokal:</strong> Seluruh file brankas
        disimpan terenkripsi (PBKDF2 + AES-GCM 256-bit) di browser perangkat
        ini. <strong>Data dapat hilang jika cache/data browser dihapus</strong>.
        Gunakan tombol <strong>Unduh Cadangan (.bpvault)</strong> secara berkala
        agar dokumen aman saat ganti HP.
      </p>
    </div>
  );

  const renderPasswordStrengthBar = () => {
    if (!password) return null;
    return (
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600 font-medium">
            Kekuatan Master Password:
          </span>
          <span className={`font-bold ${passwordStrength.textColor}`}>
            {passwordStrength.label}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 h-2">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`rounded-full transition-colors ${
                passwordStrength.score >= step
                  ? passwordStrength.barColor
                  : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-slate-500">{passwordStrength.tip}</p>
      </div>
    );
  };

  if (view === "loading") {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-600">
        Memeriksa brankas lokal di browser...
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {/* Hidden shared file input for importing .bpvault */}
      <input
        ref={importInputRef}
        type="file"
        accept=".bpvault,application/json"
        onChange={handleImportBackupFile}
        className="hidden"
        id="bpvault-import-input"
      />

      {localWarningBanner}

      {statusNotice && (
        <div className="rounded-xl bg-teal-50 border border-teal-300 p-3.5 flex items-start justify-between gap-3 text-sm text-teal-950">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <span>{statusNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Tutup pemberitahuan"
            className="text-teal-800 hover:bg-teal-100 rounded-lg p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SETUP FIRST-TIME VAULT */}
      {view === "setup" && (
        <div
          className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Buat Brankas Dokumen Lokal Terenkripsi
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Simpan foto KTP, KK, SIM, atau polis asuransi secara terenkripsi
                (AES-GCM 256-bit) langsung di perangkat ini. Anda akan mendapat{" "}
                <strong>1 Recovery Code</strong> untuk dicatat di kertas.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateVault} className="space-y-4">
            <div>
              <label
                htmlFor="setup-pass"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Buat Master Password (minimal 8 karakter)
              </label>
              <div className="relative">
                <input
                  id="setup-pass"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Gabungan huruf & angka yang mudah Anda ingat"
                  className={`w-full rounded-xl pl-3.5 pr-11 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                    seniorMode
                      ? "border-2 border-slate-900 bg-white"
                      : "border border-slate-300 bg-slate-50"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Tampilkan atau sembunyikan password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  {showPass ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {renderPasswordStrengthBar()}
            </div>

            <div>
              <label
                htmlFor="setup-confirm"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Ulangi Master Password
              </label>
              <input
                id="setup-confirm"
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang Master Password"
                className={`w-full rounded-xl px-3.5 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                  seniorMode
                    ? "border-2 border-slate-900 bg-white"
                    : "border border-slate-300 bg-slate-50"
                }`}
              />
            </div>

            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900 leading-relaxed">
              <strong>Penting:</strong> Karena tidak ada server atau akun cloud,{" "}
              <strong>
                Master Password yang lupa tidak bisa dipulihkan oleh siapa pun
              </strong>{" "}
              kecuali menggunakan Recovery Code yang akan muncul setelah langkah
              ini.
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-sm font-medium text-rose-800">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 transition-colors disabled:opacity-50 ${
                seniorMode
                  ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                  : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
              }`}
            >
              <Shield className="w-5 h-5" />
              {authLoading
                ? "Menyiapkan Enkripsi Lokal..."
                : "Buat Brankas & Tampilkan Recovery Code"}
            </button>
          </form>

          {/* Restore from .bpvault backup option on fresh device */}
          <div className="mt-5 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-slate-900">
                Punya file cadangan brankas (.bpvault)?
              </div>
              <p className="text-xs text-slate-600">
                Pulihkan seluruh dokumen terenkripsi Anda dari HP/browser lama.
              </p>
            </div>
            <label
              htmlFor="bpvault-import-input"
              className={`cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors shrink-0 ${
                seniorMode
                  ? "bg-white text-slate-950 border-2 border-slate-950 hover:bg-slate-100"
                  : "bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200"
              }`}
            >
              <FolderUp className="w-4 h-4" />
              {backupBusy ? "Memuat..." : "Impor Cadangan (.bpvault)"}
            </label>
          </div>
        </div>
      )}

      {/* ONE-TIME RECOVERY CODE DISPLAY */}
      {view === "show-recovery" && generatedRecovery && (
        <div
          className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm space-y-4 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Catat Recovery Code Anda Sekarang!
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Kode ini hanya ditampilkan <strong>satu kali</strong>. Tulis di
                kertas/buku catatan pribadi dan simpan di tempat aman.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 text-teal-300 p-5 text-center space-y-3">
            <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
              Recovery Code Brankas Lokal Anda
            </div>
            <div className="font-mono text-xl sm:text-2xl font-extrabold tracking-wider break-all select-all">
              {generatedRecovery}
            </div>
            <button
              type="button"
              onClick={handleCopyRecovery}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2 transition-colors"
            >
              {copiedRecovery ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  Tersalin ke Clipboard
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Salin Recovery Code
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl bg-rose-50 border border-rose-300 p-4 text-sm text-rose-950 leading-relaxed">
            <strong>Peringatan Tegas:</strong> Jika Anda lupa Master Password{" "}
            <strong>dan</strong> kehilangan Recovery Code ini, seluruh dokumen
            di dalam brankas <strong>tidak dapat dibuka oleh siapa pun</strong>{" "}
            karena enkripsi terjadi 100% di browser Anda.
          </div>

          <label className="flex items-start gap-3 cursor-pointer rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <input
              type="checkbox"
              checked={confirmedSavedRecovery}
              onChange={(e) => setConfirmedSavedRecovery(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-teal-700 shrink-0"
            />
            <span className="text-sm font-medium text-slate-800">
              Saya sudah mencatat Recovery Code di atas secara offline dan
              memahami bahwa password yang lupa tidak dapat dipulihkan siapa pun
              tanpa kode ini.
            </span>
          </label>

          <button
            type="button"
            disabled={!confirmedSavedRecovery}
            onClick={() => {
              setGeneratedRecovery(null);
              lastActivityRef.current = Date.now();
              setView("unlocked");
            }}
            className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3.5 px-5 transition-colors"
          >
            Masuk ke Brankas Sekarang
          </button>
        </div>
      )}

      {/* LOCKED VAULT */}
      {view === "locked" && (
        <div
          className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm space-y-4 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Brankas Dokumen Terkunci
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Masukkan Master Password untuk membuka enkripsi dokumen lokal di
                perangkat ini.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="unlock-pass"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Master Password
              </label>
              <div className="relative">
                <input
                  id="unlock-pass"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan Master Password Anda"
                  className={`w-full rounded-xl pl-3.5 pr-11 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                    seniorMode
                      ? "border-2 border-slate-900 bg-white"
                      : "border border-slate-300 bg-slate-50"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Tampilkan atau sembunyikan password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  {showPass ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-sm font-medium text-rose-800">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading || !password}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 transition-colors disabled:opacity-45 ${
                seniorMode
                  ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                  : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
              }`}
            >
              <Unlock className="w-5 h-5" />
              {authLoading ? "Membuka Enkripsi..." : "Buka Brankas"}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-sm">
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setPassword("");
                setConfirmPassword("");
                setView("recovery");
              }}
              className="font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2"
            >
              Lupa Password? Gunakan Recovery Code
            </button>

            <div className="flex items-center gap-3">
              <label
                htmlFor="bpvault-import-input"
                className="cursor-pointer text-xs font-semibold text-slate-700 hover:text-teal-800 underline underline-offset-2"
              >
                Impor .bpvault
              </label>
              <button
                type="button"
                onClick={() => setShowWipeConfirm((v) => !v)}
                className="text-xs font-semibold text-rose-700 hover:underline"
              >
                Reset Total Brankas
              </button>
            </div>
          </div>

          {showWipeConfirm && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 p-4 space-y-3">
              <p className="text-xs sm:text-sm text-rose-950">
                <strong>Hapus Seluruh Isi Brankas?</strong> Tindakan ini akan
                menghapus semua dokumen terenkripsi di browser ini agar Anda
                bisa membuat brankas baru dari awal. Tidak bisa dibatalkan.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleWipeVault}
                  className="rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold px-3.5 py-2"
                >
                  Ya, Hapus &amp; Mulai Ulang
                </button>
                <button
                  type="button"
                  onClick={() => setShowWipeConfirm(false)}
                  className="rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold px-3.5 py-2"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RECOVERY CODE RESET FLOW */}
      {view === "recovery" && (
        <div
          className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm space-y-4 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Pulihkan Brankas dengan Recovery Code
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Masukkan Recovery Code offline Anda untuk membuat Master
                Password baru tanpa kehilangan dokumen tersimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setView("locked");
              }}
              className="text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              Kembali
            </button>
          </div>

          <form onSubmit={handleRecoverVault} className="space-y-4">
            <div>
              <label
                htmlFor="rec-code"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Recovery Code (format BP-XXXX-XXXX-XXXX-XXXX)
              </label>
              <input
                id="rec-code"
                type="text"
                value={recoveryCodeInput}
                onChange={(e) => setRecoveryCodeInput(e.target.value)}
                placeholder="BP-XXXX-XXXX-XXXX-XXXX"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="rec-pass"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Master Password Baru (minimal 8 karakter)
              </label>
              <input
                id="rec-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan Master Password baru"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              {renderPasswordStrengthBar()}
            </div>

            <div>
              <label
                htmlFor="rec-confirm"
                className="block text-sm font-semibold text-slate-800 mb-1"
              >
                Ulangi Master Password Baru
              </label>
              <input
                id="rec-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang Master Password baru"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 text-sm font-medium text-rose-800">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold py-3.5 px-5 transition-colors disabled:opacity-50"
            >
              {authLoading
                ? "Memulihkan Kunci Enkripsi..."
                : "Pulihkan & Buka Brankas"}
            </button>
          </form>
        </div>
      )}

      {/* UNLOCKED VAULT DASHBOARD */}
      {view === "unlocked" && (
        <div className="space-y-4">
          {/* Vault Header Bar + Auto-Lock Control */}
          <div
            className={`rounded-2xl bg-white p-5 shadow-sm ${
              seniorMode
                ? "border-2 border-slate-900"
                : "border border-slate-200"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    <Unlock className="w-3.5 h-3.5" />
                    Brankas Terbuka · AES-GCM 256-bit
                  </span>
                  {autoLockMinutes > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                      <Clock className="w-3.5 h-3.5 text-teal-700" />
                      Kunci otomatis: {formatCountdown(remainingSeconds)}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Dokumen Tersimpan ({documents.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm((v) => !v);
                    setDocError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-bold text-sm transition-colors ${
                    seniorMode
                      ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                      : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  {showAddForm ? "Tutup Form" : "Simpan Dokumen"}
                </button>
                <button
                  type="button"
                  onClick={() => handleLockVault()}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-semibold text-sm transition-colors ${
                    seniorMode
                      ? "bg-white text-slate-950 border-2 border-slate-950 hover:bg-slate-100"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300"
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  Kunci Brankas
                </button>
              </div>
            </div>

            {/* Auto-Lock & Encrypted Backup Strip */}
            <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Auto-Lock selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-teal-700" />
                  Auto-Lock:
                </span>
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                  {AUTOLOCK_OPTIONS.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => handleChangeAutoLock(opt.minutes)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                        autoLockMinutes === opt.minutes
                          ? "bg-teal-700 text-white shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Backup & Restore Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={backupBusy}
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold text-xs px-3.5 py-2 transition-colors disabled:opacity-50"
                >
                  <Archive className="w-4 h-4 text-indigo-700" />
                  {backupBusy ? "Menyiapkan..." : "Unduh Cadangan (.bpvault)"}
                </button>
                <label
                  htmlFor="bpvault-import-input"
                  className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs px-3 py-2 transition-colors"
                >
                  <FolderUp className="w-4 h-4" />
                  Impor .bpvault
                </label>
              </div>
            </div>

            {backupSuccessMsg && (
              <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{backupSuccessMsg}</span>
              </div>
            )}

            {/* Add Document Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddDocument}
                className="mt-5 pt-5 border-t border-slate-200 space-y-4"
              >
                <h3 className="font-bold text-slate-900">
                  Tambah Dokumen Baru (Terenkripsi Lokal)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="doc-name"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      Nama Dokumen *
                    </label>
                    <input
                      id="doc-name"
                      type="text"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="Mis. KTP Pribadi, KK, SIM A, Polis Asuransi"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="doc-cat"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      Kategori
                    </label>
                    <select
                      id="doc-cat"
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="doc-expiry"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      Tanggal Kedaluwarsa (Opsional)
                    </label>
                    <input
                      id="doc-expiry"
                      type="date"
                      value={docExpiry}
                      onChange={(e) => setDocExpiry(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="doc-file"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      File Gambar / PDF (Maks. 5 MB) *
                    </label>
                    <input
                      id="doc-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-700 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-teal-800"
                    />
                  </div>
                </div>

                {docFile && (
                  <div className="text-xs text-slate-600">
                    File dipilih: <strong>{docFile.name}</strong> (
                    {formatBytes(docFile.size)})
                  </div>
                )}

                {docError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
                    {docError}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={docSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm px-5 py-3 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    {docSaving
                      ? "Mengenkripsi & Menyimpan..."
                      : "Enkripsi & Simpan ke Brankas"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-sm px-4 py-3"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Category Filter Pills */}
          {documents.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {["Semua", ...CATEGORIES].map((cat) => {
                const count =
                  cat === "Semua"
                    ? documents.length
                    : documents.filter((d) => d.metadata.category === cat)
                        .length;
                if (cat !== "Semua" && count === 0) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      filterCategory === cat
                        ? "bg-teal-700 text-white"
                        : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Document Cards */}
          {filteredDocs.length === 0 ? (
            <div
              className={`rounded-2xl bg-white p-8 text-center ${
                seniorMode
                  ? "border-2 border-slate-900"
                  : "border border-slate-200"
              }`}
            >
              <Shield className="w-12 h-12 text-teal-600/40 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900">
                Brankas Masih Kosong
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Klik tombol <strong>Simpan Dokumen</strong> untuk menyimpan foto
                KTP, KK, SIM, atau PDF penting secara terenkripsi. Dokumen
                gambar bisa langsung dikirim aman dengan fitur{" "}
                <strong>Auto-Watermark &amp; Sensor</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredDocs.map((doc) => {
                const isImage = doc.metadata.mimeType.startsWith("image/");
                const expiry = getExpiryStatus(doc.metadata.expiryDate);
                const isBusy = busyDocId === doc.id;

                return (
                  <div
                    key={doc.id}
                    className={`rounded-2xl bg-white p-4 sm:p-5 shadow-sm ${
                      seniorMode
                        ? "border-2 border-slate-900"
                        : "border border-slate-200"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isImage
                              ? "bg-teal-50 text-teal-700 border border-teal-200"
                              : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                          }`}
                        >
                          {isImage ? (
                            <FileImage className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-slate-900">
                              {doc.metadata.name}
                            </h3>
                            <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                              {doc.metadata.category}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                            <span>{doc.metadata.fileName}</span>
                            <span>·</span>
                            <span>{formatBytes(doc.metadata.fileSize)}</span>
                            <span>·</span>
                            <span className="text-emerald-700 font-semibold">
                              Terenkripsi Lokal
                            </span>
                          </div>

                          {expiry && (
                            <div
                              className={`inline-flex items-center gap-1 text-xs font-semibold mt-2 px-2.5 py-0.5 rounded-full ${
                                expiry.tone === "danger"
                                  ? "bg-rose-100 text-rose-800"
                                  : expiry.tone === "warning"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              {expiry.label}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Primary Bridge Action + Secondary Buttons */}
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        {isImage && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSafeSendWatermark(doc)}
                            className={`inline-flex items-center gap-1.5 rounded-xl font-bold text-xs sm:text-sm px-3.5 py-2.5 transition-colors disabled:opacity-50 ${
                              seniorMode
                                ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                                : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
                            }`}
                          >
                            <Send className="w-4 h-4" />
                            Kirim Aman (Auto-Watermark)
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handlePreviewDoc(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs px-3 py-2.5"
                        >
                          <Eye className="w-4 h-4" />
                          Lihat
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDownloadOriginal(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs px-3 py-2.5"
                        >
                          <Download className="w-4 h-4" />
                          Asli
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteDoc(doc)}
                          aria-label={`Hapus ${doc.metadata.name}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs px-3 py-2.5"
                        >
                          <Trash2 className="w-4 h-4" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Security footer + Home Expiry Reminder Toggle inside unlocked vault */}
          <div className="rounded-xl bg-slate-100 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
              File cadangan <code className="font-mono font-semibold">.bpvault</code> hanya berisi data terenkripsi (ciphertext) tanpa password Anda.
            </span>
            <button
              type="button"
              onClick={handleToggleExpiryReminder}
              className={`rounded-lg px-2.5 py-1 font-bold border transition-colors ${
                reminderEnabled
                  ? "bg-teal-50 text-teal-900 border-teal-200"
                  : "bg-white text-slate-600 border-slate-300"
              }`}
            >
              Pengingat Kedaluwarsa di Beranda: {reminderEnabled ? "Aktif" : "Mati"}
            </button>
          </div>
        </div>
      )}

      {/* IN-MEMORY PREVIEW MODAL */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <div className="font-bold text-slate-900 truncate pr-4">
                Pratinjau Aman: {previewDoc.name}
              </div>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewDoc.url);
                  setPreviewDoc(null);
                }}
                className="rounded-lg p-1.5 hover:bg-slate-100 text-slate-700"
                aria-label="Tutup pratinjau"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-auto bg-slate-100 flex-1 flex items-center justify-center">
              {previewDoc.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDoc.url}
                  alt={previewDoc.name}
                  className="max-w-full max-h-[70vh] rounded-lg shadow"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.name}
                  className="w-full h-[70vh] rounded-lg bg-white border border-slate-200"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
