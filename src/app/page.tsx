"use client";

import { useState } from "react";
import {
  Volume2,
  Wifi,
  WifiOff,
  Contrast,
  LayoutGrid,
  SlidersHorizontal,
  Lock,
  BarChart3,
  Trash2,
} from "lucide-react";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn, getLocalizedText } from "@/lib/utils";
import type { LanguageCode } from "@/types/aac";

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
];

const TEAM_MODULES = [
  {
    icon: LayoutGrid,
    title: "Communicator Board",
    owner: "Member 1 — Lead",
    branch: "feat/aac-board",
    desc: "Offline-first symbol grid, sentence strip, type-to-speak & quick emergency bar.",
  },
  {
    icon: SlidersHorizontal,
    title: "Accessibility & Speech",
    owner: "Member 2",
    branch: "feat/accessibility-speech",
    desc: "Speech rate/pitch/pause controls, auto-scanning, dwell-click & grid scaling.",
  },
  {
    icon: Lock,
    title: "Caregiver Studio",
    owner: "Member 3",
    branch: "feat/caregiver-studio",
    desc: "PIN-locked editor, custom photos & voice clips, QR/JSON board sharing.",
  },
  {
    icon: BarChart3,
    title: "Analytics & SaaS",
    owner: "Member 4",
    branch: "feat/clinic-analytics",
    desc: "WHO ATA evaluation metrics, clinic profiles, pricing tiers & pitch console.",
  },
];

