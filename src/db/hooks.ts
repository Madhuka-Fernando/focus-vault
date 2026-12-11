"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, initializeDatabase } from "./db";
import type { DailyLog, DailyTask, Idea } from "@/types";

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
          setError(err instanceof Error ? err.message : "Failed to initialize IndexedDB");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const counts = useLiveQuery(
    async () => {
      const [ideasCount, tasksCount, logsCount] = await Promise.all([
        db.ideas.count(),
        db.tasks.count(),
        db.dailyLogs.count(),
      ]);
      return {
        ideas: ideasCount,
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
        return list.sort((a, b) => a.order - b.order);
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
