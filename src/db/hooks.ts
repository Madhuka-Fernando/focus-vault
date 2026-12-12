"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { v4 as uuidv4 } from "uuid";
import { db, initializeDatabase } from "./db";
import type { DailyLog, DailyTask, Idea, SubTask } from "@/types";
import { getTodayDateString, shiftDateString } from "@/utils/dateUtils";

export const MAIN_PRIORITY_LIMIT = 3;

export async function addIdea(rawContent: string): Promise<Idea | null> {
  const content = rawContent.trim();
  if (!content) return null;

  const idea: Idea = {
    id: uuidv4(),
    content,
    createdAt: Date.now(),
    isArchived: false,
  };

  await db.ideas.add(idea);
  return idea;
}

export async function updateIdea(id: string, rawContent: string): Promise<void> {
  const content = rawContent.trim();
  if (!content) return;
  await db.ideas.update(id, { content });
}

export async function deleteIdea(id: string): Promise<void> {
  await db.ideas.delete(id);
}

/**
 * Recomputes `completedCount` and `totalMinutesLogged` for a given date
 * and upserts the corresponding `DailyLog` row.
 */
export async function syncDailyLogCounts(date: string): Promise<void> {
  const tasksForDate = await db.tasks.where("date").equals(date).toArray();
  const completedCount = tasksForDate.filter((t) => t.completed).length;
  const totalMinutesLogged = tasksForDate.reduce(
    (sum, t) => sum + (t.loggedMinutes || 0),
    0
  );

  const existing = await db.dailyLogs.get(date);
  if (
    tasksForDate.length === 0 &&
    !existing?.helpedTag &&
    !existing?.blockerTag &&
    !existing?.note
  ) {
    if (existing) {
      await db.dailyLogs.delete(date);
    }
    return;
  }

  await db.dailyLogs.put({
    ...existing,
    date,
    completedCount,
    totalMinutesLogged,
  });
}

/**
 * Normalizes 0-based `order` indices within both `main` and `additional` tiers for a date.
 */
async function normalizeTierOrders(date: string): Promise<void> {
  const tasksForDate = await db.tasks.where("date").equals(date).toArray();
  const mains = tasksForDate
    .filter((t) => t.tier === "main")
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
  const additionals = tasksForDate
    .filter((t) => t.tier === "additional")
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

  await Promise.all([
    ...mains.map((task, idx) =>
      task.order !== idx ? db.tasks.update(task.id, { order: idx }) : Promise.resolve(0)
    ),
    ...additionals.map((task, idx) =>
      task.order !== idx ? db.tasks.update(task.id, { order: idx }) : Promise.resolve(0)
    ),
  ]);
}

/**
 * Adds a brand-new task directly to Today's Board (either into a specific tier or auto-routed
 * to `main` when < 3 Main tasks exist, else `additional`).
 */
export async function addDailyTask(
  rawTitle: string,
  options?: {
    date?: string;
    preferredTier?: "main" | "additional";
    ideaId?: string;
  }
): Promise<DailyTask | null> {
  const title = rawTitle.trim();
  if (!title) return null;

  const date = options?.date || getTodayDateString();

  return db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const existingForDate = await db.tasks.where("date").equals(date).toArray();
    const mainTasks = existingForDate.filter((t) => t.tier === "main");
    const additionalTasks = existingForDate.filter((t) => t.tier === "additional");

    const canFitMain = mainTasks.length < MAIN_PRIORITY_LIMIT;
    const tier: "main" | "additional" =
      options?.preferredTier === "additional"
        ? "additional"
        : canFitMain
        ? "main"
        : "additional";

    const tierTasks = tier === "main" ? mainTasks : additionalTasks;
    const nextOrder =
      tierTasks.length > 0
        ? Math.max(...tierTasks.map((t) => t.order)) + 1
        : 0;

    const newTask: DailyTask = {
      id: uuidv4(),
      ideaId: options?.ideaId,
      title,
      date,
      tier,
      order: nextOrder,
      completed: false,
      loggedMinutes: 0,
      subtasks: [],
      snoozeCount: 0,
      createdAt: Date.now(),
    };

    await db.tasks.add(newTask);
    await normalizeTierOrders(date);
    await syncDailyLogCounts(date);
    return newTask;
  });
}

/**
 * Promotes an `Idea` from the Idea Vault into Today's Board:
 * - Fills an open Main Priority slot if < 3 Main tasks exist; otherwise adds to `additional`.
 * - Archives the source `Idea` so it moves cleanly from Vault -> Today.
 */
