import Dexie, { type EntityTable } from "dexie";
import type { AACCard, AACCategory, UsageLog } from "@/types/aac";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";

class TapTalkDatabase extends Dexie {
  categories!: EntityTable<AACCategory, "id">;
  cards!: EntityTable<AACCard, "id">;
  usageLogs!: EntityTable<UsageLog, "id">;

  constructor() {
    super("TapTalkDB");
    this.version(1).stores({
      categories: "id, order",
      cards: "id, categoryId, order, isQuickNeed, usageCount",
      usageLogs: "++id, timestamp, language",
    });
  }
}

export const db = new TapTalkDatabase();

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!seedPromise) {
    seedPromise = (async () => {
      const catCount = await db.categories.count();
      if (catCount === 0) {
        await db.categories.bulkPut(DEFAULT_CATEGORIES);
      }
      const cardCount = await db.cards.count();
      if (cardCount === 0) {
        await db.cards.bulkPut(DEFAULT_CARDS);
      }
    })();
  }
  return seedPromise;
}

export async function resetDatabaseToDefaults(): Promise<void> {
  await db.transaction("rw", db.categories, db.cards, async () => {
    await db.categories.clear();
    await db.cards.clear();
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
    await db.cards.bulkPut(DEFAULT_CARDS);
  });
}
