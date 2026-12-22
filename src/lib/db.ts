import Dexie, { type EntityTable } from "dexie";
import type {
  AACCard,
  AACCategory,
  EmergencyContact,
  EyeGazeProfile,
  UsageLog,
} from "@/types/aac";
import { isWellFormedEyeGazeProfile } from "@/lib/eye-gaze/calibration";
import { DEFAULT_CARDS, DEFAULT_CATEGORIES } from "@/data/defaultVocabulary";

export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: "ec-1",
    name: "Emergency Contact 1",
    relation: "Primary Caregiver",
    phone: "9392798375",
    email: "shaiknadeem271226@gmail.com",
    distanceM: 12,
    isDemo: true,
    order: 1,
  },
  {
    id: "ec-2",
    name: "Emergency Contact 2",
    relation: "Team / Caregiver",
    phone: "7995725633",
    email: "mohanteja8019@gmail.com",
    distanceM: 28,
    isDemo: true,
    order: 2,
  },
  {
    id: "ec-3",
    name: "Emergency Contact 3",
    relation: "Team / Helper",
    phone: "9515818266",
    email: "udayasridevara23@gmail.com",
    distanceM: 55,
    isDemo: true,
    order: 3,
  },
  {
    id: "ec-4",
    name: "Emergency Contact 4",
    relation: "Team / Backup",
    phone: "9030263145",
    email: "kozomittuyuishi@gmail.com",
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
      emergencyContacts: "id, order, phone",
    });
    this.version(3).stores({
      categories: "id, order",
      cards: "id, categoryId, order, isQuickNeed, usageCount",
      usageLogs: "++id, timestamp, language",
      emergencyContacts: "id, order, phone",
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

export async function saveEyeGazeProfile(profile: EyeGazeProfile): Promise<void> {
  if (!isWellFormedEyeGazeProfile(profile)) {
    const p = profile as Partial<EyeGazeProfile>;
    const reasons: string[] = [];
    if (!p.valid) reasons.push("valid!=true");
    if (!p.verification?.passed) reasons.push("verification.passed!=true");
    if (![p.mapping?.x, p.mapping?.y].every((c) => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite))) {
      reasons.push("non-finite mapping coefficients");
    }
    if (p.sampleMetadata?.calibrationTargetCount !== 9) reasons.push(`calibrationTargetCount=${p.sampleMetadata?.calibrationTargetCount}`);
    if (p.sampleMetadata?.verificationTargetCount !== 4) reasons.push(`verificationTargetCount=${p.sampleMetadata?.verificationTargetCount}`);
    throw new Error(`Profile validation failed (${reasons.join(", ") || "malformed profile"}).`);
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