export async function promoteIdeaToToday(
  idea: Idea,
  date: string = getTodayDateString()
): Promise<DailyTask | null> {
  return db.transaction("rw", db.ideas, db.tasks, db.dailyLogs, async () => {
    const created = await addDailyTask(idea.content, {
      date,
      ideaId: idea.id,
    });
    if (created) {
      await db.ideas.update(idea.id, { isArchived: true });
    }
    return created;
  });
}

/**
 * Toggles completion state of a `DailyTask` and updates `DailyLog`.
 */
export async function toggleTaskCompleted(taskId: string): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    await db.tasks.update(taskId, { completed: !task.completed });
    await syncDailyLogCounts(task.date);
  });
}

/**
 * Updates a `DailyTask` title inline.
 */
export async function updateTaskTitle(
  taskId: string,
  rawTitle: string
): Promise<void> {
  const title = rawTitle.trim();
  if (!title) return;
  await db.tasks.update(taskId, { title });
}

/**
 * Promotes an `additional` task into the `main` tier:
 * - If < 3 Main tasks exist, moves directly into the next open Main slot.
 * - If 3 Main tasks already exist, swaps places with the 3rd Main slot (or last uncompleted Main task).
 */
export async function promoteAdditionalToMain(taskId: string): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const target = await db.tasks.get(taskId);
    if (!target || target.tier !== "additional") return;

    const tasksForDate = await db.tasks
      .where("date")
      .equals(target.date)
      .toArray();

    const mainTasks = tasksForDate
      .filter((t) => t.tier === "main")
      .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

    if (mainTasks.length < MAIN_PRIORITY_LIMIT) {
      await db.tasks.update(target.id, {
        tier: "main",
        order: mainTasks.length,
      });
    } else {
      // Swap with the 3rd Main Priority card (index 2)
      const swapCandidate = mainTasks[mainTasks.length - 1];
      await db.tasks.update(swapCandidate.id, {
        tier: "additional",
        order: -1, // Places swapped task at the top of Additional / Up Next
      });
      await db.tasks.update(target.id, {
        tier: "main",
        order: swapCandidate.order,
      });
    }

    await normalizeTierOrders(target.date);
  });
}

/**
 * Moves a `main` task down into the `additional` tier, freeing up a Main Priority slot.
 */
export async function demoteMainToAdditional(taskId: string): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const target = await db.tasks.get(taskId);
    if (!target || target.tier !== "main") return;

    await db.tasks.update(target.id, {
      tier: "additional",
      order: -1,
    });

    await normalizeTierOrders(target.date);
  });
}

/**
 * Gently returns a `DailyTask` back to the Idea Vault without guilt.
 */
export async function returnTaskToVault(taskId: string): Promise<void> {
  await db.transaction("rw", db.ideas, db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;

    if (task.ideaId) {
      const existingIdea = await db.ideas.get(task.ideaId);
      if (existingIdea) {
        await db.ideas.update(task.ideaId, {
          content: task.title,
          isArchived: false,
        });
      } else {
        await db.ideas.add({
          id: task.ideaId,
          content: task.title,
          createdAt: Date.now(),
          isArchived: false,
        });
      }
    } else {
      await db.ideas.add({
        id: uuidv4(),
        content: task.title,
        createdAt: Date.now(),
        isArchived: false,
      });
    }

    await db.tasks.delete(taskId);
    await normalizeTierOrders(task.date);
    await syncDailyLogCounts(task.date);
  });
}

/**
 * Permanently deletes a `DailyTask` from Today's Board.
 */
export async function deleteDailyTask(taskId: string): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    await db.tasks.delete(taskId);
    await normalizeTierOrders(task.date);
    await syncDailyLogCounts(task.date);
  });
}

/**
 * Logs positive or negative effort minutes on a `DailyTask` (clamped to >= 0)
 * and updates `DailyLog.totalMinutesLogged`.
 */
export async function logTaskEffort(
  taskId: string,
  deltaMinutes: number
): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const nextMinutes = Math.max(0, (task.loggedMinutes || 0) + deltaMinutes);
    await db.tasks.update(taskId, { loggedMinutes: nextMinutes });
    await syncDailyLogCounts(task.date);
  });
}

/**
 * Resets `loggedMinutes` on a `DailyTask` back to 0 and syncs `DailyLog`.
 */
