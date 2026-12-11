export interface Idea {
  id: string;             // UUID
  content: string;        // Raw text note/idea
  createdAt: number;      // Timestamp
  isArchived?: boolean;
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface DailyTask {
  id: string;             // UUID
  ideaId?: string;        // Optional reference to original Idea
  title: string;
  date: string;           // Format: "YYYY-MM-DD"
  tier: "main" | "additional"; // 'main' = Top 3 slots, 'additional' = Extra tasks
  order: number;          // Sorting order within tier
  completed: boolean;
  loggedMinutes: number;  // Tracked via Effort Pills (+15, +30, +60)
  estimatedMinutes?: number;
  subtasks: SubTask[];    // Micro-task breakdown
  snoozeCount: number;    // Tracks how many times moved to tomorrow
  createdAt: number;
}

export interface DailyLog {
  date: string;           // Primary Key: "YYYY-MM-DD"
  completedCount: number;
  totalMinutesLogged: number;
  helpedTag?: string;     // Evening reflection tag (e.g., "Deep focus", "Small steps")
  blockerTag?: string;    // Evening reflection tag (e.g., "Meetings", "Distractions")
  note?: string;
}

export type MobileTab = "today" | "vault" | "stats";
export type ThemeMode = "light" | "dark";
