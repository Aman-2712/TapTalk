"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  Download,
  ImagePlus,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/home/Navbar";
import {
  db,
  ensureDatabaseSeeded,
  resetDatabaseToDefaults,
} from "@/lib/db";
import { useTapTalkStore } from "@/store/useTapTalkStore";
import { cn, getLocalizedText } from "@/lib/utils";
import type { AACCard, AACCategory } from "@/types/aac";

const PIN_KEY = "taptalk-caregiver-pin";
const EMOJI_PRESETS = ["🆘", "💧", "🍵", "💊", "📞", "🛏️", "🎶", "❤️", "🏠", "😊", "🙏", "🍎"];

function StudioContent() {
  const language = useTapTalkStore((s) => s.language);
  const unlocked = useTapTalkStore((s) => s.caregiverUnlocked);
  const setUnlocked = useTapTalkStore((s) => s.setCaregiverUnlocked);

  const [savedPin, setSavedPin] = useState("1234");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [newPin, setNewPin] = useState("");

  const [categories, setCategories] = useState<AACCategory[]>([]);
  const [cards, setCards] = useState<AACCard[]>([]);
  const [filterCat, setFilterCat] = useState("all");
  const [statusMsg, setStatusMsg] = useState("");
  const [showQr, setShowQr] = useState(false);

  // Add card form
  const [labelEn, setLabelEn] = useState("");
  const [labelTe, setLabelTe] = useState("");
  const [labelHi, setLabelHi] = useState("");
  const [phraseEn, setPhraseEn] = useState("");
  const [categoryId, setCategoryId] = useState("needs");
  const [emoji, setEmoji] = useState("🍵");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);

  async function refreshData() {
    await ensureDatabaseSeeded();
    const [cats, allCards] = await Promise.all([
      db.categories.orderBy("order").toArray(),
      db.cards.orderBy("order").toArray(),
    ]);
    setCategories(cats);
    setCards(allCards);
  }

  useEffect(() => {
    const stored = window.localStorage.getItem(PIN_KEY);
    if (stored) setSavedPin(stored);
    refreshData();
  }, []);

  function flash(msg: string) {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(""), 3000);
  }

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput === savedPin) {
      setUnlocked(true);
      setPinError("");
      setPinInput("");
    } else {
      setPinError("Incorrect PIN. Default demo PIN is 1234.");
    }
  }

  function handleChangePin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      flash("PIN must be exactly 4 digits.");
      return;
    }
    window.localStorage.setItem(PIN_KEY, newPin);
    setSavedPin(newPin);
    setNewPin("");
    flash("Caregiver PIN updated locally.");
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      flash("Please choose an image smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    if (!labelEn.trim()) return;
    const card: AACCard = {
      id: `custom-${Date.now()}`,
      categoryId,
      label: {
        en: labelEn.trim(),
        te: labelTe.trim() || undefined,
        hi: labelHi.trim() || undefined,
      },
      phrase: phraseEn.trim() ? { en: phraseEn.trim() } : undefined,
      emoji,
      imageUrl,
      order: cards.length + 1,
      usageCount: 0,
    };
    await db.cards.put(card);
    setLabelEn("");
    setLabelTe("");
    setLabelHi("");
    setPhraseEn("");
    setImageUrl(undefined);
    await refreshData();
    flash(`Added "${card.label.en}" — live on /board offline!`);
  }

  async function handleDeleteCard(id: string) {
    await db.cards.delete(id);
    await refreshData();
    flash("Card removed.");
  }

  async function handleExportJson() {
    const payload = JSON.stringify({ version: 1, categories, cards }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "taptalk-board-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    flash("Board JSON exported.");
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.cards)) {
        await db.cards.bulkPut(parsed.cards);
      }
      if (Array.isArray(parsed.categories)) {
        await db.categories.bulkPut(parsed.categories);
      }
      await refreshData();
      flash("Board imported into offline storage!");
    } catch {
      flash("Invalid JSON backup file.");
    }
  }

  async function handleReset() {
    await resetDatabaseToDefaults();
    await refreshData();
    flash("Vocabulary reset to TapTalk defaults.");
  }

  const filteredCards =
    filterCat === "all"
      ? cards
      : cards.filter((c) => c.categoryId === filterCat);

  const qrSummary = JSON.stringify({
    app: "TapTalk",
    cards: cards.length,
    categories: categories.length,
    sample: cards.slice(0, 6).map((c) => c.label.en),
  });

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-pine/65">
              Caregiver &amp; Therapist Workspace
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-pine sm:text-4xl">
              Caregiver Studio
            </h1>
            <p className="max-w-2xl text-sm text-pine/75">
              Add custom vocabulary, family photos, and multilingual phrases
              stored offline in IndexedDB. Changes appear immediately on your{" "}
              <Link href="/board" className="font-bold underline">
                Communicator Board
              </Link>
              .
            </p>
          </div>

          {unlocked && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUnlocked(false)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-pine bg-cloud-card px-4 text-xs font-extrabold text-pine transition hover:bg-pine hover:text-cloud cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                Lock Studio
              </button>
              <Link
                href="/board"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-mint px-4 text-xs font-extrabold text-pine transition hover:opacity-90"
              >
                <span>Open Board</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="mb-6 rounded-2xl border-2 border-pine bg-mint px-4 py-3 text-sm font-extrabold text-pine">
            {statusMsg}
          </div>
        )}

        {!unlocked ? (
          /* PIN Gate */
          <section className="mx-auto max-w-md rounded-[28px] bg-pine p-8 text-center text-cloud shadow-[0_12px_0_0_#34D399]">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint text-pine">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-extrabold">
              PIN-Protected Editor
            </h2>
            <p className="mt-2 text-sm text-cloud/80">
              Prevents accidental board edits during everyday communication.
              Default demo PIN:{" "}
              <strong className="text-mint">1234</strong>
            </p>

            <form onSubmit={handleUnlock} className="mt-6 space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 4-digit PIN"
                aria-label="Enter 4-digit caregiver PIN"
                className="h-12 w-full rounded-xl border-2 border-cloud/20 bg-cloud/10 px-4 text-center font-display text-xl font-extrabold tracking-[0.5em] text-cloud placeholder:tracking-normal placeholder:text-cloud/50 placeholder:text-sm"
              />
              {pinError && (
                <p className="text-xs font-bold text-[#FACC15]">{pinError}</p>
              )}
              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-mint text-sm font-extrabold text-pine transition hover:opacity-90 cursor-pointer"
              >
                <Unlock className="h-4 w-4" />
                Unlock Studio
              </button>
            </form>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Add Custom Card Form + Backup Tools */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleAddCard}
                className="rounded-[28px] border-2 border-pine bg-cloud-card p-6 space-y-4 shadow-[0_8px_0_0_#061814]"
              >
                <h2 className="font-display text-lg font-extrabold text-pine">
                  Add Custom Symbol Card
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold text-pine/80">
                      English Label *
                    </label>
                    <input
                      type="text"
                      required
                      value={labelEn}
                      onChange={(e) => setLabelEn(e.target.value)}
                      placeholder="e.g., Warm Milk"
                      className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-semibold text-pine"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-pine/80">
                      Telugu (Optional)
                    </label>
                    <input
                      type="text"
                      value={labelTe}
                      onChange={(e) => setLabelTe(e.target.value)}
                      placeholder="వేడి పాలు"
                      className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-semibold text-pine"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-pine/80">
                      Hindi (Optional)
                    </label>
                    <input
                      type="text"
                      value={labelHi}
                      onChange={(e) => setLabelHi(e.target.value)}
                      placeholder="गर्म दूध"
                      className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-semibold text-pine"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-pine/80">
                    Full Spoken Phrase (Optional)
                  </label>
                  <input
                    type="text"
                    value={phraseEn}
                    onChange={(e) => setPhraseEn(e.target.value)}
                    placeholder="I would like some warm milk please."
                    className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-semibold text-pine"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-pine/80">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-11 w-full rounded-xl border-2 border-cloud-border bg-cloud px-3 text-sm font-bold text-pine cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {getLocalizedText(cat.label, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-pine/80">
                    Pick Emoji or Upload Real Photo
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJI_PRESETS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setEmoji(em);
                          setImageUrl(undefined);
                        }}
                        className={cn(
                          "h-10 w-10 rounded-xl border text-xl transition cursor-pointer",
                          emoji === em && !imageUrl
                            ? "border-pine bg-mint-soft"
                            : "border-cloud-border bg-cloud hover:border-pine"
                        )}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-dashed border-cloud-border bg-cloud px-3 text-xs font-bold text-pine hover:border-pine cursor-pointer">
                    <ImagePlus className="h-4 w-4" />
                    <span>{imageUrl ? "Photo attached — change?" : "Upload photo (family, food, item)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={imageUrl}
                        alt="Uploaded preview"
                        className="h-14 w-14 rounded-xl border border-cloud-border object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl(undefined)}
                        className="text-xs font-bold text-pine/70 underline cursor-pointer"
                      >
                        Remove photo
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-mint text-sm font-extrabold text-pine transition hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Save Card Offline
                </button>
              </form>

              {/* Backup / QR / PIN card */}
              <div className="rounded-[28px] bg-pine p-6 text-cloud space-y-4">
                <h2 className="font-display text-base font-extrabold text-mint">
                  Backup, QR Share &amp; Security
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud hover:bg-cloud/20 cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-mint" />
                    Export JSON
                  </button>
                  <label className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud hover:bg-cloud/20 cursor-pointer">
                    <Upload className="h-4 w-4 text-mint" />
                    Import JSON
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQr((p) => !p)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud hover:bg-cloud/20 cursor-pointer"
                  >
                    <QrCode className="h-4 w-4 text-mint" />
                    {showQr ? "Hide QR" : "Show QR"}
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud hover:bg-cloud/20 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4 text-mint" />
                    Reset Defaults
                  </button>
                </div>

                {showQr && (
                  <div className="flex flex-col items-center gap-2 rounded-2xl bg-cloud p-4 text-pine">
                    <QRCodeSVG value={qrSummary} size={156} fgColor="#061814" />
                    <p className="text-[11px] font-bold">
                      Board Snapshot ({cards.length} cards • {categories.length} categories)
                    </p>
                  </div>
                )}

                <form
                  onSubmit={handleChangePin}
                  className="flex items-center gap-2 border-t border-cloud/15 pt-4"
                >
                  <KeyRound className="h-4 w-4 shrink-0 text-mint" />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="New 4-digit PIN"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-cloud/15 bg-cloud/10 px-3 text-xs font-bold text-cloud placeholder:text-cloud/55"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-xl bg-mint px-3 text-xs font-extrabold text-pine cursor-pointer"
                  >
                    Update
                  </button>
                </form>
              </div>
            </div>

            {/* Right: Live Cards Library */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-pine">
                  Saved Vocabulary ({filteredCards.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilterCat("all")}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer",
                      filterCat === "all"
                        ? "bg-pine text-cloud"
                        : "border border-cloud-border bg-cloud-card text-pine"
                    )}
                  >
                    All
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterCat(cat.id)}
                      className={cn(
                        "rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer",
                        filterCat === cat.id
                          ? "bg-pine text-cloud"
                          : "border border-cloud-border bg-cloud-card text-pine"
                      )}
                    >
                      {getLocalizedText(cat.label, language)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {filteredCards.map((card) => (
                  <div
                    key={card.id}
                    className="relative flex flex-col items-center justify-between gap-2 rounded-2xl border-2 border-cloud-border bg-cloud-card p-4 text-center"
                  >
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(card.id)}
                      aria-label={`Delete ${card.label.en}`}
                      className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cloud-border bg-cloud text-pine/70 transition hover:border-pine hover:text-pine cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt={card.label.en}
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="text-4xl" aria-hidden="true">
                        {card.emoji || "💬"}
                      </span>
                    )}

                    <div className="space-y-0.5 w-full">
                      <p className="truncate text-sm font-extrabold text-pine">
                        {card.label.en}
                      </p>
                      {(card.label.te || card.label.hi) && (
                        <p className="truncate text-[11px] font-semibold text-pine/60">
                          {[card.label.te, card.label.hi].filter(Boolean).join(" • ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function StudioPage() {
  return (
    <AuthGate toolName="Caregiver Studio">
      <StudioContent />
    </AuthGate>
  );
}