export async function resetTaskEffort(taskId: string): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    await db.tasks.update(taskId, { loggedMinutes: 0 });
    await syncDailyLogCounts(task.date);
  });
}

/**
 * Appends a 15-min micro-step `SubTask` to a `DailyTask`.
 */
export async function addSubTask(
  taskId: string,
  rawTitle: string
): Promise<SubTask | null> {
  const title = rawTitle.trim();
  if (!title) return null;

  const newSubTask: SubTask = {
    id: uuidv4(),
    title,
    completed: false,
  };

  await db.transaction("rw", db.tasks, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const subtasks = [...(task.subtasks || []), newSubTask];
    await db.tasks.update(taskId, { subtasks });
  });

  return newSubTask;
}

/**
 * Toggles completion state of a micro-step `SubTask`.
 */
export async function toggleSubTask(
  taskId: string,
  subTaskId: string
): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const subtasks = (task.subtasks || []).map((st) =>
      st.id === subTaskId ? { ...st, completed: !st.completed } : st
    );
    await db.tasks.update(taskId, { subtasks });
  });
}

/**
 * Deletes a micro-step `SubTask` from a `DailyTask`.
 */
export async function deleteSubTask(
  taskId: string,
  subTaskId: string
): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const subtasks = (task.subtasks || []).filter((st) => st.id !== subTaskId);
    await db.tasks.update(taskId, { subtasks });
  });
}

/**
 * Guilt-Free Snooze ("Move to Tomorrow"):
 * Shifts `task.date` to tomorrow (`+1` day), increments `snoozeCount`,
 * respects tomorrow's Rule of 3 soft cap, and syncs `DailyLog` for both dates.
 */
export async function snoozeTaskToTomorrow(
  taskId: string
): Promise<{ previousDate: string; previousTier: "main" | "additional"; previousSnoozeCount: number; tomorrowDate: string } | null> {
  return db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return null;

    const previousDate = task.date;
    const previousTier = task.tier;
    const previousSnoozeCount = task.snoozeCount || 0;
    const tomorrowDate = shiftDateString(previousDate, 1);

    const tomorrowTasks = await db.tasks
      .where("date")
      .equals(tomorrowDate)
      .toArray();
    const tomorrowMainCount = tomorrowTasks.filter(
      (t) => t.tier === "main"
    ).length;

    const targetTier: "main" | "additional" =
      task.tier === "main" && tomorrowMainCount < MAIN_PRIORITY_LIMIT
        ? "main"
        : "additional";

    const tierTasks = tomorrowTasks.filter((t) => t.tier === targetTier);
    const nextOrder =
      tierTasks.length > 0
        ? Math.max(...tierTasks.map((t) => t.order)) + 1
        : 0;

    await db.tasks.update(taskId, {
      date: tomorrowDate,
      tier: targetTier,
      order: nextOrder,
      snoozeCount: previousSnoozeCount + 1,
    });

    await normalizeTierOrders(previousDate);
    await normalizeTierOrders(tomorrowDate);
    await syncDailyLogCounts(previousDate);
    await syncDailyLogCounts(tomorrowDate);

    return {
      previousDate,
      previousTier,
      previousSnoozeCount,
      tomorrowDate,
    };
  });
}

/**
 * Undoes a recent snooze, returning the task back to its previous date & snoozeCount.
 */
export async function undoSnoozeTask(
  taskId: string,
  previousDate: string,
  previousTier: "main" | "additional",
  previousSnoozeCount: number
): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const snoozedDate = task.date;

    const existingOnPrev = await db.tasks
      .where("date")
      .equals(previousDate)
      .toArray();
    const prevMains = existingOnPrev.filter((t) => t.tier === "main");
    const targetTier: "main" | "additional" =
      previousTier === "main" && prevMains.length < MAIN_PRIORITY_LIMIT
        ? "main"
        : "additional";

    await db.tasks.update(taskId, {
      date: previousDate,
      tier: targetTier,
      order: 999,
      snoozeCount: previousSnoozeCount,
    });

    await normalizeTierOrders(snoozedDate);
    await normalizeTierOrders(previousDate);
    await syncDailyLogCounts(snoozedDate);
    await syncDailyLogCounts(previousDate);
  });
}

/**
 * Moves a batch of past unfinished tasks (`task.date < todayDate`) onto `todayDate`,
 * filling open Main 3 slots first and placing any extras into `additional`.
 */
