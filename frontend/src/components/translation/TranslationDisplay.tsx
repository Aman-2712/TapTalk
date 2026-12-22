"use client";

import { Volume2, AlertTriangle, CheckCircle, Loader2, Info } from "lucide-react";
import { useSignStore, usePreferences } from "@/lib/store";
import type { TranslationResult } from "@/types";

export function TranslationDisplay() {
  const { recognitionResult, translationResult, isRecognizing, isTranslating, confirmationPending } = useSignStore();
  const { preferred_language, speech_rate, speech_pitch, speech_volume } = usePreferences();

  const speak = (text: string) => {
    if (typeof window === "undefined") return;
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang    = preferred_language;
    utt.rate    = speech_rate;
    utt.pitch   = speech_pitch;
    utt.volume  = speech_volume;
    window.speechSynthesis.speak(utt);
  };

  if (isRecognizing || isTranslating) {
    return (
      <StatusCard icon={<Loader2 size={18} className="animate-spin text-primary-500" />} label={
        isRecognizing ? "Recognising signs…" : "Translating…"
      } />
    );
  }

  if (!recognitionResult && !translationResult) {
    return (
      <StatusCard
        icon={<Info size={18} className="text-gray-400" />}
        label="Start signing to see the translation."
      />
    );
  }

  if (recognitionResult?.status === "MODEL_NOT_CONFIGURED") {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950 p-4">
        <div className="flex gap-2 text-amber-700 dark:text-amber-300">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Sign Recognition Unavailable</p>
            <p className="text-xs mt-1">
              No trained ISL model is configured. Please contact your administrator to set up model weights.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (recognitionResult?.status === "LOW_CONFIDENCE") {
    return (
      <div className="rounded-xl border border-orange-300 bg-orange-50 dark:bg-orange-950 p-4">
        <div className="flex gap-2 text-orange-700 dark:text-orange-300">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Signs Not Clear Enough</p>
            <p className="text-xs mt-1">
              Confidence: {(recognitionResult.confidence * 100).toFixed(0)}%. Please sign more clearly in good lighting.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (confirmationPending && translationResult) {
    return (
      <ConfirmationCard translation={translationResult} onSpeak={speak} />
    );
  }

  if (translationResult?.status === "SUCCESS" && translationResult.is_verified && translationResult.verified_text) {
    return (
      <ApprovedTranslation translation={translationResult} onSpeak={speak} />
    );
  }

  if (translationResult?.status === "PROVIDER_UNAVAILABLE") {
    return (
      <StatusCard
        icon={<AlertTriangle size={18} className="text-amber-500" />}
        label="All AI providers unavailable. Using offline AAC board for communication."
      />
    );
  }

  if (translationResult?.status === "SAFETY_REJECTED") {
    return (
      <StatusCard
        icon={<AlertTriangle size={18} className="text-red-500" />}
        label="Translation could not be verified. Please retry or use the AAC board."
      />
    );
  }

  return null;
}

function StatusCard({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex items-center gap-3">
      {icon}
      <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
    </div>
  );
}

function ApprovedTranslation({ translation, onSpeak }: { translation: TranslationResult; onSpeak: (t: string) => void }) {
  const text = translation.verified_text ?? translation.raw_text ?? "";
  return (
    <div className="rounded-xl border border-green-300 bg-green-50 dark:bg-green-950 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <CheckCircle size={14} className="text-green-600" />
            <span className="text-xs font-medium text-green-700 dark:text-green-300">
              Verified Translation
            </span>
            <span className="text-xs text-gray-400 ml-1">({translation.target_language})</span>
          </div>
          <p className="text-gray-900 dark:text-gray-100 font-medium">{text}</p>
          <p className="text-xs text-gray-400 mt-1">
            Confidence: {(translation.confidence * 100).toFixed(0)}% · via {translation.provider_used}
          </p>
        </div>
        <button
          onClick={() => onSpeak(text)}
          className="shrink-0 p-2 rounded-lg bg-green-600 text-white hover:bg-green-700"
          aria-label="Speak translation"
        >
          <Volume2 size={16} />
        </button>
      </div>
    </div>
  );
}

function ConfirmationCard({ translation, onSpeak }: { translation: TranslationResult; onSpeak: (t: string) => void }) {
  const text = translation.raw_text ?? "";
  const { setConfirmationPending, setTranslation } = useSignStore();

  return (
    <div className="rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950 p-4">
      <p className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
        ⚠️ Please Confirm
      </p>
      <p className="text-gray-900 dark:text-gray-100 font-medium mb-3">{text}</p>
      <div className="flex gap-2">
        <button
          onClick={() => {
            onSpeak(text);
            setConfirmationPending(false);
            setTranslation({ ...translation, is_verified: true, verified_text: text });
          }}
          className="flex-1 py-1.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700"
        >
          ✓ Confirm &amp; Speak
        </button>
        <button
          onClick={() => { setConfirmationPending(false); setTranslation(null); }}
          className="flex-1 py-1.5 rounded-lg border border-gray-300 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50"
        >
          ✗ Retry
        </button>
      </div>
    </div>
  );
}
