import { DecryptedVaultDocument } from "./vaultCrypto";

/**
 * Privacy-safe, non-identifying document expiry reminder summary.
 * Stores ONLY generic categories and counts (NO personal names, NO numbers, NO file contents).
 */
export interface VaultExpiryReminderSummary {
  expiredCount: number;
  expiringSoonCount: number;
  nearestDays: number | null;
  categories: string[];
  updatedAt: string;
}

const REMINDER_STORAGE_KEY = "benteng-privasi-expiry-summary-v1";
const REMINDER_ENABLED_KEY = "benteng-privasi-expiry-reminder-enabled";
export const EXPIRY_REMINDER_EVENT = "benteng-privasi-expiry-updated";

export function isExpiryReminderEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = window.localStorage.getItem(REMINDER_ENABLED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function setExpiryReminderEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      REMINDER_ENABLED_KEY,
      enabled ? "true" : "false"
    );
    if (!enabled) {
      window.localStorage.removeItem(REMINDER_STORAGE_KEY);
    }
    window.dispatchEvent(new Event(EXPIRY_REMINDER_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function loadExpiryReminderSummary(): VaultExpiryReminderSummary | null {
  if (typeof window === "undefined") return null;
  if (!isExpiryReminderEnabled()) return null;
  try {
    const raw = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VaultExpiryReminderSummary;
    if (
      typeof parsed.expiredCount !== "number" ||
      typeof parsed.expiringSoonCount !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearExpiryReminderSummary(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(REMINDER_STORAGE_KEY);
    window.dispatchEvent(new Event(EXPIRY_REMINDER_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function syncExpiryReminderFromVault(
  documents: DecryptedVaultDocument[]
): VaultExpiryReminderSummary | null {
  if (typeof window === "undefined") return null;
  if (!isExpiryReminderEnabled()) {
    clearExpiryReminderSummary();
    return null;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let expiredCount = 0;
  let expiringSoonCount = 0;
  let nearestDays: number | null = null;
  const affectedCategories = new Set<string>();

  for (const doc of documents) {
    const exp = doc.metadata.expiryDate;
    if (!exp) continue;
    const parsed = new Date(`${exp}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) continue;

    const diffDays = Math.ceil(
      (parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays <= 0) {
      expiredCount += 1;
      affectedCategories.add(doc.metadata.category);
      if (nearestDays === null || diffDays < nearestDays) {
        nearestDays = diffDays;
      }
    } else if (diffDays <= 30) {
      expiringSoonCount += 1;
      affectedCategories.add(doc.metadata.category);
      if (nearestDays === null || diffDays < nearestDays) {
        nearestDays = diffDays;
      }
    }
  }

  const summary: VaultExpiryReminderSummary = {
    expiredCount,
    expiringSoonCount,
    nearestDays,
    categories: Array.from(affectedCategories),
    updatedAt: new Date().toISOString(),
  };

  try {
    if (expiredCount === 0 && expiringSoonCount === 0) {
      window.localStorage.removeItem(REMINDER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        REMINDER_STORAGE_KEY,
        JSON.stringify(summary)
      );
    }
    window.dispatchEvent(new Event(EXPIRY_REMINDER_EVENT));
  } catch {
    // Ignore storage errors
  }

  return summary;
}