export async function movePastTasksToToday(
  taskIds: string[],
  todayDate: string = getTodayDateString()
): Promise<void> {
  if (taskIds.length === 0) return;

  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const affectedDates = new Set<string>([todayDate]);
    const todayTasks = await db.tasks.where("date").equals(todayDate).toArray();
    let openMainSlots = Math.max(
      0,
      MAIN_PRIORITY_LIMIT - todayTasks.filter((t) => t.tier === "main").length
    );

    const tasksToMove: DailyTask[] = [];
    for (const id of taskIds) {
      const found = await db.tasks.get(id);
      if (found && !found.completed && found.date !== todayDate) {
        tasksToMove.push(found);
        affectedDates.add(found.date);
      }
    }

    // Prioritize tasks that were previously `main` when filling open Main slots
    tasksToMove.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier === "main" ? -1 : 1;
      return a.order - b.order;
    });

    let appendOrder = 1000;
    for (const task of tasksToMove) {
      const nextTier: "main" | "additional" =
        openMainSlots > 0 ? "main" : "additional";
      if (nextTier === "main") openMainSlots -= 1;

      await db.tasks.update(task.id, {
        date: todayDate,
        tier: nextTier,
        order: appendOrder++,
      });
    }

    for (const d of affectedDates) {
      await normalizeTierOrders(d);
      await syncDailyLogCounts(d);
    }
  });
}

/**
 * Returns a batch of past unfinished tasks gently back to the Idea Vault.
 */
export async function returnPastTasksToVault(taskIds: string[]): Promise<void> {
  for (const id of taskIds) {
    await returnTaskToVault(id);
  }
}

export function useDatabaseReady() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    initializeDatabase()
      .then((opened) => {
        if (mounted) setIsReady(opened);
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Failed to initialize IndexedDB"
          );
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const counts = useLiveQuery(
    async () => {
      const [allIdeas, tasksCount, logsCount] = await Promise.all([
        db.ideas.toArray(),
        db.tasks.count(),
        db.dailyLogs.count(),
      ]);
      const activeIdeasCount = allIdeas.filter((idea) => !idea.isArchived).length;
      return {
        ideas: activeIdeasCount,
        tasks: tasksCount,
        dailyLogs: logsCount,
      };
    },
    [],
    { ideas: 0, tasks: 0, dailyLogs: 0 }
  );

  return { isReady, error, counts };
}

export function useIdeas(): Idea[] {
  return (
    useLiveQuery(
      async () => {
        const all = await db.ideas.orderBy("createdAt").reverse().toArray();
        return all.filter((idea) => !idea.isArchived);
      },
      [],
      []
    ) ?? []
  );
}

export function useDailyTasks(date: string): {
  mainTasks: DailyTask[];
  additionalTasks: DailyTask[];
  allTasks: DailyTask[];
  totalLoggedMinutes: number;
} {
  const allTasks =
    useLiveQuery(
      async () => {
        const list = await db.tasks.where("date").equals(date).toArray();
        return list.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
      },
      [date],
      []
    ) ?? [];

  const mainTasks = allTasks.filter((task) => task.tier === "main");
  const additionalTasks = allTasks.filter((task) => task.tier === "additional");
  const totalLoggedMinutes = allTasks.reduce(
    (sum, task) => sum + (task.loggedMinutes || 0),
    0
  );

  return {
    mainTasks,
    additionalTasks,
    allTasks,
    totalLoggedMinutes,
  };
}

export function useDailyLog(date: string): DailyLog | undefined {
  return useLiveQuery(() => db.dailyLogs.get(date), [date]);
}

/**
 * Reactively queries unfinished tasks from yesterday (or any earlier date `< todayDate`)
 * so the user is offered a calm 1-click "Move to Today" or "Return to Vault" banner.
 */
export function useUnfinishedPastTasks(todayDate: string): {
  tasks: DailyTask[];
  isAllFromYesterday: boolean;
} {
  const result = useLiveQuery(
    async () => {
      if (!todayDate || todayDate === "1970-01-01") {
        return { tasks: [] as DailyTask[], isAllFromYesterday: true };
      }
      const yesterdayDate = shiftDateString(todayDate, -1);
      const pastTasks = await db.tasks
        .where("date")
        .below(todayDate)
        .filter((t) => !t.completed)
        .toArray();

      pastTasks.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        if (a.tier !== b.tier) return a.tier === "main" ? -1 : 1;
        return a.order - b.order;
      });

      const isAllFromYesterday =
        pastTasks.length > 0 &&
        pastTasks.every((t) => t.date === yesterdayDate);

      return { tasks: pastTasks, isAllFromYesterday };
    },
    [todayDate],
    { tasks: [] as DailyTask[], isAllFromYesterday: true }
  );

  return result ?? { tasks: [], isAllFromYesterday: true };
}

