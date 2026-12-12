"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CornerUpLeft, Plus, RotateCcw, Sun, X } from "lucide-react";
import {
  MAIN_PRIORITY_LIMIT,
  addDailyTask,
  addSubTask,
  deleteDailyTask,
  deleteSubTask,
  demoteMainToAdditional,
  logTaskEffort,
  movePastTasksToToday,
  promoteAdditionalToMain,
  resetTaskEffort,
  returnPastTasksToVault,
  returnTaskToVault,
  snoozeTaskToTomorrow,
  toggleSubTask,
  toggleTaskCompleted,
  undoSnoozeTask,
  updateTaskTitle,
  useDailyTasks,
  useUnfinishedPastTasks,
} from "@/db/hooks";
import type { DailyTask } from "@/types";
import { getTodayDateString } from "@/utils/dateUtils";
import { TaskCard } from "./TaskCard";

interface TodayBoardProps {
  date: string;
}

interface SnoozeFeedback {
  taskId: string;
  title: string;
  previousDate: string;
  previousTier: "main" | "additional";
  previousSnoozeCount: number;
}

export function TodayBoard({ date }: TodayBoardProps) {
  const { mainTasks, additionalTasks } = useDailyTasks(date);
  const { tasks: pastUnfinishedTasks, isAllFromYesterday } =
    useUnfinishedPastTasks(date);

  const [activeEmptySlot, setActiveEmptySlot] = useState<number | null>(null);
  const [slotDraft, setSlotDraft] = useState("");
  const slotInputRef = useRef<HTMLInputElement>(null);

  const [isAddingAdditional, setIsAddingAdditional] = useState(false);
  const [additionalDraft, setAdditionalDraft] = useState("");
  const additionalInputRef = useRef<HTMLInputElement>(null);

  const [snoozeFeedback, setSnoozeFeedback] = useState<SnoozeFeedback | null>(
    null
  );
  const snoozeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openSlotsCount = Math.max(0, MAIN_PRIORITY_LIMIT - mainTasks.length);
  const isMainFull = mainTasks.length >= MAIN_PRIORITY_LIMIT;
  const completedMainCount = mainTasks.filter((t) => t.completed).length;
  const showDemoteOnMain = isMainFull || additionalTasks.length > 0;

  useEffect(() => {
    if (activeEmptySlot !== null && slotInputRef.current) {
      slotInputRef.current.focus();
    }
  }, [activeEmptySlot]);

  useEffect(() => {
    if (isAddingAdditional && additionalInputRef.current) {
      additionalInputRef.current.focus();
    }
  }, [isAddingAdditional]);

  useEffect(() => {
    return () => {
      if (snoozeTimerRef.current) {
        clearTimeout(snoozeTimerRef.current);
      }
    };
  }, []);

  const handleEmptySlotSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = slotDraft.trim();
    if (!trimmed) {
      setActiveEmptySlot(null);
      return;
    }

    setSlotDraft("");
    setActiveEmptySlot(null);
    const targetDate = date === "1970-01-01" ? getTodayDateString() : date;
    await addDailyTask(trimmed, {
      date: targetDate,
      preferredTier: "main",
    });
  };

  const handleAdditionalSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = additionalDraft.trim();
    if (!trimmed) return;

    setAdditionalDraft("");
    additionalInputRef.current?.focus();

    const targetDate = date === "1970-01-01" ? getTodayDateString() : date;
    await addDailyTask(trimmed, {
      date: targetDate,
      preferredTier: "additional",
    });
  };

  const handleSnooze = async (task: DailyTask) => {
    const result = await snoozeTaskToTomorrow(task.id);
    if (!result) return;

    if (snoozeTimerRef.current) {
      clearTimeout(snoozeTimerRef.current);
    }

    setSnoozeFeedback({
      taskId: task.id,
      title: task.title,
      previousDate: result.previousDate,
      previousTier: result.previousTier,
      previousSnoozeCount: result.previousSnoozeCount,
    });

    snoozeTimerRef.current = setTimeout(() => {
      setSnoozeFeedback(null);
    }, 6000);
  };

  const handleUndoSnooze = async () => {
    if (!snoozeFeedback) return;
    const snapshot = snoozeFeedback;
    setSnoozeFeedback(null);
    if (snoozeTimerRef.current) {
      clearTimeout(snoozeTimerRef.current);
    }
    await undoSnoozeTask(
      snapshot.taskId,
      snapshot.previousDate,
      snapshot.previousTier,
      snapshot.previousSnoozeCount
    );
  };

  const handleMoveYesterdayToToday = async () => {
    const targetDate = date === "1970-01-01" ? getTodayDateString() : date;
    const ids = pastUnfinishedTasks.map((t) => t.id);
    await movePastTasksToToday(ids, targetDate);
  };

  const handleReturnYesterdayToVault = async () => {
    const ids = pastUnfinishedTasks.map((t) => t.id);
    await returnPastTasksToVault(ids);
  };

  return (
    <div className="space-y-6">
      {/* YESTERDAY'S UNFINISHED TASKS CALM ROLLOVER BANNER (design.md v3.0.0: #ffa42b + rgba(255, 164, 43, 0.14) tint) */}
      {pastUnfinishedTasks.length > 0 && (
        <div
          role="region"
          aria-label="Unfinished tasks rollover"
          className="rounded-lg bg-warning-orange-tint border border-warning-orange/30 px-[24px] py-[18px]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sun
                  size={16}
                  strokeWidth={2}
                  className="shrink-0 text-warning-orange"
                />
                <p className="text-body-strong font-semibold text-ink-light dark:text-warning-orange">
                  You have {pastUnfinishedTasks.length} unfinished{" "}
                  {pastUnfinishedTasks.length === 1 ? "task" : "tasks"} from{" "}
                  {isAllFromYesterday ? "yesterday" : "earlier days"}
                </p>
              </div>
              <p className="mt-1 pl-6 text-caption font-normal text-ink-light-muted dark:text-text-near-white truncate">
                {pastUnfinishedTasks.map((t) => t.title).join(" · ")}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
              <button
                type="button"
                onClick={() => void handleMoveYesterdayToToday()}
                className="inline-flex h-9 items-center gap-1.5 px-3.5 rounded-pill bg-accent-green text-pill-label font-semibold text-on-accent-green active:scale-95 transition-transform duration-150"
              >
                <ArrowRight size={13} strokeWidth={2.3} />
                <span className="leading-none">Move to Today</span>
              </button>

              <button
                type="button"
                onClick={() => void handleReturnYesterdayToVault()}
                className="inline-flex h-9 items-center gap-1.5 px-3.5 rounded-pill bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light dark:text-text-near-white hover:bg-surface-pearl dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
              >
                <CornerUpLeft size={13} strokeWidth={2} />
                <span className="leading-none">Return to Vault</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CALM SNOOZE CONFIRMATION PILL WITH 1-CLICK UNDO */}
      {snoozeFeedback && (
        <div
          role="status"
          className="rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark px-4 py-2 flex items-center justify-between gap-3"
        >
          <span className="text-caption font-normal text-ink-light-muted dark:text-text-near-white truncate">
            Moved &ldquo;{snoozeFeedback.title}&rdquo; to tomorrow.
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleUndoSnooze()}
              className="inline-flex items-center gap-1 rounded-pill bg-canvas-light dark:bg-surface-dark-elevated border border-hairline-light dark:border-border-dark px-3 py-1 text-pill-label font-semibold text-accent-green-border dark:text-accent-green active:scale-95 transition-all duration-150"
            >
              <RotateCcw size={12} strokeWidth={2.1} />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => setSnoozeFeedback(null)}
              aria-label="Dismiss notice"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-subtle dark:text-text-silver hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              <X size={13} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {/* TIER 1: MAIN 3 PRIORITIES */}
      <div>
        <div className="h-5 flex items-center justify-between px-1 mb-2.5">
          <span className="section-kicker">MAIN 3 PRIORITIES</span>
          <span className="text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums leading-none">
            {mainTasks.length === 0
              ? "Soft Cap · Rule of 3"
              : `${completedMainCount} of ${mainTasks.length} completed`}
          </span>
        </div>

        <div className="space-y-3">
          {/* Filled Main Priority Cards */}
          {mainTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              showDemoteAction={showDemoteOnMain}
              onToggleComplete={toggleTaskCompleted}
              onUpdateTitle={updateTaskTitle}
              onDemoteToAdditional={demoteMainToAdditional}
              onReturnToVault={returnTaskToVault}
              onDelete={deleteDailyTask}
              onLogEffort={logTaskEffort}
              onResetEffort={resetTaskEffort}
              onAddSubTask={addSubTask}
              onToggleSubTask={toggleSubTask}
              onDeleteSubTask={deleteSubTask}
              onSnoozeToTomorrow={handleSnooze}
            />
          ))}

          {/* Remaining Dashed Empty Slots when < 3 Main Tasks (design.md v3.0.0: 1px dashed #7c7c7c on dark) */}
          {Array.from({ length: openSlotsCount }).map((_, idx) => {
            const slotNumber = mainTasks.length + idx + 1;
            const isSlotActive = activeEmptySlot === slotNumber;

            if (isSlotActive) {
              return (
                <form
                  key={`empty-slot-${slotNumber}`}
                  onSubmit={(e) => void handleEmptySlotSubmit(e)}
                  className="min-h-[66px] rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt px-[24px] py-[13px] flex items-center gap-2.5"
                >
                  <input
                    ref={slotInputRef}
                    type="text"
                    value={slotDraft}
                    onChange={(e) => setSlotDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setSlotDraft("");
                        setActiveEmptySlot(null);
                      }
                    }}
                    onBlur={() => {
                      if (!slotDraft.trim()) {
                        setActiveEmptySlot(null);
                      }
                    }}
                    placeholder={`Type Priority #${slotNumber} and press Enter...`}
                    aria-label={`Add Main Priority ${slotNumber}`}
                    className="h-[38px] flex-1 min-w-0 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark px-4 text-body font-normal text-ink-light dark:text-text-base-dark placeholder:text-ink-subtle dark:placeholder:text-text-silver focus:outline-none focus:border-accent-green-border dark:focus:border-accent-green-border focus:ring-[0.5px] focus:ring-accent-green-border"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center px-4 rounded-pill bg-accent-green text-pill-label font-semibold text-on-accent-green active:scale-95 transition-transform duration-150"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSlotDraft("");
                      setActiveEmptySlot(null);
                    }}
                    aria-label="Cancel adding priority"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-subtle dark:text-text-silver hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
                  >
                    <X size={15} strokeWidth={2} />
                  </button>
                </form>
              );
            }

            return (
              <button
                key={`empty-slot-${slotNumber}`}
                type="button"
                onClick={() => {
                  setSlotDraft("");
                  setActiveEmptySlot(slotNumber);
                }}
                className="w-full min-h-[66px] rounded-lg border border-dashed border-ink-subtle/45 dark:border-border-dark-muted px-[24px] py-[20px] flex items-center justify-center text-center hover:bg-surface-pearl/70 dark:hover:bg-surface-dark-card active:scale-[0.99] transition-all duration-150"
              >
                <span className="text-caption font-normal text-ink-subtle dark:text-text-silver">
                  + Pick a priority from Vault or type here
                </span>
              </button>
            );
          })}
        </div>

        {/* Soft Cap Reveal: Once 3 Main tasks exist (and Additional section isn't open yet), show subtle `+ Add another task` pill */}
        {isMainFull && additionalTasks.length === 0 && !isAddingAdditional && (
          <div className="mt-3.5 flex justify-start">
            <button
              type="button"
              onClick={() => setIsAddingAdditional(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              <Plus
                size={14}
                strokeWidth={2.2}
                className="text-accent-green-border dark:text-accent-green"
              />
              <span className="leading-none">Add another task</span>
            </button>
          </div>
        )}
      </div>

      {/* TIER 2: ADDITIONAL / UP NEXT */}
      {(additionalTasks.length > 0 || isAddingAdditional) && (
        <div>
          <div className="h-5 flex items-center justify-between px-1 mb-2.5">
            <span className="section-kicker">ADDITIONAL / UP NEXT</span>
            <span className="text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums leading-none">
              {additionalTasks.length}{" "}
              {additionalTasks.length === 1 ? "task" : "tasks"}
            </span>
          </div>

          {additionalTasks.length > 0 && (
            <div className="space-y-2 mb-3">
              {additionalTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  hasOpenMainSlot={!isMainFull}
                  onToggleComplete={toggleTaskCompleted}
                  onUpdateTitle={updateTaskTitle}
                  onPromoteToMain={promoteAdditionalToMain}
                  onReturnToVault={returnTaskToVault}
                  onDelete={deleteDailyTask}
                  onLogEffort={logTaskEffort}
                  onResetEffort={resetTaskEffort}
                  onAddSubTask={addSubTask}
                  onToggleSubTask={toggleSubTask}
                  onDeleteSubTask={deleteSubTask}
                  onSnoozeToTomorrow={handleSnooze}
                />
              ))}
            </div>
          )}

          {isAddingAdditional ? (
            <form
              onSubmit={(e) => void handleAdditionalSubmit(e)}
              className="relative flex items-center gap-2"
            >
              <div className="relative flex-1">
                <input
                  ref={additionalInputRef}
                  type="text"
                  value={additionalDraft}
                  onChange={(e) => setAdditionalDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setAdditionalDraft("");
                      setIsAddingAdditional(false);
                    }
                  }}
                  placeholder="Add an additional task and press Enter..."
                  aria-label="Add an additional task"
                  autoComplete="off"
                  className="h-[44px] w-full rounded-pill bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark pl-[18px] pr-12 text-body font-normal text-ink-light dark:text-text-base-dark placeholder:text-ink-subtle dark:placeholder:text-text-silver focus:outline-none focus:border-accent-green-border dark:focus:border-accent-green-border focus:ring-[0.5px] focus:ring-accent-green-border"
                />
                {additionalDraft.trim().length > 0 && (
                  <button
                    type="submit"
                    aria-label="Save additional task"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-green text-on-accent-green active:scale-95 transition-transform duration-150"
                  >
                    <Plus size={16} strokeWidth={2.3} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAdditionalDraft("");
                  setIsAddingAdditional(false);
                }}
                aria-label="Close additional task input"
                className="inline-flex h-9 items-center px-3.5 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light-muted dark:text-text-near-white hover:text-ink-light dark:hover:text-text-base-dark hover:bg-canvas-light dark:hover:bg-surface-dark-elevated active:scale-95 transition-all duration-150"
              >
                Done
              </button>
            </form>
          ) : (
            isMainFull && (
              <button
                type="button"
                onClick={() => setIsAddingAdditional(true)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
              >
                <Plus
                  size={14}
                  strokeWidth={2.2}
                  className="text-accent-green-border dark:text-accent-green"
                />
                <span className="leading-none">Add another task</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
