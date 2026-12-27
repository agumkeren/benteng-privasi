"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BellRing,
  FileCheck2,
  Glasses,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSeniorMode } from "./SeniorModeContext";
import { ReportPrefillPayload, ScamChecker } from "./ScamChecker";
import { SafeSendPayload, WatermarkTool } from "./WatermarkTool";
import { DocumentVault } from "./DocumentVault";
import { ReportAssistant } from "./ReportAssistant";
import { AntiScamQuiz } from "./AntiScamQuiz";
import { PwaInstallBar } from "./PwaInstallBar";
import { PrivacyAndShareModal } from "./PrivacyAndShareModal";
import {
  EXPIRY_REMINDER_EVENT,
  loadExpiryReminderSummary,
  VaultExpiryReminderSummary,
} from "@/lib/expiryReminder";

type TabId = "scam" | "watermark" | "vault" | "report" | "quiz";

interface NavItem {
  id: TabId;
  shortLabel: string;
  seniorLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "scam",
    shortLabel: "Cek Scam",
    seniorLabel: "1. Cek Pesan & QRIS",
    desc: "Deteksi pesan/link, QRIS & Kartu WA",
    icon: ShieldAlert,
  },
  {
    id: "watermark",
    shortLabel: "Watermark",
    seniorLabel: "2. Watermark KTP",
    desc: "Tanda air & sensor KTP 100% lokal",
    icon: ImageIcon,
  },
  {
    id: "vault",
    shortLabel: "Brankas",
    seniorLabel: "3. Brankas Dokumen",
    desc: "Simpan dokumen terenkripsi lokal",
    icon: Lock,
  },
  {
    id: "report",
    shortLabel: "Lapor",
    seniorLabel: "4. Bukti & Lapor",
    desc: "Kronologi & tautan resmi Komdigi",
    icon: FileCheck2,
  },
  {
    id: "quiz",
    shortLabel: "Latihan",
    seniorLabel: "5. Latihan Anti-Tipu",
    desc: "Kuis 6 kasus nyata untuk keluarga",
    icon: GraduationCap,
  },
];

