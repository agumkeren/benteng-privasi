"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  GraduationCap,
  Lightbulb,
  MessageCircle,
  RotateCcw,
  Share2,
  XCircle,
} from "lucide-react";
import {
  ANTI_SCAM_QUIZ_SCENARIOS,
  getQuizRank,
  QuizChoice,
} from "@/lib/scamQuizData";
import { generateQuizShareCardPng } from "@/lib/quizCard";
import { formatTanggalFile } from "@/lib/dateUtils";
import { useSeniorMode } from "./SeniorModeContext";

const BEST_SCORE_KEY = "benteng-privasi-quiz-best-v1";

export function AntiScamQuiz() {
  const { seniorMode } = useSeniorMode();

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<QuizChoice | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(null);

  const [shareCardUrl, setShareCardUrl] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const total = ANTI_SCAM_QUIZ_SCENARIOS.length;
  const scenario = ANTI_SCAM_QUIZ_SCENARIOS[currentIdx];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(BEST_SCORE_KEY);
      if (saved !== null) {
        const num = Number(saved);
        if (!Number.isNaN(num)) setBestScore(num);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleSelectChoice = (choice: QuizChoice) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    if (choice.isCorrect) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < total) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedChoice(null);
    } else {
      setFinished(true);
      const finalScore = score;
      if (bestScore === null || finalScore > bestScore) {
        setBestScore(finalScore);
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(finalScore));
        } catch {
          // Ignore storage errors
        }
      }
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedChoice(null);
    setScore(0);
    setFinished(false);
    setShareCardUrl(null);
    setShareNote(null);
  };

  const handleGenerateShareCard = () => {
    const png = generateQuizShareCardPng(score, total);
    setShareCardUrl(png);
    setShareNote(null);
  };

  const handleDownloadShareCard = () => {
    if (!shareCardUrl) return;
    const link = document.createElement("a");
    link.href = shareCardUrl;
    link.download = `kartu-latihan-anti-penipuan-${formatTanggalFile()}.png`;
    link.click();
  };

  const handleShareToWa = async () => {
    if (!shareCardUrl) return;
    try {
      const res = await fetch(shareCardUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `kartu-latihan-anti-penipuan-${formatTanggalFile()}.png`,
        { type: "image/png" }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Kuis Kebal Penipuan — Benteng Privasi",
          text: `Saya baru selesai latihan anti-penipuan di Benteng Privasi dengan skor ${score}/${total}! Yuk ajak keluarga ikut latihan gratis di https://benteng-privasi.vercel.app`,
          files: [file],
        });
        setShareNote("Kartu berhasil dibagikan!");
      } else {
        handleDownloadShareCard();
        setShareNote(
          "Perangkat ini belum mendukung kirim langsung—gambar sudah diunduh agar bisa dikirim lewat WhatsApp."
        );
      }
    } catch {
      // User cancelled share
    }
  };

  const rank = getQuizRank(score, total);

  return (
    <section className="space-y-5">
      {/* Intro Header */}
      <div
        className={`rounded-2xl bg-white p-5 shadow-sm ${
          seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full mb-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              Edukasi Keluarga · 2 Menit
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Latihan Simulasi Anti-Penipuan (6 Kasus Nyata)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Cocok untuk melatih orang tua, pasangan, dan anggota keluarga agar
              terbiasa mengenali modus penipuan sebelum kejadian sungguhan.
            </p>
          </div>
          {bestScore !== null && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-950 shrink-0">
              <Award className="w-4 h-4 text-amber-700" />
              Skor Terbaik Anda: {bestScore}/{total}
            </div>
          )}
        </div>
      </div>

      {/* ACTIVE QUESTION CARD */}
      {!finished && scenario && (
        <div
          className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm space-y-5 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
              <span className="text-teal-800">
                Kasus {scenario.number} dari {total}
              </span>
              <span className="text-slate-600">
                Skor sementara: {score}/{currentIdx + (selectedChoice ? 1 : 0)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((currentIdx + (selectedChoice ? 1 : 0)) / total) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Simulated Scenario Bubble */}
          <div
            className={`rounded-2xl p-4 sm:p-5 space-y-2 ${
              seniorMode
                ? "bg-slate-100 border-2 border-slate-900"
                : "bg-slate-50 border border-slate-200"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 text-white text-xs font-bold px-2.5 py-0.5">
                <MessageCircle className="w-3.5 h-3.5" />
                {scenario.channel}
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {scenario.senderLabel}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-950">
              {scenario.title}
            </h3>
            <p className="text-sm sm:text-base text-slate-800 bg-white rounded-xl p-3.5 border border-slate-200 leading-relaxed italic">
              {scenario.messagePreview}
            </p>
          </div>

          {/* Question & Choices */}
          <div className="space-y-3">
            <p className="font-bold text-slate-900 text-sm sm:text-base">
              {scenario.question}
            </p>

            <div className="space-y-2.5">
              {scenario.choices.map((choice) => {
                const isSelected = selectedChoice?.id === choice.id;
                const reveal = Boolean(selectedChoice);

                let styleClass = seniorMode
                  ? "bg-white border-2 border-slate-900 text-slate-950 hover:bg-teal-50"
                  : "bg-white border border-slate-300 text-slate-900 hover:bg-teal-50 hover:border-teal-400";

                if (reveal) {
                  if (choice.isCorrect) {
                    styleClass =
                      "bg-emerald-50 border-2 border-emerald-600 text-emerald-950";
                  } else if (isSelected && !choice.isCorrect) {
                    styleClass =
                      "bg-rose-50 border-2 border-rose-600 text-rose-950";
                  } else {
                    styleClass =
                      "bg-slate-50 border border-slate-200 text-slate-500 opacity-70";
                  }
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={reveal}
                    onClick={() => handleSelectChoice(choice)}
                    className={`w-full text-left rounded-xl p-4 font-semibold text-sm sm:text-base transition-all flex items-start gap-3 ${styleClass}`}
                  >
                    <span className="uppercase font-extrabold text-xs w-6 h-6 rounded-full bg-black/10 flex items-center justify-center shrink-0 mt-0.5">
                      {choice.id}
                    </span>
                    <span className="leading-snug flex-1">{choice.label}</span>
                    {reveal && choice.isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    )}
                    {reveal && isSelected && !choice.isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Feedback + Golden Rule */}
          {selectedChoice && (
            <div className="space-y-3 pt-2">
              <div
                className={`rounded-xl p-4 ${
                  selectedChoice.isCorrect
                    ? "bg-emerald-50 border border-emerald-300 text-emerald-950"
                    : "bg-rose-50 border border-rose-300 text-rose-950"
                }`}
              >
                <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                  {selectedChoice.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                      Jawaban Tepat!
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-rose-700 shrink-0" />
                      Hati-Hati, Jebakan Penipu!
                    </>
                  )}
                </div>
                <p className="text-sm mt-1.5 leading-relaxed">
                  {selectedChoice.feedback}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 flex items-start gap-2.5 text-sm text-amber-950">
                <Lightbulb className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Aturan Emas:</strong> {scenario.goldenRule}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 transition-colors ${
                  seniorMode
                    ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                    : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
                }`}
              >
                {currentIdx + 1 < total
                  ? `Lanjut ke Kasus ${currentIdx + 2}`
                  : "Lihat Skor Akhir Anda"}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* FINAL SCORE & SHAREABLE FAMILY CARD */}
      {finished && (
        <div
          className={`rounded-2xl bg-white p-6 shadow-sm space-y-5 ${
            seniorMode ? "border-2 border-slate-900" : "border border-slate-200"
          }`}
        >
          <div className="text-center space-y-2.5">
            <div className="w-16 h-16 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center mx-auto">
              <Award className="w-9 h-9" />
            </div>
            <span
              className={`inline-block rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide ${rank.badgeColor}`}
            >
              {rank.title}
            </span>
            <h3 className="text-3xl font-extrabold text-slate-950">
              Skor Anda: {score} / {total}
            </h3>
            <p className="text-sm sm:text-base text-slate-700 max-w-lg mx-auto leading-relaxed">
              {rank.message}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleGenerateShareCard}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 text-sm transition-colors ${
                seniorMode
                  ? "bg-slate-950 text-white hover:bg-teal-900 border-2 border-slate-950"
                  : "bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
              }`}
            >
              <Share2 className="w-4 h-4" />
              Buat Kartu Skor &amp; Tips WA Keluarga (PNG)
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold px-5 py-3.5 text-sm transition-colors ${
                seniorMode
                  ? "bg-white text-slate-950 border-2 border-slate-950 hover:bg-slate-100"
                  : "bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200"
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              Ulangi Latihan
            </button>
          </div>

          {shareCardUrl && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-slate-900 text-sm">
                  Kartu Skor &amp; Tips Keluarga Siap Kirim ke Grup WA
                </h4>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadShareCard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs px-3.5 py-2"
                  >
                    <Download className="w-4 h-4" />
                    Unduh PNG
                  </button>
                  <button
                    type="button"
                    onClick={handleShareToWa}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs px-3.5 py-2"
                  >
                    <Share2 className="w-4 h-4" />
                    Bagikan
                  </button>
                </div>
              </div>

              {shareNote && (
                <div className="rounded-xl bg-teal-50 border border-teal-200 p-2.5 text-xs text-teal-900">
                  {shareNote}
                </div>
              )}

              <div className="max-w-sm mx-auto rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shareCardUrl}
                  alt="Kartu Skor Latihan Anti-Penipuan Benteng Privasi"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
