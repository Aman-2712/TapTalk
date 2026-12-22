import Dexie, { type EntityTable } from "dexie";
import type { AACCard, AACCategory, UsageLog } from "@/types/aac";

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
