"use client";

import { useSentenceBuilder } from "@/lib/store";

const QUICK_NEEDS = [
  { label: "HELP!", emoji: "🆘", urgent: true },
  { label: "Water",  emoji: "💧", urgent: false },
  { label: "Toilet", emoji: "🚻", urgent: false },
  { label: "Pain",   emoji: "😣", urgent: true },
  { label: "Doctor", emoji: "👨‍⚕️", urgent: true },
];

export function QuickNeedsBar() {
  const { append, speak, clear } = useSentenceBuilder();

  const handleQuickNeed = (label: string) => {
    clear();
    append(label);
    speak();
  };

  return (
    <div
      className="flex flex-wrap gap-2 px-4 py-2 bg-red-50 dark:bg-red-950 border-b border-red-200 dark:border-red-800"
      role="toolbar"
      aria-label="Quick communication needs"
    >
      <span className="text-xs font-semibold text-red-700 dark:text-red-300 self-center mr-1">
        Quick:
      </span>
      {QUICK_NEEDS.map((need) => (
        <button
          key={need.label}
          onClick={() => handleQuickNeed(need.label)}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium
            ${need.urgent
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 dark:bg-slate-800 dark:text-gray-200"
            }`}
          aria-label={`Quick: ${need.label}`}
        >
          {need.emoji} {need.label}
        </button>
      ))}
    </div>
  );
}
