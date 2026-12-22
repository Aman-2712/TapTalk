/**
 * Dexie IndexedDB for offline-first AAC data.
 * All AAC data persists locally — no network required for core AAC functionality.
 */

import Dexie, { type Table } from "dexie";
import type { AACCard, AACCategory, CalibrationProfile, GazeSettings, UserPreferences } from "@/types";

interface StoredSession {
  id: string;
  startedAt: Date;
  targetLanguage: string;
  recognitionHistory: Array<{ id: string; status: string; confidence: number; timestamp: Date }>;
}

class TapTalkDB extends Dexie {
  aacCards!: Table<AACCard>;
  aacCategories!: Table<AACCategory>;
  preferences!: Table<UserPreferences & { id: number }>;
  sessions!: Table<StoredSession>;
  pendingFeedback!: Table<{ id?: number; payload: object; createdAt: Date }>;
  calibrationProfiles!: Table<CalibrationProfile>;
  gazeSettings!: Table<GazeSettings & { id: number }>;
  savedPhrases!: Table<{ id: string; text: string; language: string; usageCount: number }>;

  constructor() {
    super("TapTalkDB");

    this.version(1).stores({
      aacCards:        "id, category, label",
      aacCategories:   "id, name",
      preferences:     "++id",
      sessions:        "id, startedAt",
      pendingFeedback: "++id, createdAt",
    });

    this.version(2).stores({
      calibrationProfiles: "id, calibrationStatus, completedAt",
      gazeSettings: "++id",
      savedPhrases: "id, language, usageCount",
    });
  }
}

export const db = new TapTalkDB();

// ── Default AAC vocabulary ────────────────────────────────────────────────────

export async function seedDefaultVocabulary() {
  const count = await db.aacCards.count();
  if (count > 0) return; // Already seeded

  const defaults: AACCard[] = [
    { id: "aac-yes",       label: "Yes",        category: "basic",     isCustom: false },
    { id: "aac-no",        label: "No",         category: "basic",     isCustom: false },
    { id: "aac-help",      label: "Help",       category: "emergency", isCustom: false },
    { id: "aac-water",     label: "Water",      category: "needs",     isCustom: false },
    { id: "aac-food",      label: "Food",       category: "needs",     isCustom: false },
    { id: "aac-pain",      label: "Pain",       category: "health",    isCustom: false },
    { id: "aac-toilet",    label: "Toilet",     category: "needs",     isCustom: false },
    { id: "aac-medicine",  label: "Medicine",   category: "health",    isCustom: false },
    { id: "aac-home",      label: "Home",       category: "places",    isCustom: false },
    { id: "aac-hospital",  label: "Hospital",   category: "places",    isCustom: false },
    { id: "aac-happy",     label: "Happy",      category: "feelings",  isCustom: false },
    { id: "aac-sad",       label: "Sad",        category: "feelings",  isCustom: false },
  ];

  await db.aacCards.bulkAdd(defaults);
}
