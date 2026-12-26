import { RiskLevel, ScamAnalysisResult } from "./scamAnalyzer";

export interface ScamHistoryEntry {
  id: string;
  checkedAt: string;
  snippet: string;
  rawText: string;
  score: number;
  level: RiskLevel;
  topReason: string;
}

const HISTORY_KEY = "benteng-privasi-scam-history-v1";
const HISTORY_ENABLED_KEY = "benteng-privasi-scam-history-enabled";
const MAX_HISTORY_ITEMS = 10;

export function isScamHistoryEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = window.localStorage.getItem(HISTORY_ENABLED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function setScamHistoryEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_ENABLED_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
}

export function loadScamHistory(): ScamHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScamHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addScamHistoryEntry(
  rawText: string,
  result: ScamAnalysisResult
): ScamHistoryEntry[] {
  const existing = loadScamHistory();
  const normalized = rawText.trim();
  if (!normalized) return existing;

  // Deduplicate identical recent text so history stays neat
  const filtered = existing.filter((item) => item.rawText !== normalized);

  const entry: ScamHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    checkedAt: new Date().toISOString(),
    snippet:
      normalized.length > 90 ? `${normalized.slice(0, 90)}…` : normalized,
    rawText: normalized,
    score: result.score,
    level: result.level,
    topReason:
      result.indicators[0]?.title || "Tidak ditemukan pola mencolok",
  };

  const next = [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function removeScamHistoryEntry(id: string): ScamHistoryEntry[] {
  const next = loadScamHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearScamHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors
  }
}