/**
 * Saves the 30-second Evening Check-In reflection (`helpedTag`, `blockerTag`, `note`)
 * into `DailyLog` while preserving live `completedCount` and `totalMinutesLogged`.
 */
export async function saveEveningReflection(
  date: string,
  reflection: {
    helpedTag?: string;
    blockerTag?: string;
    note?: string;
  }
): Promise<void> {
  await db.transaction("rw", db.tasks, db.dailyLogs, async () => {
    const tasksForDate = await db.tasks.where("date").equals(date).toArray();
    const completedCount = tasksForDate.filter((t) => t.completed).length;
    const totalMinutesLogged = tasksForDate.reduce(
      (sum, t) => sum + (t.loggedMinutes || 0),
      0
    );

    const helpedTag = reflection.helpedTag?.trim() || undefined;
    const blockerTag = reflection.blockerTag?.trim() || undefined;
    const note = reflection.note?.trim() || undefined;

    await db.dailyLogs.put({
      date,
      completedCount,
      totalMinutesLogged,
      helpedTag,
      blockerTag,
      note,
    });
  });
}

/**
 * Reactively aggregates `DailyLog` and `DailyTask` activity across `[startDate, endDate]`
 * for the 12-week `ConsistencyGrid`.
 */
export function useConsistencyActivity(
  startDate: string,
  endDate: string
): Record<string, DailyLog> {
  const map = useLiveQuery(
    async () => {
      if (!startDate || !endDate || startDate === "1970-01-01") {
        return {} as Record<string, DailyLog>;
      }

      const [logs, tasks] = await Promise.all([
        db.dailyLogs
          .where("date")
          .between(startDate, endDate, true, true)
          .toArray(),
        db.tasks
          .where("date")
          .between(startDate, endDate, true, true)
          .toArray(),
      ]);

      const merged: Record<string, DailyLog> = {};

      for (const log of logs) {
        merged[log.date] = { ...log };
      }

      const taskAgg: Record<
        string,
        { completedCount: number; totalMinutesLogged: number }
      > = {};
      for (const task of tasks) {
        if (!taskAgg[task.date]) {
          taskAgg[task.date] = { completedCount: 0, totalMinutesLogged: 0 };
        }
        if (task.completed) taskAgg[task.date].completedCount += 1;
        taskAgg[task.date].totalMinutesLogged += task.loggedMinutes || 0;
      }

      for (const [date, agg] of Object.entries(taskAgg)) {
        const existing = merged[date];
        merged[date] = {
          date,
          completedCount: Math.max(
            agg.completedCount,
            existing?.completedCount ?? 0
          ),
          totalMinutesLogged: Math.max(
            agg.totalMinutesLogged,
            existing?.totalMinutesLogged ?? 0
          ),
          helpedTag: existing?.helpedTag,
          blockerTag: existing?.blockerTag,
          note: existing?.note,
        };
      }

      return merged;
    },
    [startDate, endDate],
    {} as Record<string, DailyLog>
  );

  return map ?? {};
}

export interface FocusVaultBackupPayload {
  app: "FocusVault";
  version: 1;
  exportedAt: string;
  ideas: Idea[];
  dailyTasks: DailyTask[];
  dailyLogs: DailyLog[];
}

/**
 * Exports all Dexie tables (`ideas`, `dailyTasks` / `tasks`, `dailyLogs`) as a clean JSON backup object.
 */
export async function exportVaultBackupData(): Promise<FocusVaultBackupPayload> {
  const [ideas, dailyTasks, dailyLogs] = await Promise.all([
    db.ideas.toArray(),
    db.tasks.toArray(),
    db.dailyLogs.toArray(),
  ]);

  return {
    app: "FocusVault",
    version: 1,
    exportedAt: new Date().toISOString(),
    ideas,
    dailyTasks,
    dailyLogs,
  };
}

/**
 * Atomically restores all Dexie tables (`ideas`, `dailyTasks` / `tasks`, `dailyLogs`) from a JSON backup string.
 */
