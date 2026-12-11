"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { v4 as uuidv4 } from "uuid";
import { db, initializeDatabase } from "./db";
import type { DailyLog, DailyTask, Idea } from "@/types";
import { getTodayDateString } from "@/utils/dateUtils";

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
