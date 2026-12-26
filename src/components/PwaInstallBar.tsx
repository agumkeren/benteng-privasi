"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function PwaInstallBar({ seniorMode = false }: { seniorMode?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [installedNotice, setInstalledNotice] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect standalone (already installed on home screen)
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);

    // Online / offline monitoring
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Listen to native PWA install prompt (Chrome / Android / Edge)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setInstalledNotice(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    // Register local Service Worker for offline PWA support
    let onControllerChange: (() => void) | null = null;
    if ("serviceWorker" in navigator) {
      const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      if (isLocalhost) {
        // In local development, clear old dev caches so UI updates appear immediately
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.update().catch(() => {}));
        });
        if ("caches" in window) {
          caches.keys().then((keys) => {
            keys
              .filter((k) => k !== "benteng-privasi-cache-v5")
              .forEach((k) => caches.delete(k));
          });
        }
      }

      const hadController = Boolean(navigator.serviceWorker.controller);
      let refreshing = false;
      onControllerChange = () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange
      );

      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => {
          reg.update().catch(() => {});
          setSwReady(true);
        })
        .catch(() => setSwReady(false));
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      if (onControllerChange && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange
        );
      }
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalledNotice(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {isOffline && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-950">
            <WifiOff className="w-3.5 h-3.5" />
            Mode Offline · Tetap Berjalan Lokal
          </span>
        )}

        {installedNotice && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300 px-3 py-1 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Terpasang di Layar Utama
          </span>
        )}

        {!isStandalone && (
          <button
            type="button"
            onClick={handleInstallClick}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              seniorMode
                ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                : "bg-white/15 hover:bg-white/25 border border-white/30 text-white"
            }`}
          >
            {deferredPrompt ? (
              <>
                <Download className="w-3.5 h-3.5" />
                Pasang di HP (Offline)
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5" />
                {swReady ? "Offline Siap · Pasang di HP" : "Pasang di HP"}
              </>
            )}
          </button>
        )}
      </div>

      {/* Modal Guide for iOS Safari & Manual Add-to-Home-Screen */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 text-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Cara Pasang Benteng Privasi di HP
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bisa dibuka cepat &amp; tetap jalan tanpa internet (Offline).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Tutup panduan pasang"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="font-bold text-slate-900 mb-1">
                  Di Android (Chrome / Edge):
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-slate-700">
                  <li>
                    Ketuk ikon titik tiga (<strong>⋮</strong>) di pojok kanan
                    atas browser.
                  </li>
                  <li>
                    Pilih <strong>Tambahkan ke layar utama</strong> atau{" "}
                    <strong>Install aplikasi</strong>.
                  </li>
                </ol>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="font-bold text-slate-900 mb-1">
                  Di iPhone / iPad (Safari):
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-slate-700">
                  <li>
                    Ketuk tombol <strong>Bagikan (Share)</strong> di bagian
                    bawah layar.
                  </li>
                  <li>
                    Gulir ke bawah lalu pilih{" "}
                    <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold py-2.5 text-sm"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