export default function HomePage() {
  const {
    language,
    setLanguage,
    activeCategoryId,
    setActiveCategory,
    sentenceStrip,
    addToSentence,
    removeLastFromSentence,
    clearSentence,
    isOnline,
    speech,
    updateSpeech,
    accessibility,
    updateAccessibility,
  } = useTapTalkStore();

  const [isSpeaking, setIsSpeaking] = useState(false);

  const visibleCards = DEFAULT_CARDS.filter(
    (card) => card.categoryId === activeCategoryId
  );

  const sentenceText = sentenceStrip
    .map((card) => getLocalizedText(card.label, language))
    .join(" ");

  function handleSpeakSentence() {
    if (!sentenceText) return;
    setIsSpeaking(true);
    speakText(sentenceText, speech, language, () => setIsSpeaking(false));
  }

  function handleCardTap(card: (typeof DEFAULT_CARDS)[number]) {
    addToSentence(card);
    if (speech.speakOnTap) {
      const spoken = getLocalizedText(card.phrase ?? card.label, language);
      speakText(spoken, speech, language);
    }
  }

  return (
    <div className="min-h-screen bg-cloud text-pine flex flex-col lg:flex-row">
      {/* Pine Rail (holds the ~45% deep structural balance on desktop) */}
      <aside className="bg-pine text-cloud lg:w-[340px] lg:min-h-screen p-6 flex flex-col justify-between gap-8 shrink-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <TapTalkLogo inverted />
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                isOnline ? "bg-mint text-pine" : "bg-cloud text-pine"
              )}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? "ONLINE" : "OFFLINE"}
            </span>
          </div>

          <div className="space-y-2">
            <p className="font-display text-xs tracking-widest uppercase text-mint">
              PS-HEALTH-04 • Dev Base Ready
            </p>
            <h1 className="font-display text-2xl font-bold leading-tight">
              Affordable Offline-First AAC Platform
            </h1>
            <p className="text-sm text-cloud/80 leading-relaxed">
              Starter kit loaded with Cloud White / Pine / Mint (45/45/10),
              bundled Orbitron + Manrope fonts, logo slot, Dexie IndexedDB &amp;
              PWA offline shell.
            </p>
          </div>

          {/* Language Switcher */}
          <div className="space-y-2">
            <p className="font-display text-[11px] uppercase tracking-wider text-cloud/70">
              Output Language
            </p>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    "rounded-xl py-2 px-2 text-xs font-bold transition cursor-pointer",
                    language === lang.code
                      ? "bg-mint text-pine"
                      : "bg-pine-soft text-cloud hover:bg-pine-deep"
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Speech & Contrast Controls */}
          <div className="rounded-2xl bg-pine-soft p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs uppercase tracking-wider text-mint">
                Speech Pacing
              </span>
              <span className="text-xs font-bold text-cloud">
                {speech.rate.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.6}
              step={0.05}
              value={speech.rate}
              aria-label="Speech rate"
              onChange={(e) => updateSpeech({ rate: parseFloat(e.target.value) })}
              className="w-full accent-mint cursor-pointer"
            />
            <button
              type="button"
              onClick={() =>
                updateAccessibility({
                  contrast:
                    accessibility.contrast === "standard" ? "high" : "standard",
                })
              }
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-pine-deep py-2.5 text-xs font-semibold text-cloud hover:bg-mint hover:text-pine transition cursor-pointer"
            >
              <Contrast className="h-4 w-4" />
              Contrast: {accessibility.contrast === "high" ? "High (AAA)" : "Standard"}
            </button>
          </div>
        </div>

        {/* Palette Swatches */}
        <div className="space-y-2 border-t border-cloud/15 pt-4">
          <p className="font-display text-[10px] uppercase tracking-widest text-cloud/60">
            Palette • 45 / 45 / 10
          </p>
          <div className="flex gap-2">
            <div className="flex-1 rounded-lg bg-cloud text-pine p-2 text-[10px] font-bold">
              Cloud 45%
            </div>
            <div className="flex-1 rounded-lg bg-pine-soft border border-cloud/20 text-cloud p-2 text-[10px] font-bold">
              Pine 45%
            </div>
            <div className="rounded-lg bg-mint text-pine p-2 text-[10px] font-bold">
              10%
            </div>
          </div>
        </div>
      </aside>

      {/* Cloud White Workspace (holds the ~45% clean surface balance) */}
      <main className="flex-1 p-6 lg:p-10 space-y-8 overflow-y-auto">
        {/* Live Sentence Strip Preview */}
        <section className="rounded-3xl bg-cloud-card border-2 border-cloud-border p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pine">
              Live AAC Sentence Strip
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={removeLastFromSentence}
                disabled={sentenceStrip.length === 0}
                className="rounded-xl border border-cloud-border px-3 py-2 text-xs font-semibold text-pine disabled:opacity-40 hover:bg-mint-soft transition cursor-pointer"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  clearSentence();
                }}
                disabled={sentenceStrip.length === 0}
                className="inline-flex items-center gap-1 rounded-xl border border-cloud-border px-3 py-2 text-xs font-semibold text-pine disabled:opacity-40 hover:bg-mint-soft transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                type="button"
                onClick={handleSpeakSentence}
                disabled={sentenceStrip.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-mint px-4 py-2 text-xs font-extrabold text-pine hover:bg-mint-hover disabled:opacity-40 transition cursor-pointer"
              >
                <Volume2 className={cn("h-4 w-4", isSpeaking && "animate-pulse")} />
                Speak
              </button>
            </div>
          </div>

          <div className="min-h-[68px] rounded-2xl bg-cloud border border-dashed border-cloud-border px-4 py-3 flex flex-wrap items-center gap-2">
            {sentenceStrip.length === 0 ? (
              <span className="text-sm text-pine/60">
                Tap any card below to build a phrase and test live speech output...
              </span>
            ) : (
              sentenceStrip.map((card, idx) => (
                <span
                  key={`${card.id}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-pine text-cloud px-3 py-1.5 text-sm font-semibold"
                >
                  <span>{card.emoji}</span>
                  <span>{getLocalizedText(card.label, language)}</span>
                </span>
              ))
            )}
          </div>
        </section>

        {/* Category Tabs + Interactive Starter Cards */}
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {DEFAULT_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  "rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer border",
                  activeCategoryId === category.id
                    ? "bg-pine text-cloud border-pine"
                    : "bg-cloud-card text-pine border-cloud-border hover:border-mint"
                )}
              >
                {getLocalizedText(category.label, language)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {visibleCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardTap(card)}
                className="group rounded-2xl bg-cloud-card border-2 border-cloud-border hover:border-mint hover:bg-mint-soft/40 p-5 flex flex-col items-center justify-center gap-2 text-center transition shadow-sm active:scale-[0.98] cursor-pointer"
              >
                <span className="text-4xl" aria-hidden="true">
                  {card.emoji}
                </span>
                <span className="text-base font-bold text-pine">
                  {getLocalizedText(card.label, language)}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 4-Member Team Branch Map */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pine">
              Team Modules (Ready to Branch)
            </h2>
            <span className="text-xs font-semibold text-pine/70">
              Font: Orbitron + Manrope
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TEAM_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.branch}
                  className="rounded-2xl bg-cloud-card border border-cloud-border p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-9 w-9 rounded-xl bg-mint-soft text-pine flex items-center justify-center">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-pine">
                          {mod.title}
                        </h3>
                        <p className="text-xs text-pine/65">{mod.owner}</p>
                      </div>
                    </div>
                    <code className="rounded-lg bg-cloud px-2 py-1 text-[11px] font-semibold text-pine border border-cloud-border">
                      {mod.branch}
                    </code>
                  </div>
                  <p className="text-xs text-pine/80 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
