"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BellRing,
  Contrast,
  Lock,
  MessageSquarePlus,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import {
  AlertDispatchOverlay,
  type ActiveAlertPayload,
} from "@/components/AlertDispatchOverlay";
import { TapTalkLogo } from "@/components/TapTalkLogo";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";
import { db, ensureDatabaseSeeded } from "@/lib/db";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { speakText, stopSpeaking } from "@/lib/speech";
import { cn, getLocalizedText } from "@/lib/utils";
import type {
  AACCard,
  AACCategory,
  EmergencyContact,
  GridSize,
  LanguageCode,
} from "@/types/aac";

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
];

function BoardContent() {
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

  const [categories, setCategories] = useState<AACCategory[]>(DEFAULT_CATEGORIES);
  const [cards, setCards] = useState<AACCard[]>(DEFAULT_CARDS);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [activeAlert, setActiveAlert] = useState<ActiveAlertPayload | null>(null);
  const [repeatSeconds, setRepeatSeconds] = useState<5 | 10>(5);
  const [speaking, setSpeaking] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [scanIndex, setScanIndex] = useState(0);
  const [dwellCardId, setDwellCardId] = useState<string | null>(null);

  const phraseStartRef = useRef<number | null>(null);
  const dwellTimerRef = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      await ensureDatabaseSeeded();
      const [dbCats, dbCards, dbContacts] = await Promise.all([
        db.categories.orderBy("order").toArray(),
        db.cards.orderBy("order").toArray(),
        db.emergencyContacts.orderBy("order").toArray(),
      ]);
      if (dbCats.length > 0) setCategories(dbCats);
      if (dbCards.length > 0) setCards(dbCards);
      setContacts(dbContacts);
    })();
    const storedRepeat = window.localStorage.getItem("taptalk-alert-repeat");
    if (storedRepeat === "10") setRepeatSeconds(10);
  }, []);

  const visibleCards = useMemo(
    () => cards.filter((card) => card.categoryId === activeCategoryId),
    [cards, activeCategoryId]
  );

  const sentenceText = useMemo(
    () =>
      sentenceStrip
        .map((card) => getLocalizedText(card.label, language))
        .join(" "),
    [sentenceStrip, language]
  );

  const isScanning = accessibility.interactionMode === "scan";
  const isDwellMode = accessibility.interactionMode === "dwell";

  const logExpression = useCallback(
    async (text: string, cardIds: string[], taps: number) => {
      const durationMs = phraseStartRef.current
        ? Math.max(250, Date.now() - phraseStartRef.current)
        : 900;
      phraseStartRef.current = null;
      await db.usageLogs.add({
        timestamp: Date.now(),
        cardIds,
        text,
        language,
        tapsToExpress: Math.max(1, taps),
        durationMs,
        offline: !isOnline,
      });
    },
    [isOnline, language]
  );

  const triggerCaregiverAlert = useCallback(
    (needLabel: string, spokenMessage: string, urgent = false) => {
      setActiveAlert({
        needLabel,
        spokenMessage,
        chimePattern: urgent ? "emergency" : "urgent",
        source: isScanning ? "Blink / Scan" : isDwellMode ? "Dwell" : "Grid Tap",
        triggeredAt: Date.now(),
      });
    },
    [isDwellMode, isScanning]
  );

  const handleCardTap = useCallback(
    (card: AACCard) => {
      if (!phraseStartRef.current) phraseStartRef.current = Date.now();
      addToSentence(card);
      const spoken = getLocalizedText(card.phrase ?? card.label, language);
      if (speech.speakOnTap) {
        setSpeaking(true);
        speakText(spoken, speech, language, () => setSpeaking(false));
      }
      // Critical quick needs automatically fire the home-radius alert & Shake-to-Stop alarm
      if (card.id === "need-help" || card.id === "need-pain") {
        triggerCaregiverAlert(
          getLocalizedText(card.label, language),
          spoken,
          true
        );
      }
    },
    [addToSentence, language, speech, triggerCaregiverAlert]
  );

  useEffect(() => {
    if (!isScanning || visibleCards.length === 0) return;
    const timer = window.setInterval(() => {
      setScanIndex((prev) => (prev + 1) % visibleCards.length);
    }, accessibility.scanIntervalMs);
    return () => window.clearInterval(timer);
  }, [isScanning, visibleCards.length, accessibility.scanIntervalMs]);

  useEffect(() => {
    if (!isScanning) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        const card = visibleCards[scanIndex % visibleCards.length];
        if (card) handleCardTap(card);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleCardTap, isScanning, scanIndex, visibleCards]);

  async function handleSpeakSentence() {
    if (!sentenceText) return;
    setSpeaking(true);
    speakText(sentenceText, speech, language, () => setSpeaking(false));
    await logExpression(
      sentenceText,
      sentenceStrip.map((c) => c.id),
      sentenceStrip.length
    );
  }

  async function handleSpeakTyped(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = typedText.trim();
    if (!cleaned) return;
    setSpeaking(true);
    speakText(cleaned, speech, language, () => setSpeaking(false));
    await logExpression(cleaned, ["typed"], 1);
    setTypedText("");
  }

  const gridColsClass: Record<GridSize, string> = {
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
    5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
    6: "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6",
  };

  return (
    <div className="min-h-screen bg-cloud text-pine flex flex-col">
      <AlertDispatchOverlay
        alert={activeAlert}
        contacts={contacts}
        repeatSeconds={repeatSeconds}
        onChangeRepeat={(sec) => {
          setRepeatSeconds(sec);
          window.localStorage.setItem("taptalk-alert-repeat", String(sec));
        }}
        onDismiss={() => setActiveAlert(null)}
      />

      {/* Top Workspace Bar */}
      <header className="border-b-2 border-pine bg-pine px-4 py-3 text-cloud sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud transition hover:bg-mint hover:text-pine"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Dashboard</span>
            </Link>
            <TapTalkLogo inverted className="scale-90 origin-left" />
          </div>

          {/* Quick Multi-Page Links */}
          <nav
            aria-label="Workspace pages"
            className="hidden items-center gap-1.5 md:flex"
          >
            <Link
              href="/alerts"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud transition hover:bg-mint hover:text-pine"
            >
              <BellRing className="h-3.5 w-3.5" /> Alerts
            </Link>
            <Link
              href="/studio"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud transition hover:bg-mint hover:text-pine"
            >
              <Lock className="h-3.5 w-3.5" /> Studio
            </Link>
            <Link
              href="/accessibility"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud transition hover:bg-mint hover:text-pine"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Accessibility
            </Link>
            <Link
              href="/analytics"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud transition hover:bg-mint hover:text-pine"
            >
              <Activity className="h-3.5 w-3.5" /> Analytics
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div className="inline-flex rounded-xl border border-cloud/15 bg-cloud/10 p-1">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    "min-h-[34px] rounded-lg px-2.5 text-xs font-bold transition cursor-pointer",
                    language === lang.code
                      ? "bg-mint text-pine"
                      : "text-cloud/85 hover:text-cloud"
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                updateAccessibility({
                  interactionMode: isScanning ? "tap" : "scan",
                })
              }
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition cursor-pointer",
                isScanning
                  ? "bg-mint text-pine"
                  : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
              )}
            >
              <ScanLine className="h-4 w-4" />
              <span>{isScanning ? "Scan ON" : "Auto-Scan"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateAccessibility({
                  contrast:
                    accessibility.contrast === "standard" ? "high" : "standard",
                })
              }
              aria-label="Toggle high contrast"
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-xl transition cursor-pointer",
                accessibility.contrast === "high"
                  ? "bg-mint text-pine"
                  : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
              )}
            >
              <Contrast className="h-4 w-4" />
            </button>

            <span
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold",
                isOnline
                  ? "border border-cloud/15 bg-cloud/10 text-mint"
                  : "bg-cloud text-pine"
              )}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span>{isOnline ? "Online" : "Offline"}</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Sentence Strip */}
        <section className="rounded-3xl border-2 border-pine bg-cloud-card p-4 shadow-[0_8px_0_0_#061814] sm:p-5">
          <div className="mb-3 flex min-h-[60px] flex-wrap items-center gap-2 rounded-2xl bg-cloud p-3 border border-cloud-border">
            {sentenceStrip.length === 0 ? (
              <span className="text-sm font-medium text-pine/55">
                Tap symbols below to build a sentence and press Speak (every
                expression logs offline to /analytics)…
              </span>
            ) : (
              sentenceStrip.map((card, idx) => (
                <span
                  key={`${card.id}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-pine px-3.5 py-2 text-sm font-bold text-cloud"
                >
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt=""
                      className="h-5 w-5 rounded object-cover"
                    />
                  ) : (
                    <span aria-hidden="true">{card.emoji}</span>
                  )}
                  <span>{getLocalizedText(card.label, language)}</span>
                </span>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 min-w-[200px] items-center gap-3">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-pine/70 whitespace-nowrap">
                Pace {speech.rate.toFixed(2)}×
              </span>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={speech.rate}
                aria-label="Speech pace"
                onChange={(e) =>
                  updateSpeech({ rate: parseFloat(e.target.value) })
                }
                className="taptalk-slider-light max-w-[200px] flex-1 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={removeLastFromSentence}
                disabled={sentenceStrip.length === 0}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-pine disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setSpeaking(false);
                  clearSentence();
                  phraseStartRef.current = null;
                }}
                disabled={sentenceStrip.length === 0}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border-2 border-cloud-border bg-cloud px-4 text-xs font-bold text-pine transition hover:border-pine disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
              <button
                type="button"
                onClick={
                  speaking
                    ? () => {
                        stopSpeaking();
                        setSpeaking(false);
                      }
                    : handleSpeakSentence
                }
                disabled={sentenceStrip.length === 0 && !speaking}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-mint px-6 text-xs font-extrabold uppercase tracking-wider text-pine transition hover:bg-mint-hover disabled:opacity-40 cursor-pointer"
              >
                {speaking ? (
                  <>
                    <VolumeX className="h-4 w-4" />
                    Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    Speak
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Type-to-Speak Bar */}
        <form
          onSubmit={handleSpeakTyped}
          className="flex flex-wrap gap-2 sm:flex-nowrap"
        >
          <input
            type="text"
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder="Type any custom message to speak aloud immediately..."
            aria-label="Type a custom message"
            className="h-12 min-w-0 flex-1 rounded-2xl border-2 border-cloud-border bg-cloud-card px-4 text-sm font-semibold text-pine placeholder:text-pine/45"
          />
          <button
            type="submit"
            disabled={!typedText.trim()}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-pine px-5 text-xs font-extrabold text-cloud transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4 text-mint" />
            Speak Text
          </button>
        </form>

        {/* Category Tabs & Grid Size Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setActiveCategory(category.id);
                  setScanIndex(0);
                }}
                className={cn(
                  "min-h-[44px] rounded-xl border-2 px-4 text-sm font-extrabold transition cursor-pointer",
                  activeCategoryId === category.id
                    ? "border-pine bg-pine text-cloud"
                    : "border-cloud-border bg-cloud-card text-pine hover:border-mint"
                )}
              >
                {getLocalizedText(category.label, language)}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-cloud-border bg-cloud-card p-1">
            {([2, 3, 4] as GridSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updateAccessibility({ gridSize: sz })}
                className={cn(
                  "min-h-[36px] rounded-lg px-2.5 text-xs font-extrabold transition cursor-pointer",
                  accessibility.gridSize === sz
                    ? "bg-mint text-pine"
                    : "text-pine/70 hover:text-pine"
                )}
              >
                {sz}×
              </button>
            ))}
          </div>
        </div>

        {/* Symbol Grid */}
        <div className={cn("grid gap-4", gridColsClass[accessibility.gridSize])}>
          {visibleCards.map((card, idx) => {
            const isScanTarget =
              isScanning && idx === scanIndex % Math.max(1, visibleCards.length);
            const isDwellTarget = dwellCardId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardTap(card)}
                onPointerEnter={() => {
                  if (!isDwellMode) return;
                  if (dwellTimerRef.current) {
                    window.clearTimeout(dwellTimerRef.current);
                  }
                  setDwellCardId(card.id);
                  dwellTimerRef.current = window.setTimeout(() => {
                    handleCardTap(card);
                    setDwellCardId(null);
                  }, accessibility.dwellTimeMs);
                }}
                onPointerLeave={() => {
                  if (dwellTimerRef.current) {
                    window.clearTimeout(dwellTimerRef.current);
                    dwellTimerRef.current = null;
                  }
                  setDwellCardId(null);
                }}
                className={cn(
                  "aac-tile flex min-h-[140px] flex-col items-center justify-center gap-3 rounded-3xl border-2 bg-cloud-card p-5 text-center cursor-pointer",
                  isScanTarget || isDwellTarget
                    ? "border-mint bg-mint-soft ring-4 ring-mint"
                    : "border-cloud-border hover:border-mint hover:bg-mint-soft/40"
                )}
              >
                {card.imageUrl ? (
                  <img
                    src={card.imageUrl}
                    alt=""
                    className="h-16 w-16 rounded-2xl object-cover"
                  />
                ) : (
                  <span className="text-5xl" aria-hidden="true">
                    {card.emoji || "💬"}
                  </span>
                )}
                <span className="text-lg font-extrabold text-pine">
                  {getLocalizedText(card.label, language)}
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default function BoardPage() {
  return (
    <AuthGate toolName="the Communicator Board">
      <BoardContent />
    </AuthGate>
  );
}
