import Dexie, { type EntityTable } from "dexie";
import type { Idea, DailyTask, DailyLog } from "@/types";

export const DAILY_CAPACITY_MINUTES = 270; // 4.5 hours realistic daily focus capacity

export class FocusVaultDB extends Dexie {
  ideas!: EntityTable<Idea, "id">;
  tasks!: EntityTable<DailyTask, "id">;
  dailyLogs!: EntityTable<DailyLog, "date">;

  constructor() {
    super("FocusVaultDB");

    this.version(1).stores({
      ideas: "id, createdAt, isArchived",
      tasks: "id, ideaId, date, [date+tier], tier, order, completed, createdAt",
      dailyLogs: "date",
    });
  }

  /**
   * Alias for `tasks` table for compatibility across modules.
   */
  get dailyTasks(): EntityTable<DailyTask, "id"> {
    return this.tasks;
  }
}

export const db = new FocusVaultDB();

/**
 * Explicitly opens the IndexedDB connection on the client so the database
 * and stores (`ideas`, `tasks`, `dailyLogs`) are immediately visible in DevTools.
 */
export async function initializeDatabase(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!db.isOpen()) {
    await db.open();
  }
  return db.isOpen();
}