export async function importVaultBackupData(rawJson: string): Promise<{
  ideasCount: number;
  tasksCount: number;
  logsCount: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Invalid JSON file. Please select a valid FocusVault backup.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Backup file structure is unrecognized.");
  }

  const root = parsed as Record<string, unknown>;
  const container =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const rawIdeas = container.ideas;
  const rawTasks = container.dailyTasks ?? container.tasks;
  const rawLogs = container.dailyLogs;

  if (
    !Array.isArray(rawIdeas) &&
    !Array.isArray(rawTasks) &&
    !Array.isArray(rawLogs)
  ) {
    throw new Error(
      "Backup file must contain ideas, dailyTasks (or tasks), or dailyLogs arrays."
    );
  }

  const ideas: Idea[] = Array.isArray(rawIdeas)
    ? rawIdeas
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.content === "string")
        )
        .map((item) => ({
          id: String(item.id),
          content: String(item.content),
          createdAt:
            typeof item.createdAt === "number" ? item.createdAt : Date.now(),
          isArchived: Boolean(item.isArchived),
        }))
    : [];

  const tasks: DailyTask[] = Array.isArray(rawTasks)
    ? rawTasks
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(
              item &&
                typeof item === "object" &&
                typeof item.id === "string" &&
                typeof item.title === "string" &&
                typeof item.date === "string"
            )
        )
        .map((item, index) => ({
          id: String(item.id),
          ideaId:
            typeof item.ideaId === "string" ? item.ideaId : undefined,
          title: String(item.title),
          date: String(item.date),
          tier: item.tier === "additional" ? "additional" : "main",
          order: typeof item.order === "number" ? item.order : index,
          completed: Boolean(item.completed),
          loggedMinutes:
            typeof item.loggedMinutes === "number" ? item.loggedMinutes : 0,
          estimatedMinutes:
            typeof item.estimatedMinutes === "number"
              ? item.estimatedMinutes
              : undefined,
          subtasks: Array.isArray(item.subtasks)
            ? item.subtasks
                .filter(
                  (st): st is Record<string, unknown> =>
                    Boolean(
                      st &&
                        typeof st === "object" &&
                        typeof st.id === "string" &&
                        typeof st.title === "string"
                    )
                )
                .map((st) => ({
                  id: String(st.id),
                  title: String(st.title),
                  completed: Boolean(st.completed),
                }))
            : [],
          snoozeCount:
            typeof item.snoozeCount === "number" ? item.snoozeCount : 0,
          createdAt:
            typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        }))
    : [];

  const dailyLogs: DailyLog[] = Array.isArray(rawLogs)
    ? rawLogs
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(
              item && typeof item === "object" && typeof item.date === "string"
            )
        )
        .map((item) => ({
          date: String(item.date),
          completedCount:
            typeof item.completedCount === "number" ? item.completedCount : 0,
          totalMinutesLogged:
            typeof item.totalMinutesLogged === "number"
              ? item.totalMinutesLogged
              : 0,
          helpedTag:
            typeof item.helpedTag === "string" ? item.helpedTag : undefined,
          blockerTag:
            typeof item.blockerTag === "string" ? item.blockerTag : undefined,
          note: typeof item.note === "string" ? item.note : undefined,
        }))
    : [];

  await db.transaction("rw", db.ideas, db.tasks, db.dailyLogs, async () => {
    await Promise.all([
      db.ideas.clear(),
      db.tasks.clear(),
      db.dailyLogs.clear(),
    ]);
    if (ideas.length > 0) await db.ideas.bulkPut(ideas);
    if (tasks.length > 0) await db.tasks.bulkPut(tasks);
    if (dailyLogs.length > 0) await db.dailyLogs.bulkPut(dailyLogs);
  });

  return {
    ideasCount: ideas.length,
    tasksCount: tasks.length,
    logsCount: dailyLogs.length,
  };
}

/**
 * Reactively returns total record counts across all 3 Dexie tables (`ideas`, `tasks`, `dailyLogs`).
 */
export function useBackupTableCounts(): {
  ideas: number;
  dailyTasks: number;
  dailyLogs: number;
} {
  return (
    useLiveQuery(
      async () => {
        const [ideas, dailyTasks, dailyLogs] = await Promise.all([
          db.ideas.count(),
          db.tasks.count(),
          db.dailyLogs.count(),
        ]);
        return { ideas, dailyTasks, dailyLogs };
      },
      [],
      { ideas: 0, dailyTasks: 0, dailyLogs: 0 }
    ) ?? { ideas: 0, dailyTasks: 0, dailyLogs: 0 }
  );
}