export function BentengPrivasiApp() {
  const { seniorMode, toggleSeniorMode } = useSeniorMode();
  const [activeTab, setActiveTab] = useState<TabId>("scam");
  const [safeSendPayload, setSafeSendPayload] =
    useState<SafeSendPayload | null>(null);
  const [reportPrefill, setReportPrefill] =
    useState<ReportPrefillPayload | null>(null);
  const [expiryReminder, setExpiryReminder] =
    useState<VaultExpiryReminderSummary | null>(null);
  const [dismissedReminder, setDismissedReminder] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const prevObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const syncReminder = () => {
      setExpiryReminder(loadExpiryReminderSummary());
    };
    syncReminder();
    window.addEventListener(EXPIRY_REMINDER_EVENT, syncReminder);
    return () => {
      window.removeEventListener(EXPIRY_REMINDER_EVENT, syncReminder);
      if (prevObjectUrlRef.current) {
        URL.revokeObjectURL(prevObjectUrlRef.current);
      }
    };
  }, []);

  const handleSafeSendToWatermark = (payload: SafeSendPayload) => {
    if (prevObjectUrlRef.current) {
      URL.revokeObjectURL(prevObjectUrlRef.current);
    }
    prevObjectUrlRef.current = payload.objectUrl;
    setSafeSendPayload(payload);
    setActiveTab("watermark");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleClearIncomingWatermark = () => {
    if (prevObjectUrlRef.current) {
      URL.revokeObjectURL(prevObjectUrlRef.current);
      prevObjectUrlRef.current = null;
    }
    setSafeSendPayload(null);
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalExpiringDocs =
    (expiryReminder?.expiredCount ?? 0) +
    (expiryReminder?.expiringSoonCount ?? 0);

  return (
    <div
      className={`min-h-screen flex flex-col ${
        seniorMode ? "bg-white pb-10" : "bg-slate-50 pb-24 sm:pb-10"
      }`}
    >
      {/* Sticky Top Header */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md ${
          seniorMode
            ? "bg-white border-b-2 border-slate-950"
            : "bg-white/95 border-b border-slate-200"
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                seniorMode
                  ? "bg-slate-950 text-white"
                  : "bg-teal-700 text-white shadow-sm"
              }`}
            >
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg text-slate-900 leading-tight truncate">
                Benteng Privasi
              </h1>
              {!seniorMode && (
                <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                  Perisai Anti-Penipuan &amp; Brankas Lokal
                </p>
              )}
            </div>
          </div>

          {/* Mode Orang Tua Toggle */}
          <button
            type="button"
            onClick={toggleSeniorMode}
            aria-pressed={seniorMode}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-all shrink-0 ${
              seniorMode
                ? "bg-slate-950 text-amber-300 border-2 border-slate-950 shadow"
                : "bg-slate-100 hover:bg-teal-50 text-slate-800 border border-slate-300"
            }`}
          >
            <Glasses className="w-4 h-4 shrink-0" />
            <span>Mode Orang Tua{seniorMode ? ": AKTIF" : ""}</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-4 sm:pt-6 space-y-5">
        {/* Zero-Upload Trust Badge Banner */}
        <div
          className={`rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            seniorMode
              ? "bg-emerald-50 border-2 border-slate-950"
              : "bg-gradient-to-r from-teal-800 to-teal-700 text-white shadow-sm"
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                seniorMode
                  ? "bg-emerald-700 text-white"
                  : "bg-white/15 text-teal-100"
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div
                className={`text-xs sm:text-sm font-extrabold tracking-tight ${
                  seniorMode ? "text-slate-950" : "text-white"
                }`}
              >
                Zero-Upload · Tidak Meminta Akses Kontak/SMS/Mikrofon
              </div>
              {!seniorMode && (
                <p className="text-xs text-teal-100 mt-0.5">
                  Semua pemeriksaan pesan/QRIS, watermark KTP, latihan keluarga,
                  dan brankas terenkripsi berjalan 100% lokal di browser Anda.
                </p>
              )}
            </div>
          </div>

          <div className="self-start sm:self-center shrink-0 flex flex-wrap items-center gap-2">
            <PwaInstallBar seniorMode={seniorMode} />
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                seniorMode
                  ? "bg-white text-slate-950 hover:bg-slate-100 border-2 border-slate-950"
                  : "bg-white/15 hover:bg-white/25 border border-white/30 text-white"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Privasi &amp; Bagikan WA
            </button>
          </div>
        </div>

        {/* Privacy-Safe Vault Document Expiry Reminder Banner */}
        {!dismissedReminder && expiryReminder && totalExpiringDocs > 0 && (
          <div
            className={`rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
              expiryReminder.expiredCount > 0
                ? "bg-rose-50 border border-rose-300 text-rose-950"
                : "bg-amber-50 border border-amber-300 text-amber-950"
            }`}
          >
            <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
              <BellRing
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  expiryReminder.expiredCount > 0
                    ? "text-rose-700"
                    : "text-amber-700"
                }`}
              />
              <div className="text-xs sm:text-sm leading-snug">
                <strong>Pengingat Masa Berlaku Dokumen:</strong>{" "}
                {expiryReminder.expiredCount > 0
                  ? `${expiryReminder.expiredCount} dokumen sudah kedaluwarsa`
                  : ""}
                {expiryReminder.expiredCount > 0 &&
                expiryReminder.expiringSoonCount > 0
                  ? " dan "
                  : ""}
                {expiryReminder.expiringSoonCount > 0
                  ? `${expiryReminder.expiringSoonCount} dokumen akan kedaluwarsa dalam ≤ 30 hari`
                  : ""}
                {expiryReminder.categories.length > 0
                  ? ` (${expiryReminder.categories.join(", ")})`
                  : ""}
                .
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeTab !== "vault" && (
                <button
                  type="button"
                  onClick={() => handleSelectTab("vault")}
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3 py-1.5"
                >
                  Cek di Brankas
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedReminder(true)}
                aria-label="Tutup pengingat sementara"
                className="p-1 rounded-lg hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Navigation: Simplified Large Cards in Mode Orang Tua vs Clean 5-Tab Bar in Normal Mode */}
        {seniorMode ? (
          <nav
            aria-label="Menu Utama Mode Orang Tua"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex items-center gap-3.5 rounded-2xl p-4 text-left border-2 transition-all ${
                    isActive
                      ? "bg-slate-950 text-white border-slate-950 shadow-md"
                      : "bg-slate-50 text-slate-950 border-slate-900 hover:bg-teal-50"
                  }`}
                >
                  <Icon
                    className={`w-7 h-7 shrink-0 ${
                      isActive ? "text-amber-300" : "text-teal-800"
                    }`}
                  />
                  <span className="font-extrabold text-base leading-snug">
                    {item.seniorLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Menu Utama"
            className="hidden sm:grid grid-cols-5 gap-2.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex flex-col items-start rounded-2xl p-3.5 text-left border transition-all ${
                    isActive
                      ? "bg-white border-teal-600 ring-2 ring-teal-600/20 shadow-sm"
                      : "bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 w-full">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-teal-700 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`font-bold text-sm truncate ${
                        isActive ? "text-teal-900" : "text-slate-800"
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 mt-2 line-clamp-1">
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Active Feature Views */}
        <div>
          <div className={activeTab === "scam" ? "block" : "hidden"}>
            <ScamChecker
              onGoToReport={(prefill) => {
                if (prefill) setReportPrefill(prefill);
                handleSelectTab("report");
              }}
            />
          </div>
          <div className={activeTab === "watermark" ? "block" : "hidden"}>
            <WatermarkTool
              incomingFromVault={safeSendPayload}
              onClearIncoming={handleClearIncomingWatermark}
            />
          </div>
          <div className={activeTab === "vault" ? "block" : "hidden"}>
            <DocumentVault onSafeSendToWatermark={handleSafeSendToWatermark} />
          </div>
          <div className={activeTab === "report" ? "block" : "hidden"}>
            <ReportAssistant prefill={reportPrefill} />
          </div>
          <div className={activeTab === "quiz" ? "block" : "hidden"}>
            <AntiScamQuiz />
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-4 pb-6 text-center text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-slate-600">
            Benteng Privasi (Versi 3.5 · Siap Rilis Keluarga) — Berjalan 100%
            Lokal di Browser Anda
          </p>
          <p>
            Tanpa server backend · Tanpa pelacakan · Tanpa mengunggah dokumen
            atau pesan ke mana pun.
          </p>
        </footer>
      </main>

      <PrivacyAndShareModal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      {/* Mobile Bottom Navigation Bar (Normal Mode Only; hidden in Mode Orang Tua) */}
      {!seniorMode && (
        <nav
          aria-label="Navigasi Bawah"
          className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
        >
          <div className="grid grid-cols-5 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex flex-col items-center justify-center rounded-xl py-2 px-1 transition-colors ${
                    isActive
                      ? "bg-teal-50 text-teal-800 font-bold"
                      : "text-slate-600 hover:bg-slate-50 font-medium"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mb-0.5 ${
                      isActive ? "text-teal-700" : "text-slate-500"
                    }`}
                  />
                  <span className="text-[10px] leading-tight truncate max-w-full">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
