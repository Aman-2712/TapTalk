"use client";

import { useState } from "react";
import {
  Activity,
  Lock,
  Plus,
  QrCode,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import { speakText } from "@/lib/speech";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn } from "@/lib/utils";
import type { GridSize, InteractionMode } from "@/types/aac";

const SAMPLE_TILES = ["🆘", "💧", "🍽️", "😊", "⚠️", "🩺", "🚻", "☕", "✋", "✅", "❌", "😴", "🏠", "📞", "❤️", "🌙"];

const WEEKLY_DATA = [
  { day: "M", val: 48 },
  { day: "T", val: 64 },
  { day: "W", val: 58 },
  { day: "T", val: 82 },
  { day: "F", val: 76 },
  { day: "S", val: 94 },
  { day: "S", val: 88 },
];

const QUICK_PHRASES = [
  "I need some water please.",
  "Please wait a moment.",
  "Thank you for helping me.",
];

export function BentoShowcase() {
  const { language, speech, updateSpeech } = useTapTalkStore();
  const [previewGrid, setPreviewGrid] = useState<GridSize>(3);
  const [previewMode, setPreviewMode] = useState<InteractionMode>("scan");
  const [playingPhrase, setPlayingPhrase] = useState<string | null>(null);

  const [customEmoji, setCustomEmoji] = useState("🍵");
  const [customLabel, setCustomLabel] = useState("Warm Tea");
  const [customCards, setCustomCards] = useState([
    { emoji: "👩‍⚕️", label: "Nurse" },
    { emoji: "🎶", label: "Music" },
  ]);

  function handlePlayPhrase(phrase: string) {
    setPlayingPhrase(phrase);
    speakText(phrase, speech, language, () => setPlayingPhrase(null));
  }

  function handleAddCard() {
    const trimmed = customLabel.trim();
    if (!trimmed) return;
    setCustomCards((prev) => [{ emoji: customEmoji, label: trimmed }, ...prev].slice(0, 3));
    setCustomLabel("");
  }

  const tileCount = previewGrid * previewGrid;

  return (
    <section
      id="studio"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl space-y-3">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-pine/65">
            Four Connected SaaS Modules
          </p>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
            Engineered for real independence — not just a demo board.
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-pine/75">
          Every card below is live. Adjust the grid, play paced speech, or
          compose a custom caregiver phrase right here.
        </p>
      </div>

      {/* Asymmetric 12-col Bento Grid (strictly alternating Pine & Cloud White) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Card 1: Adaptive Accessibility Engine (Pine — 7 cols) */}
        <article className="bg-pine-grid rounded-[28px] bg-pine p-6 text-cloud sm:p-8 lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-pine">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Adaptive Engine
            </span>
            <h3 className="font-display text-2xl font-bold leading-snug">
              Morphs to every motor &amp; vision need
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-cloud/80">
              Switch between 2×2 beginner boards and dense 4×4+ vocabularies,
              enable dwell-to-select for tremors, or single-switch auto-scan
              for severe motor impairments.
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-5 rounded-2xl border border-cloud/15 bg-cloud/5 p-5 sm:grid-cols-2">
            {/* Interactive controls */}
            <div className="space-y-4 self-center">
              <div className="space-y-2">
                <span className="font-display text-[10px] uppercase tracking-widest text-cloud/65">
                  Grid Density
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 3, 4] as GridSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPreviewGrid(sz)}
                      className={cn(
                        "min-h-[40px] rounded-xl text-xs font-extrabold transition cursor-pointer",
                        previewGrid === sz
                          ? "bg-mint text-pine"
                          : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
                      )}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-display text-[10px] uppercase tracking-widest text-cloud/65">
                  Interaction Mode
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["tap", "dwell", "scan"] as InteractionMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPreviewMode(mode)}
                        className={cn(
                          "min-h-[40px] rounded-xl text-xs font-extrabold capitalize transition cursor-pointer",
                          previewMode === mode
                            ? "bg-cloud text-pine"
                            : "border border-cloud/15 bg-cloud/10 text-cloud hover:bg-cloud/20"
                        )}
                      >
                        {mode}
                      </button>
                    )
                  )}
                </div>
              </div>
              <p className="text-xs text-mint">
                {previewMode === "tap" &&
                  "Direct touch with generous 44px+ hit areas."}
                {previewMode === "dwell" &&
                  "Hold-to-activate timer eliminates accidental taps."}
                {previewMode === "scan" &&
                  "Single-switch / Spacebar sweeps rows & tiles."}
              </p>
            </div>

            {/* Morphing Preview Grid */}
            <div
              className="grid gap-2 self-center"
              style={{
                gridTemplateColumns: `repeat(${previewGrid}, minmax(0, 1fr))`,
              }}
            >
              {SAMPLE_TILES.slice(0, tileCount).map((emoji, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl text-lg transition-all",
                    idx === 1 && previewMode === "scan"
                      ? "bg-mint text-pine ring-2 ring-cloud scale-105"
                      : idx === 0 && previewMode === "dwell"
                      ? "bg-cloud text-pine ring-4 ring-mint/70"
                      : "bg-cloud/95 text-pine"
                  )}
                >
                  <span aria-hidden="true">{emoji}</span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Card 2: Speech Pacing Studio (Cloud White — 5 cols) */}
        <article className="flex flex-col justify-between gap-6 rounded-[28px] border-2 border-cloud-border bg-cloud-card p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-pine px-3 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-mint">
              <Volume2 className="h-3.5 w-3.5" />
              Speech Studio
            </span>
            <h3 className="font-display text-2xl font-bold leading-snug text-pine">
              Clear voice with user-controlled pacing
            </h3>
            <p className="text-sm leading-relaxed text-pine/75">
              Offline device voices with tunable speed and pitch — ideal for
              caregivers, noisy rooms, and early learners.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl bg-cloud p-4 border border-cloud-border">
              <div className="flex justify-between text-xs font-bold text-pine">
                <span>Speed</span>
                <span className="font-display">{speech.rate.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={speech.rate}
                aria-label="Preview speech speed"
                onChange={(e) =>
                  updateSpeech({ rate: parseFloat(e.target.value) })
                }
                className="taptalk-slider-light w-full cursor-pointer"
              />
              <div className="flex justify-between text-xs font-bold text-pine pt-2">
                <span>Pitch</span>
                <span className="font-display">{speech.pitch.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.05}
                value={speech.pitch}
                aria-label="Preview speech pitch"
                onChange={(e) =>
                  updateSpeech({ pitch: parseFloat(e.target.value) })
                }
                className="taptalk-slider-light w-full cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => handlePlayPhrase(phrase)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition cursor-pointer",
                    playingPhrase === phrase
                      ? "border-pine bg-mint text-pine"
                      : "border-cloud-border bg-cloud text-pine hover:border-pine"
                  )}
                >
                  <span className="truncate">&ldquo;{phrase}&rdquo;</span>
                  <Volume2 className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </article>

        {/* Card 3: Caregiver Studio (Cloud White — 5 cols) */}
        <article className="flex flex-col justify-between gap-6 rounded-[28px] border-2 border-cloud-border bg-cloud-card p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-mint-soft px-3 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-pine">
                <Lock className="h-3.5 w-3.5" />
                PIN-Locked Studio
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-pine/65">
                <QrCode className="h-4 w-4" /> QR Share
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold leading-snug text-pine">
              Personalize boards in seconds
            </h3>
            <p className="text-sm leading-relaxed text-pine/75">
              Add family photos, everyday phrases, and recorded voice clips —
              then lock editing with a caregiver PIN or export via QR code.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-cloud-border bg-cloud p-4">
            <div className="flex gap-2">
              <select
                aria-label="Choose card emoji"
                value={customEmoji}
                onChange={(e) => setCustomEmoji(e.target.value)}
                className="h-11 rounded-xl border border-cloud-border bg-cloud-card px-2 text-lg cursor-pointer"
              >
                <option>🍵</option>
                <option>💊</option>
                <option>📞</option>
                <option>🛏️</option>
                <option>😊</option>
              </select>
              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Custom phrase..."
                aria-label="Custom phrase label"
                className="h-11 min-w-0 flex-1 rounded-xl border border-cloud-border bg-cloud-card px-3 text-sm font-semibold text-pine placeholder:text-pine/45"
              />
              <button
                type="button"
                onClick={handleAddCard}
                aria-label="Preview add card"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mint text-pine transition hover:bg-mint-hover cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {customCards.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-cloud-border bg-cloud-card py-2.5 px-2 text-center"
                >
                  <span className="text-xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="w-full truncate text-xs font-bold text-pine">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Card 4: Clinic & WHO ATA Analytics (Pine — 7 cols) */}
        <article className="bg-pine-grid flex flex-col justify-between gap-6 rounded-[28px] bg-pine p-6 text-cloud sm:p-8 lg:col-span-7">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-cloud px-3 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-pine">
              <Activity className="h-3.5 w-3.5" />
              WHO ATA Evaluation
            </span>
            <h3 className="font-display text-2xl font-bold leading-snug">
              Measurable outcomes for families &amp; clinics
            </h3>
            <p className="max-w-xl text-sm leading-relaxed text-cloud/80">
              Built-in usability logging tracks taps-to-express, response times,
              and top vocabulary needs — giving Speech-Language Pathologists
              evidence-based progress reports.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
            {/* KPI Column */}
            <div className="grid grid-cols-2 gap-3 sm:col-span-5">
              {[
                { label: "Avg Taps", value: "2.1" },
                { label: "Response", value: "1.4s" },
                { label: "Offline Hit", value: "100%" },
                { label: "Languages", value: "3" },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-cloud/15 bg-cloud/10 p-3.5"
                >
                  <p className="font-display text-2xl font-extrabold text-mint">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-cloud/75">
                    {kpi.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Minimal Weekly Expression Bars */}
            <div className="flex flex-col justify-between rounded-2xl border border-cloud/15 bg-cloud/5 p-4 sm:col-span-7">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-display text-[10px] uppercase tracking-widest text-cloud/70">
                  Daily Expressions (Sample Pilot)
                </span>
                <span className="font-bold text-mint">+34% ↑</span>
              </div>
              <div className="flex h-32 items-end justify-between gap-2">
                {WEEKLY_DATA.map((d, idx) => (
                  <div
                    key={idx}
                    className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
                  >
                    <div
                      className={cn(
                        "w-full rounded-t-lg transition-all",
                        idx >= 5 ? "bg-mint" : "bg-cloud/80"
                      )}
                      style={{ height: `${d.val}%` }}
                    />
                    <span className="font-display text-[10px] font-bold text-cloud/65">
                      {d.day}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
