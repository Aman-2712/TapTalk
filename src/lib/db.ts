import Dexie, { type EntityTable } from "dexie";
import type {
  AACCard,
  AACCategory,
  EmergencyContact,
  UsageLog,
} from "@/types/aac";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";

export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: "ec-1",
    name: "Emergency Contact 1",
    relation: "Primary Caregiver",
    phone: "9392798375",
    distanceM: 12,
    isDemo: true,
    order: 1,
  },
  {
    id: "ec-2",
    name: "Emergency Contact 2",
    relation: "Family Member",
    phone: "7995725633",
    distanceM: 28,
    isDemo: true,
    order: 2,
  },
  {
    id: "ec-3",
    name: "Emergency Contact 3",
    relation: "Nearby Helper",
    phone: "9515818266",
    distanceM: 55,
    isDemo: true,
    order: 3,
  },
  {
    id: "ec-4",
    name: "Emergency Contact 4",
    relation: "Backup Contact",
    phone: "9030263145",
    distanceM: 90,
    isDemo: true,
    order: 4,
  },
];

class TapTalkDatabase extends Dexie {
  categories!: EntityTable<AACCategory, "id">;
  cards!: EntityTable<AACCard, "id">;
  usageLogs!: EntityTable<UsageLog, "id">;
  emergencyContacts!: EntityTable<EmergencyContact, "id">;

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
      emergencyContacts: "id, order, phone",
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
      const ecCount = await db.emergencyContacts.count();
      if (ecCount === 0) {
        await db.emergencyContacts.bulkPut(DEFAULT_EMERGENCY_CONTACTS);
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

export async function resetEmergencyContactsToDefaults(): Promise<void> {
  await db.transaction("rw", db.emergencyContacts, async () => {
    await db.emergencyContacts.clear();
    await db.emergencyContacts.bulkPut(DEFAULT_EMERGENCY_CONTACTS);
  });
}
