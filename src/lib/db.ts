import Dexie, { type EntityTable } from "dexie";
import type { AACCard, AACCategory, EyeGazeProfile, UsageLog } from "@/types/aac";
import { isWellFormedEyeGazeProfile } from "@/lib/eye-gaze/calibration";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";

class TapTalkDatabase extends Dexie {
  categories!: EntityTable<AACCategory, "id">;
  cards!: EntityTable<AACCard, "id">;
  usageLogs!: EntityTable<UsageLog, "id">;
  eyeGazeProfiles!: EntityTable<EyeGazeProfile, "id">;

  constructor() {
    super("TapTalkDB");
    this.version(1).stores({
      categories: "id, order",
      cards: "id, categoryId, order, isQuickNeed, usageCount",
      usageLogs: "++id, timestamp, language",
    });
    this.version(2).stores({
      categories: "id, order",
      cards: "id, categoryId, order, isQuickNeed, usageCount",
      usageLogs: "++id, timestamp, language",
      eyeGazeProfiles: "id, completedAt, valid",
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

export async function saveEyeGazeProfile(profile: EyeGazeProfile): Promise<void> {
  if (!isWellFormedEyeGazeProfile(profile)) {
    throw new Error("Only successfully verified eye-gaze profiles can be saved.");
  }
  await db.eyeGazeProfiles.put(profile);
}

export async function getLatestValidEyeGazeProfile(): Promise<EyeGazeProfile | null> {
  const profiles = await db.eyeGazeProfiles
    .orderBy("completedAt")
    .reverse()
    .toArray();
  return profiles.find(isWellFormedEyeGazeProfile) ?? null;
}

export async function invalidateEyeGazeProfile(id: string): Promise<void> {
  await db.eyeGazeProfiles.update(id, { valid: false });
}

export async function deleteEyeGazeProfile(id: string): Promise<void> {
  await db.eyeGazeProfiles.delete(id);
}
