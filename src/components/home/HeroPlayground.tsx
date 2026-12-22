"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RotateCcw,
  ScanLine,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn, getLocalizedText } from "@/lib/utils";
import type { AACCard, LanguageCode } from "@/types/aac";

const LANG_OPTIONS: { code: LanguageCode; short: string; name: string }[] = [
  { code: "en", short: "EN", name: "English" },
  { code: "te", short: "తె", name: "Telugu" },
  { code: "hi", short: "हि", name: "Hindi" },
];

export function HeroPlayground() {
  const { language, setLanguage, speech, updateSpeech } = useTapTalkStore();
  const [categoryId, setCategoryId] = useState("needs");
  const [strip, setStrip] = useState<AACCard[]>([
    DEFAULT_CARDS[1], // Water
  ]);
  const [speaking, setSpeaking] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [scanIndex, setScanIndex] = useState(0);
  const [lastTapCount, setLastTapCount] = useState(1);

  const visibleCards = useMemo(() => {
    const inCat = DEFAULT_CARDS.filter((c) => c.categoryId === categoryId);
    return inCat.slice(0, 6);
  }, [categoryId]);

  const sentence = useMemo(
    () => strip.map((c) => getLocalizedText(c.label, language)).join(" "),
    [strip, language]
  );

  const handleSelectCard = useCallback(
    (card: AACCard) => {
      setStrip((prev) => {
        const next = [...prev.slice(-4), card];
        setLastTapCount(next.length);
        return next;
      });
      if (speech.speakOnTap) {
        const phrase = getLocalizedText(card.phrase ?? card.label, language);
        setSpeaking(true);
        speakText(phrase, speech, language, () => setSpeaking(false));
      }
    },
    [language, speech]
  );

  useEffect(() => {
    if (!autoScan || visibleCards.length === 0) return;
    const timer = window.setInterval(() => {
      setScanIndex((prev) => (prev + 1) % visibleCards.length);
    }, 1100);
    return () => window.clearInterval(timer);
  }, [autoScan, visibleCards.length]);

  useEffect(() => {
    if (!autoScan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        const card = visibleCards[scanIndex % visibleCards.length];
        if (card) handleSelectCard(card);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [autoScan, handleSelectCard, scanIndex, visibleCards]);

  function handleSpeakStrip() {
    if (!sentence) return;
    setSpeaking(true);
    speakText(sentence, speech, language, () => setSpeaking(false));
  }

  return (
    <div
      id="try-live"
      className="relative w-full max-w-xl rounded-[28px] border-2 border-pine bg-cloud-card p-4 shadow-[0_14px_0_0_#061814] sm:p-5"
    >
      {/* Top Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-mint" />
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-pine">
            Live Interactive Board
          </span>
        </div>

        {/* Language Toggle */}
        <div
          className="inline-flex rounded-xl border border-cloud-border bg-cloud p-1"
          role="group"
          aria-label="Choose speech language"
        >
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLanguage(opt.code)}
              aria-label={`Switch to ${opt.name}`}
              className={cn(
                "min-w-[40px] rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer",
                language === opt.code
                  ? "bg-pine text-cloud"
                  : "text-pine hover:bg-mint-soft"
              )}
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      {/* Sentence Strip */}
      <div className="mb-4 rounded-2xl border-2 border-pine bg-pine p-3.5 text-cloud">
        <div className="mb-2.5 flex min-h-[44px] flex-wrap items-center gap-2">
          {strip.length === 0 ? (
            <span className="text-sm font-medium text-cloud/65">
              Tap cards below to build a phrase…
            </span>
          ) : (
            strip.map((card, i) => (
              <span
                key={`${card.id}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cloud px-3 py-1.5 text-sm font-bold text-pine"
              >
                <span aria-hidden="true">{card.emoji}</span>
                <span>{getLocalizedText(card.label, language)}</span>
              </span>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cloud/15 pt-2.5">
          {/* Audio Equalizer */}
          <div className="flex items-center gap-2">
            <div
              className="flex h-5 items-end gap-[3px]"
              aria-hidden="true"
            >
              {[0, 0.14, 0.28, 0.1, 0.22].map((delay, i) => (
                <span
                  key={i}
                  className={cn(
                    "w-[3px] rounded-full transition-all",
                    speaking ? "eq-bar h-5 bg-mint" : "h-2 bg-cloud/60"
                  )}
                  style={speaking ? { animationDelay: `${delay}s` } : undefined}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-cloud/75">
              {speaking
                ? "Speaking locally…"
                : `${lastTapCount} tap${lastTapCount === 1 ? "" : "s"} • offline TTS`}
            </span>
          </div>

          {/* Strip Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStrip((prev) => prev.slice(0, -1))}
              disabled={strip.length === 0}
              aria-label="Remove last word"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cloud/15 bg-cloud/10 text-cloud transition hover:bg-cloud/20 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setSpeaking(false);
                setStrip([]);
                setLastTapCount(0);
              }}
              disabled={strip.length === 0}
              aria-label="Clear sentence"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cloud/15 bg-cloud/10 text-cloud transition hover:bg-cloud/20 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={
                speaking
                  ? () => {
                      stopSpeaking();
                      setSpeaking(false);
                    }
                  : handleSpeakStrip
              }
              disabled={strip.length === 0 && !speaking}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-mint px-4 text-xs font-extrabold uppercase tracking-wider text-pine transition hover:bg-mint-hover disabled:opacity-40 cursor-pointer"
            >
              {speaking ? (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" />
                  <span>Speak</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {DEFAULT_CATEGORIES.slice(0, 4).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategoryId(cat.id);
              setScanIndex(0);
            }}
            className={cn(
              "rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer",
              categoryId === cat.id
                ? "bg-mint-soft text-pine ring-1 ring-pine/20"
                : "bg-cloud text-pine/70 hover:text-pine"
            )}
          >
            {getLocalizedText(cat.label, language)}
          </button>
        ))}
      </div>

      {/* Interactive Tile Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {visibleCards.map((card, idx) => {
          const isScanTarget =
            autoScan && idx === scanIndex % visibleCards.length;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelectCard(card)}
              className={cn(
                "aac-tile flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-cloud-card px-2 py-3 text-center cursor-pointer",
                isScanTarget
                  ? "border-mint bg-mint-soft/70 ring-4 ring-mint/60"
                  : "border-cloud-border hover:border-mint hover:bg-mint-soft/30"
              )}
            >
              <span className="text-3xl leading-none" aria-hidden="true">
                {card.emoji}
              </span>
              <span className="text-sm font-extrabold text-pine">
                {getLocalizedText(card.label, language)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Micro Accessibility Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cloud-border bg-cloud px-3.5 py-2.5">
        <div className="flex min-w-[160px] flex-1 items-center gap-2.5">
          <span className="font-display text-[10px] font-bold uppercase tracking-wider text-pine/75 whitespace-nowrap">
            Pace {speech.rate.toFixed(2)}x
          </span>
          <input
            type="range"
            min={0.6}
            max={1.5}
            step={0.05}
            value={speech.rate}
            aria-label="Speech pace"
            onChange={(e) => updateSpeech({ rate: parseFloat(e.target.value) })}
            className="taptalk-slider-light w-full cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => setAutoScan((prev) => !prev)}
          className={cn(
            "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition cursor-pointer whitespace-nowrap",
            autoScan
              ? "bg-pine text-mint ring-2 ring-mint"
              : "border border-cloud-border bg-cloud-card text-pine hover:border-pine"
          )}
        >
          <ScanLine className="h-3.5 w-3.5" />
          <span>{autoScan ? "Auto-Scan ON (Space)" : "Try Auto-Scan"}</span>
        </button>
      </div>
    </div>
  );
}
