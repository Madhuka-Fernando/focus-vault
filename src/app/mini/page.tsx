"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Maximize2, Pin } from "lucide-react";
import {
  MAIN_PRIORITY_LIMIT,
  logTaskEffort,
  toggleTaskCompleted,
  useDailyTasks,
} from "@/db/hooks";
import {
  formatHours,
  formatLoggedDuration,
  getTodayDateString,
} from "@/utils/dateUtils";
import {
  enterMiniBarWindow,
  fitMiniBarToContentHeight,
  isTauriRuntime,
  restoreFullWorkspaceWindow,
} from "@/utils/tauriWindow";

export default function MiniBarPage() {
  const router = useRouter();
  const [todayKey, setTodayKey] = useState<string>("");
  const [isTauri, setIsTauri] = useState<boolean>(false);
  const [flashedTaskId, setFlashedTaskId] = useState<string | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTodayKey(getTodayDateString());
    const tauriDetected = isTauriRuntime();
    setIsTauri(tauriDetected);

    if (tauriDetected) {
      void enterMiniBarWindow().then(() => {
        if (contentRef.current) {
          const exactHeight = contentRef.current.getBoundingClientRect().height;
          void fitMiniBarToContentHeight(exactHeight);
        }
      });
    }

    return () => {
      if (flashTimerRef.current) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const resolvedDate = todayKey || "1970-01-01";
  const { mainTasks, totalLoggedMinutes } = useDailyTasks(resolvedDate);
  const visibleMainTasks = mainTasks.slice(0, MAIN_PRIORITY_LIMIT);
  const emptySlotsCount = Math.max(
    0,
    MAIN_PRIORITY_LIMIT - visibleMainTasks.length
  );

  useEffect(() => {
    if (!isTauri || !contentRef.current) return;
    const exactHeight = contentRef.current.getBoundingClientRect().height;
    void fitMiniBarToContentHeight(exactHeight);
  }, [isTauri, visibleMainTasks.length]);

  const handleExpand = async () => {
    await restoreFullWorkspaceWindow();
    router.push("/");
  };

  const handleLogThirtyMinutes = async (taskId: string) => {
    setFlashedTaskId(taskId);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlashedTaskId(null);
    }, 320);

    await logTaskEffort(taskId, 30);
  };

  const miniBarContent = (
    <div
      ref={contentRef}
      className={`${
        isTauri
          ? "w-full"
          : "w-[350px] rounded-lg bg-canvas-parchment dark:bg-surface-dark-card border border-hairline-light dark:border-border-dark shadow-floating"
      } flex flex-col justify-start px-[14px] py-[14px] select-none`}
    >
      {/* Slim Draggable Header: "Today's Focus" + Expand Button */}
      <div
        data-tauri-drag-region
        className="h-[24px] flex items-center justify-between gap-2 shrink-0"
      >
        <div
          data-tauri-drag-region
          className="flex items-center gap-1.5 min-w-0"
        >
          <Pin
            size={12}
            strokeWidth={2.2}
            className="shrink-0 text-accent-blue pointer-events-none"
          />
          <span
            data-tauri-drag-region
            className="text-caption-strong font-semibold text-ink-light dark:text-text-emphasis-dark whitespace-nowrap"
          >
            Today&apos;s Focus
          </span>
          <span
            data-tauri-drag-region
            className="text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums whitespace-nowrap"
          >
            · {formatHours(totalLoggedMinutes)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleExpand()}
          aria-label="Expand to full workspace"
          title="Expand to full workspace"
          className="inline-flex h-[24px] items-center gap-1 px-2.5 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-fine-print font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150 shrink-0"
        >
          <Maximize2 size={11} strokeWidth={2.1} className="text-accent-blue" />
          <span className="leading-none">Expand</span>
        </button>
      </div>

      {/* Main 3 Priority Rows ONLY (14px / 600 title + circular checkbox + single [+30m] pill) */}
      <div className="mt-2.5 flex flex-col gap-[6px]">
        {visibleMainTasks.map((task) => {
          const isFlashed = flashedTaskId === task.id;
          return (
            <div
              key={task.id}
              className={`h-[40px] rounded-md bg-canvas-light dark:bg-surface-dark-elevated border border-hairline-light dark:border-border-dark px-2.5 flex items-center justify-between gap-2 transition-opacity duration-200 ${
                task.completed ? "opacity-[0.55]" : "opacity-100"
              }`}
            >
              {/* Checkbox + 14px Semibold Title */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.completed}
                  aria-label={`Mark "${task.title}" as ${
                    task.completed ? "incomplete" : "completed"
                  }`}
                  onClick={() => void toggleTaskCompleted(task.id)}
                  className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full active:scale-95 transition-all duration-150 ${
                    task.completed
                      ? "bg-accent-green-border border border-accent-green-border text-white dark:bg-accent-green dark:border-accent-green dark:text-on-accent-green"
                      : "border-[1.5px] border-ink-subtle/65 dark:border-border-dark-muted hover:border-accent-green-border dark:hover:border-accent-green bg-transparent"
                  }`}
                >
                  {task.completed && <Check size={11} strokeWidth={2.7} />}
                </button>

                <span
                  title={task.title}
                  className={`text-caption-strong font-semibold truncate transition-colors duration-200 ${
                    task.completed
                      ? "line-through decoration-ink-subtle dark:decoration-text-silver text-ink-light-muted dark:text-text-silver"
                      : "text-ink-light dark:text-text-base-dark"
                  }`}
                >
                  {task.title}
                </span>
              </div>

              {/* Logged Duration Indicator + Single [+30m] Effort Pill */}
              <div className="flex items-center gap-1.5 shrink-0">
                {task.loggedMinutes > 0 && (
                  <span className="text-fine-print font-semibold text-accent-green-border dark:text-accent-green tabular-nums whitespace-nowrap">
                    {formatLoggedDuration(task.loggedMinutes)}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void handleLogThirtyMinutes(task.id)}
                  aria-label={`Log +30m on "${task.title}"`}
                  title="Log 30 minutes"
                  className={`inline-flex items-center rounded-pill border px-2.5 py-[4px] text-pill-label font-semibold tabular-nums leading-none active:scale-95 transition-all duration-150 ${
                    isFlashed
                      ? "bg-accent-green-tint-light dark:bg-accent-green-tint-dark border-accent-green-border/40 dark:border-accent-green/40 text-accent-green-border dark:text-accent-green"
                      : "bg-surface-pearl dark:bg-surface-dark-mid border-hairline-light dark:border-border-dark text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-card dark:hover:text-text-base-dark"
                  }`}
                >
                  +30m
                </button>
              </div>
            </div>
          );
        })}

        {/* Remaining Empty Priority Slots (< 3) */}
        {Array.from({ length: emptySlotsCount }).map((_, idx) => {
          const slotNumber = visibleMainTasks.length + idx + 1;
          return (
            <button
              key={`mini-empty-${slotNumber}`}
              type="button"
              onClick={() => void handleExpand()}
              title="Expand to pick or add a priority"
              className="h-[40px] w-full rounded-md border border-dashed border-ink-subtle/40 dark:border-border-dark-muted px-2.5 flex items-center justify-between text-fine-print font-normal text-ink-subtle dark:text-text-silver hover:bg-surface-pearl/70 dark:hover:bg-surface-dark-elevated/60 active:scale-[0.99] transition-all duration-150"
            >
              <span>Priority #{slotNumber} open</span>
              <span className="text-accent-blue font-semibold">Pick →</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (isTauri) {
    return (
      <div className="min-h-screen w-screen overflow-hidden bg-canvas-parchment dark:bg-surface-dark-card">
        {miniBarContent}
      </div>
    );
  }

  // Web Browser Preview Wrapper
  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-canvas-parchment dark:bg-canvas-dark">
      {miniBarContent}
      <p className="mt-3 text-fine-print font-normal text-ink-subtle dark:text-text-silver text-center">
        Desktop Mini-Bar · Floats always-on-top in Tauri Desktop
      </p>
    </main>
  );
}
