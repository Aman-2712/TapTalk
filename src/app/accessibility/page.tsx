"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Contrast,
  ScanLine,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/home/Navbar";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { isSpeechSupported, speakText } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { GridSize, InteractionMode } from "@/types/aac";

const TEST_TILES = [
  { emoji: "🆘", label: "Help" },
  { emoji: "💧", label: "Water" },
  { emoji: "😊", label: "Happy" },
  { emoji: "🍽️", label: "Hungry" },
  { emoji: "🩺", label: "Doctor" },
  { emoji: "✋", label: "Wait" },
];

function AccessibilityContent() {
  const {
    language,
    speech,
    updateSpeech,
    accessibility,
    updateAccessibility,
  } = useTapTalkStore();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [scanIndex, setScanIndex] = useState(0);
  const [dwellProgress, setDwellProgress] = useState<string | null>(null);
  const [lastSpoken, setLastSpoken] = useState("");
  const dwellTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    if (accessibility.interactionMode !== "scan") return;
    const timer = window.setInterval(() => {
      setScanIndex((prev) => (prev + 1) % TEST_TILES.length);
    }, accessibility.scanIntervalMs);
    return () => window.clearInterval(timer);
  }, [accessibility.interactionMode, accessibility.scanIntervalMs]);

  function handleSpeakTest(text: string) {
    setLastSpoken(text);
    speakText(text, speech, language);
  }

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-pine/65">
              Adaptive Input &amp; Speech Engine
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
              Accessibility &amp; Speech Lab
            </h1>
            <p className="max-w-2xl text-sm text-pine/75">
              Every setting saves automatically offline and applies instantly to
              your Communicator Board.
            </p>
          </div>
          <Link
            href="/board"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-mint px-5 text-xs font-extrabold text-pine transition hover:opacity-90"
          >
            <span>Test on Full Board</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Controls Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Interface & Interaction Card */}
            <section className="rounded-[28px] bg-pine p-6 text-cloud space-y-6 sm:p-7">
              <div className="flex items-center gap-2 text-mint">
                <SlidersHorizontal className="h-5 w-5" />
                <h2 className="font-display text-lg font-extrabold">
                  Interface &amp; Interaction
                </h2>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-cloud/80">
                  Grid Density ({accessibility.gridSize} columns on desktop)
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {([2, 3, 4, 5, 6] as GridSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateAccessibility({ gridSize: sz })}
                      className={cn(
                        "h-11 rounded-xl text-xs font-extrabold transition cursor-pointer",
                        accessibility.gridSize === sz
                          ? "bg-mint text-pine"
                          : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
                      )}
                    >
                      {sz}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-cloud/80">
                  Interaction Mode
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "tap", label: "Direct Tap" },
                      { id: "dwell", label: "Dwell Hold" },
                      { id: "scan", label: "Auto-Scan" },
                    ] as { id: InteractionMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateAccessibility({ interactionMode: m.id })
                      }
                      className={cn(
                        "h-11 rounded-xl text-xs font-extrabold transition cursor-pointer",
                        accessibility.interactionMode === m.id
                          ? "bg-mint text-pine"
                          : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 rounded-2xl border border-cloud/15 bg-cloud/5 p-4">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Dwell Time</span>
                    <span className="text-mint">{accessibility.dwellTimeMs}ms</span>
                  </div>
                  <input
                    type="range"
                    min={400}
                    max={2000}
                    step={100}
                    value={accessibility.dwellTimeMs}
                    onChange={(e) =>
                      updateAccessibility({ dwellTimeMs: Number(e.target.value) })
                    }
                    className="taptalk-slider w-full cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5 rounded-2xl border border-cloud/15 bg-cloud/5 p-4">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Scan Speed</span>
                    <span className="text-mint">{accessibility.scanIntervalMs}ms</span>
                  </div>
                  <input
                    type="range"
                    min={800}
                    max={3000}
                    step={100}
                    value={accessibility.scanIntervalMs}
                    onChange={(e) =>
                      updateAccessibility({
                        scanIntervalMs: Number(e.target.value),
                      })
                    }
                    className="taptalk-slider w-full cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cloud/15 bg-cloud/5 p-4">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Contrast className="h-4 w-4 text-mint" />
                  <span>High-Contrast Mode (AAA)</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAccessibility({
                      contrast:
                        accessibility.contrast === "standard"
                          ? "high"
                          : "standard",
                    })
                  }
                  className={cn(
                    "h-10 rounded-xl px-4 text-xs font-extrabold cursor-pointer",
                    accessibility.contrast === "high"
                      ? "bg-mint text-pine"
                      : "bg-cloud/15 text-cloud"
                  )}
                >
                  {accessibility.contrast === "high" ? "ON" : "OFF"}
                </button>
              </div>
            </section>

            {/* Speech Engine Card */}
            <section className="rounded-[28px] border-2 border-cloud-border bg-cloud-card p-6 space-y-5 sm:p-7">
              <div className="flex items-center gap-2 text-pine">
                <Volume2 className="h-5 w-5" />
                <h2 className="font-display text-lg font-extrabold">
                  Speech Pacing &amp; Voice Output
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 rounded-2xl bg-cloud p-4 border border-cloud-border">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Rate</span>
                    <span>{speech.rate.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={speech.rate}
                    onChange={(e) =>
                      updateSpeech({ rate: parseFloat(e.target.value) })
                    }
                    className="taptalk-slider-light w-full cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5 rounded-2xl bg-cloud p-4 border border-cloud-border">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Pitch</span>
                    <span>{speech.pitch.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    value={speech.pitch}
                    onChange={(e) =>
                      updateSpeech({ pitch: parseFloat(e.target.value) })
                    }
                    className="taptalk-slider-light w-full cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5 rounded-2xl bg-cloud p-4 border border-cloud-border">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Volume</span>
                    <span>{Math.round(speech.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={speech.volume}
                    onChange={(e) =>
                      updateSpeech({ volume: parseFloat(e.target.value) })
                    }
                    className="taptalk-slider-light w-full cursor-pointer"
                  />
                </div>
              </div>

              {voices.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-pine/80">
                    Offline Device Voice
                  </label>
                  <select
                    value={speech.voiceURI || ""}
                    onChange={(e) =>
                      updateSpeech({ voiceURI: e.target.value || undefined })
                    }
                    className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-semibold text-pine cursor-pointer"
                  >
                    <option value="">Auto-select best language voice</option>
                    {voices.slice(0, 20).map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cloud-border bg-cloud p-4">
                <span className="text-sm font-bold text-pine">
                  Speak immediately on every tile tap
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateSpeech({ speakOnTap: !speech.speakOnTap })
                  }
                  className={cn(
                    "h-10 rounded-xl px-4 text-xs font-extrabold cursor-pointer",
                    speech.speakOnTap
                      ? "bg-mint text-pine"
                      : "bg-pine text-cloud"
                  )}
                >
                  {speech.speakOnTap ? "ON" : "OFF"}
                </button>
              </div>
            </section>
          </div>

          {/* Right: Live Sandbox */}
          <div className="lg:col-span-5">
            <section className="sticky top-24 rounded-[28px] border-2 border-pine bg-cloud-card p-6 space-y-5 shadow-[0_10px_0_0_#061814]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-pine">
                  Live Test Sandbox
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-3 py-1 text-[11px] font-extrabold uppercase text-pine">
                  <ScanLine className="h-3.5 w-3.5" />
                  {accessibility.interactionMode}
                </span>
              </div>

              <p className="text-xs text-pine/75">
                {accessibility.interactionMode === "tap" &&
                  "Tap any tile to hear your current speech rate, pitch & volume."}
                {accessibility.interactionMode === "dwell" &&
                  `Hover or hold a tile for ${accessibility.dwellTimeMs}ms to trigger speech without clicking.`}
                {accessibility.interactionMode === "scan" &&
                  `Auto-scanning highlights a new tile every ${accessibility.scanIntervalMs}ms.`}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {TEST_TILES.map((tile, idx) => {
                  const isScan =
                    accessibility.interactionMode === "scan" &&
                    idx === scanIndex;
                  const isDwell = dwellProgress === tile.label;
                  return (
                    <button
                      key={tile.label}
                      type="button"
                      onClick={() => handleSpeakTest(tile.label)}
                      onPointerEnter={() => {
                        if (accessibility.interactionMode !== "dwell") return;
                        if (dwellTimerRef.current) {
                          window.clearTimeout(dwellTimerRef.current);
                        }
                        setDwellProgress(tile.label);
                        dwellTimerRef.current = window.setTimeout(() => {
                          handleSpeakTest(tile.label);
                          setDwellProgress(null);
                        }, accessibility.dwellTimeMs);
                      }}
                      onPointerLeave={() => {
                        if (dwellTimerRef.current) {
                          window.clearTimeout(dwellTimerRef.current);
                          dwellTimerRef.current = null;
                        }
                        setDwellProgress(null);
                      }}
                      className={cn(
                        "aac-tile flex min-h-[100px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-cloud-card p-3 cursor-pointer",
                        isScan || isDwell
                          ? "border-mint bg-mint-soft ring-4 ring-mint"
                          : "border-cloud-border hover:border-mint"
                      )}
                    >
                      <span className="text-3xl">{tile.emoji}</span>
                      <span className="text-sm font-extrabold text-pine">
                        {tile.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSpeakTest(
                    "Hello! Welcome to TapTalk assistive communication."
                  )
                }
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-mint text-sm font-extrabold text-pine transition hover:opacity-90 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                Play Full Voice Sample
              </button>

              {lastSpoken && (
                <p className="rounded-xl bg-cloud p-3 text-center text-xs font-bold text-pine border border-cloud-border">
                  Last spoken: &ldquo;{lastSpoken}&rdquo;
                </p>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AccessibilityPage() {
  return (
    <AuthGate toolName="Accessibility & Speech Lab">
      <AccessibilityContent />
    </AuthGate>
  );
}
