"use client";

import { useSentenceBuilder } from "@/lib/store";
import { Volume2, Trash2 } from "lucide-react";

export function SentenceStrip() {
  const { words, remove, clear, speak } = useSentenceBuilder();

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3">
      <div className="sentence-strip mb-2 min-h-12">
        {words.length === 0 ? (
          <span className="text-gray-400 text-sm italic">
            Tap cards to build a sentence…
          </span>
        ) : (
          words.map((word, i) => (
            <button
              key={i}
              className="word-chip"
              onClick={() => remove(i)}
              title={`Remove "${word}"`}
              aria-label={`Remove ${word}`}
            >
              {word} ×
            </button>
          ))
        )}
      </div>

      <div className="flex gap-2 justify-end">
        <button
          onClick={clear}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm
                     text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700"
          aria-label="Clear sentence"
        >
          <Trash2 size={14} /> Clear
        </button>
        <button
          onClick={speak}
          disabled={words.length === 0}
          className="flex items-center gap-1 px-4 py-1.5 rounded-lg text-sm font-medium
                     bg-primary-600 text-white hover:bg-primary-700
                     disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Speak sentence"
        >
          <Volume2 size={14} /> Speak
        </button>
      </div>
    </div>
  );
}
