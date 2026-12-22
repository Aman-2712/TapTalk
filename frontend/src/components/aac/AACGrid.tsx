"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { useSentenceBuilder, usePreferences } from "@/lib/store";
import type { AACCard } from "@/types";

const GRID_SIZES: Record<string, { cols: number }> = {
  "2x2": { cols: 2 },
  "3x3": { cols: 3 },
  "4x4": { cols: 4 },
  "5x5": { cols: 5 },
  "6x6": { cols: 6 },
};

export function AACGrid() {
  const { aac_grid_size } = usePreferences();
  const { append } = useSentenceBuilder();
  const cards = useLiveQuery(() => db.aacCards.toArray(), []);

  const { cols } = GRID_SIZES[aac_grid_size] ?? { cols: 4 };

  if (!cards) {
    return <div className="p-4 text-gray-400">Loading AAC board…</div>;
  }

  return (
    <div
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="AAC communication board"
    >
      {cards.map((card: AACCard) => (
        <button
          key={card.id}
          className={card.category === "emergency" ? "aac-card-emergency" : "aac-card"}
          onClick={() => append(card.label)}
          aria-label={`Add ${card.label} to sentence`}
        >
          <span className="text-2xl" role="img" aria-hidden>
            {getCategoryEmoji(card.category)}
          </span>
          <span className="text-sm font-medium mt-1 text-center leading-tight">
            {card.label}
          </span>
        </button>
      ))}
    </div>
  );
}

function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    basic: "✅",
    emergency: "🆘",
    needs: "💧",
    health: "🏥",
    places: "📍",
    feelings: "😊",
  };
  return map[category] ?? "💬";
}
