"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarArrowUp,
  Check,
  CornerUpLeft,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { DailyTask } from "@/types";
import { formatLoggedDuration } from "@/utils/dateUtils";

const EFFORT_PRESETS = [
  { label: "+15m", minutes: 15 },
  { label: "+30m", minutes: 30 },
  { label: "+1h", minutes: 60 },
] as const;

interface TaskCardProps {
  task: DailyTask;
  hasOpenMainSlot?: boolean;
  showDemoteAction?: boolean;
  onToggleComplete: (taskId: string) => Promise<void>;
  onUpdateTitle: (taskId: string, title: string) => Promise<void>;
  onPromoteToMain?: (taskId: string) => Promise<void>;
  onDemoteToAdditional?: (taskId: string) => Promise<void>;
  onReturnToVault: (taskId: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onLogEffort: (taskId: string, deltaMinutes: number) => Promise<void>;
  onResetEffort: (taskId: string) => Promise<void>;
  onAddSubTask: (taskId: string, title: string) => Promise<unknown>;
  onToggleSubTask: (taskId: string, subTaskId: string) => Promise<void>;
  onDeleteSubTask: (taskId: string, subTaskId: string) => Promise<void>;
  onSnoozeToTomorrow: (task: DailyTask) => Promise<void>;
}

export function TaskCard({
  task,
  hasOpenMainSlot = false,
  showDemoteAction = false,
  onToggleComplete,
  onUpdateTitle,
  onPromoteToMain,
  onDemoteToAdditional,
  onReturnToVault,
  onDelete,
  onLogEffort,
  onResetEffort,
  onAddSubTask,
  onToggleSubTask,
  onDeleteSubTask,
  onSnoozeToTomorrow,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const [flashedMinutes, setFlashedMinutes] = useState<number | null>(null);
  const [lastEffortStep, setLastEffortStep] = useState<number | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const subtasks = task.subtasks || [];
  const completedSubtasksCount = subtasks.filter((st) => st.completed).length;

  const [isSubtasksOpen, setIsSubtasksOpen] = useState(false);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const subtaskInputRef = useRef<HTMLInputElement>(null);

  const isMain = task.tier === "main";
  const showSnoozeNudge = !task.completed && (task.snoozeCount || 0) >= 3;

  useEffect(() => {
    if (!isEditing) {
      setDraft(task.title);
    }
  }, [task.title, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.setSelectionRange(
        inputRef.current.value.length,
        inputRef.current.value.length
      );
    }
  }, [isEditing]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const startEditing = () => {
    setDraft(task.title);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraft(task.title);
    setIsEditing(false);
  };

  const commitEdit = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    if (trimmed !== task.title) {
      await onUpdateTitle(task.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void commitEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEditing();
    }
  };

  const handleEffortClick = async (minutes: number) => {
    setFlashedMinutes(minutes);
    setLastEffortStep(minutes);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlashedMinutes(null);
    }, 320);

    await onLogEffort(task.id, minutes);
  };

  const canStepUndo =
    lastEffortStep !== null &&
    lastEffortStep > 0 &&
    task.loggedMinutes > lastEffortStep;

  const handleUndoOrResetEffort = async () => {
    if (canStepUndo && lastEffortStep) {
      const step = lastEffortStep;
      setLastEffortStep(null);
      await onLogEffort(task.id, -step);
    } else {
      setLastEffortStep(null);
      await onResetEffort(task.id);
    }
  };

  const openAndFocusSubtasks = () => {
    setIsSubtasksOpen(true);
    setTimeout(() => {
      subtaskInputRef.current?.focus();
    }, 20);
  };

  const handleSubtaskSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtaskDraft("");
    subtaskInputRef.current?.focus();
    await onAddSubTask(task.id, trimmed);
  };

  const contentIndentClass = isMain ? "pl-[36px]" : "pl-[32px]";

  return (
    <div
      className={`group transition-opacity duration-200 ${
        isMain
          ? "rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[20px]"
          : "rounded-md bg-surface-pearl dark:bg-surface-tile-2 border border-hairline dark:border-hairline-dark px-[16px] py-[12px]"
      } ${task.completed ? "opacity-[0.55]" : "opacity-100"}`}
    >
      {/* ROW 1: Checkbox + 17px Title + Secondary Actions */}
      {isEditing ? (
        <div
          className={`flex w-full items-center gap-2 ${
            isMain ? "-my-[7px]" : "-my-1.5"
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleEditKeyDown}
            aria-label="Edit task title"
            className={`${
              isMain
                ? "h-[38px] bg-surface-pearl dark:bg-surface-tile-2"
                : "h-[36px] bg-canvas dark:bg-surface-tile-1"
            } flex-1 min-w-0 rounded-pill border border-hairline dark:border-hairline-dark px-3.5 text-body font-normal text-ink dark:text-body-on-dark focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus`}
          />
          <button
            type="button"
            onClick={() => void commitEdit()}
            aria-label="Save task title"
            title="Save (Enter)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary dark:bg-primary-on-dark text-on-primary dark:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
          >
            <Check size={15} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={cancelEditing}
            aria-label="Cancel editing task"
            title="Cancel (Esc)"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150 ${
              isMain
                ? "bg-surface-pearl dark:bg-surface-tile-2"
                : "bg-canvas dark:bg-surface-tile-1"
            }`}
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>
      ) : (
        <div className="flex w-full items-start justify-between gap-3">
          <div
            className={`flex items-start ${
              isMain ? "gap-3.5" : "gap-3"
            } flex-1 min-w-0`}
          >
            {/* Circular Checkbox centered inside 24px line-box */}
            <span className="inline-flex h-6 items-center shrink-0">
              <button
                type="button"
                role="checkbox"
                aria-checked={task.completed}
                aria-label={`Mark "${task.title}" as ${
                  task.completed ? "incomplete" : "completed"
                }`}
                onClick={() => void onToggleComplete(task.id)}
                className={`inline-flex ${
                  isMain ? "h-[22px] w-[22px]" : "h-[20px] w-[20px]"
                } items-center justify-center rounded-full active:scale-95 transition-all duration-150 ${
                  task.completed
                    ? "bg-primary dark:bg-primary-on-dark border border-primary dark:border-primary-on-dark text-on-primary dark:text-surface-dark-canvas"
                    : `border-[1.5px] border-ink-muted-48/65 dark:border-body-muted/65 hover:border-primary dark:hover:border-primary-on-dark ${
                        isMain
                          ? "bg-transparent"
                          : "bg-canvas dark:bg-surface-tile-1"
                      }`
                }`}
              >
                {task.completed && (
                  <Check size={isMain ? 13 : 12} strokeWidth={2.5} />
                )}
              </button>
            </span>

            {/* 17px/24px Task Title */}
            <p
              onDoubleClick={startEditing}
              title="Double-click to edit"
              className={`flex-1 min-w-0 leading-6 break-words transition-colors duration-200 ${
                isMain
                  ? "text-body-strong font-semibold"
                  : "text-body font-normal"
              } ${
                task.completed
                  ? "line-through decoration-ink-muted-48 dark:decoration-body-muted text-ink-muted-80 dark:text-body-muted"
                  : "text-ink dark:text-body-on-dark"
              }`}
            >
              {task.title}
            </p>
          </div>

          {/* Right Secondary Hover Controls + Tier Swap */}
          <div
            className={`flex items-center gap-0.5 shrink-0 -my-1 ${
              isMain ? "-mr-1.5" : "-mr-1"
            }`}
          >
            <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
              {isMain && showDemoteAction && onDemoteToAdditional && (
                <button
                  type="button"
                  onClick={() => void onDemoteToAdditional(task.id)}
                  aria-label={`Move "${task.title}" to Additional tasks`}
                  title="Move to Additional / Up Next"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-surface-pearl dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
                >
                  <ArrowDown size={15} strokeWidth={1.9} />
                </button>
              )}

              <button
                type="button"
                onClick={startEditing}
                aria-label={`Edit "${task.title}"`}
                title="Edit task"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark ${
                  isMain
                    ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                    : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                } active:scale-95 transition-transform duration-150`}
              >
                <Pencil size={isMain ? 14 : 13} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onReturnToVault(task.id)}
                aria-label={`Return "${task.title}" to Idea Vault`}
                title="Return to Idea Vault"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark ${
                  isMain
                    ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                    : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                } active:scale-95 transition-transform duration-150`}
              >
                <CornerUpLeft size={isMain ? 14 : 13} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onDelete(task.id)}
                aria-label={`Delete "${task.title}"`}
                title="Delete task"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark ${
                  isMain
                    ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                    : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                } active:scale-95 transition-transform duration-150`}
              >
                <Trash2 size={isMain ? 14 : 13} strokeWidth={1.9} />
              </button>
            </div>

            {!isMain && onPromoteToMain && (
              <button
                type="button"
                onClick={() => void onPromoteToMain(task.id)}
                aria-label={
                  hasOpenMainSlot
                    ? `Move "${task.title}" into Main 3 Priorities`
                    : `Swap "${task.title}" into Main 3 Priorities`
                }
                title={
                  hasOpenMainSlot ? "Move into Main 3" : "Swap into Main 3"
                }
                className="ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-on-dark hover:text-primary dark:hover:text-primary-on-dark hover:bg-primary-tint active:scale-95 transition-transform duration-150"
              >
                <ArrowUp size={15} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* GENTLE CALM NUDGE WHEN SNOOZE COUNT >= 3 */}
      {!isEditing && showSnoozeNudge && (
        <div className={`${contentIndentClass} mt-2.5`}>
          <div className="rounded-sm bg-warning-tint border border-warning-amber/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-fine-print font-normal text-ink-muted-80 dark:text-body-on-dark">
              <Sparkles
                size={13}
                strokeWidth={2}
                className="shrink-0 text-warning-amber"
              />
              <span>
                Moved {task.snoozeCount} times — try breaking it into smaller
                15m steps?
              </span>
            </div>
            {!isSubtasksOpen && (
              <button
                type="button"
                onClick={openAndFocusSubtasks}
                className="inline-flex items-center rounded-pill bg-canvas dark:bg-surface-tile-1 border border-warning-amber/30 px-2.5 py-1 text-fine-print font-semibold text-warning-amber active:scale-95 transition-transform duration-150"
              >
                Break into steps
              </button>
            )}
          </div>
        </div>
      )}

      {/* ROW 2: Effort Pills (+15m, +30m, +1h + Undo/Reset), Micro-steps Toggle & Guilt-Free Snooze */}
      {!isEditing && (
        <div
          className={`${contentIndentClass} mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2`}
        >
          {/* Effort Pills & Logged Counter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {EFFORT_PRESETS.map(({ label, minutes }) => {
              const isFlashed = flashedMinutes === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => void handleEffortClick(minutes)}
                  aria-label={`Log ${label} on "${task.title}"`}
                  className={`inline-flex items-center rounded-pill px-[11px] py-[5px] text-pill-label font-semibold tabular-nums leading-none active:scale-95 transition-all duration-150 ${
                    isFlashed
                      ? "bg-primary-tint text-primary dark:text-primary-on-dark"
                      : isMain
                      ? "bg-surface-pearl dark:bg-surface-tile-2 text-ink-muted-80 dark:text-body-on-dark hover:bg-primary-tint hover:text-primary dark:hover:text-primary-on-dark"
                      : "bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-on-dark hover:bg-primary-tint hover:text-primary dark:hover:text-primary-on-dark"
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {task.loggedMinutes > 0 && (
              <div className="inline-flex items-center gap-1 ml-0.5">
                <span
                  title="Time logged on this task"
                  className="inline-flex items-center rounded-pill bg-primary-tint px-2.5 py-[5px] text-pill-label font-semibold text-primary dark:text-primary-on-dark tabular-nums leading-none"
                >
                  {formatLoggedDuration(task.loggedMinutes)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleUndoOrResetEffort()}
                  aria-label={
                    canStepUndo && lastEffortStep
                      ? `Undo ${lastEffortStep} minutes`
                      : "Reset logged time"
                  }
                  title={
                    canStepUndo && lastEffortStep
                      ? `Undo +${lastEffortStep}m`
                      : "Reset logged time to 0m"
                  }
                  className={`inline-flex items-center gap-1 rounded-pill px-2 py-[5px] text-fine-print font-normal text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark ${
                    isMain
                      ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                      : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                  } active:scale-95 transition-all duration-150 tabular-nums leading-none`}
                >
                  <RotateCcw size={11} strokeWidth={2} />
                  <span>
                    {canStepUndo && lastEffortStep
                      ? `-${lastEffortStep}m`
                      : "Reset"}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Right Controls: Micro-task Breakdown Toggle + Guilt-Free Snooze (`Move to Tomorrow`) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!isSubtasksOpen) {
                  openAndFocusSubtasks();
                } else {
                  setIsSubtasksOpen(false);
                }
              }}
              aria-expanded={isSubtasksOpen}
              aria-label={`Toggle micro-steps for "${task.title}"`}
              className={`inline-flex items-center gap-1 rounded-pill px-[11px] py-[5px] border text-pill-label font-semibold tabular-nums leading-none active:scale-95 transition-all duration-150 ${
                subtasks.length > 0 || isSubtasksOpen
                  ? "border-primary/30 bg-primary-tint text-primary dark:text-primary-on-dark"
                  : `border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark ${
                      isMain
                        ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                        : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                    }`
              }`}
            >
              <ListChecks size={13} strokeWidth={2} />
              <span>
                {subtasks.length > 0
                  ? `${completedSubtasksCount}/${subtasks.length} steps`
                  : "Steps"}
              </span>
            </button>

            {!task.completed && (
              <button
                type="button"
                onClick={() => void onSnoozeToTomorrow(task)}
                aria-label={`Move "${task.title}" to tomorrow`}
                title="Guilt-free snooze to tomorrow"
                className={`inline-flex items-center gap-1 rounded-pill px-[12px] py-[5px] border border-hairline dark:border-hairline-dark text-pill-label font-normal text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark ${
                  isMain
                    ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                    : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                } active:scale-95 transition-all duration-150 leading-none`}
              >
                <CalendarArrowUp size={13} strokeWidth={1.9} />
                <span>Move to Tomorrow</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* EXPANDABLE MICRO-TASK BREAKDOWN (15-min sub-steps) */}
      {!isEditing && isSubtasksOpen && (
        <div
          className={`${contentIndentClass} mt-3 pt-3 border-t border-hairline dark:border-hairline-dark`}
        >
          {subtasks.length > 0 && (
            <ul role="list" className="space-y-1 mb-2.5">
              {subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className={`group/sub flex items-center justify-between gap-2 rounded-xs px-2 py-1 ${
                    isMain
                      ? "hover:bg-surface-pearl dark:hover:bg-surface-tile-2"
                      : "hover:bg-canvas dark:hover:bg-surface-tile-1"
                  } transition-colors duration-150`}
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={sub.completed}
                      aria-label={`Mark step "${sub.title}" as ${
                        sub.completed ? "incomplete" : "completed"
                      }`}
                      onClick={() => void onToggleSubTask(task.id, sub.id)}
                      className={`inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full active:scale-95 transition-all duration-150 ${
                        sub.completed
                          ? "bg-primary dark:bg-primary-on-dark border border-primary dark:border-primary-on-dark text-on-primary dark:text-surface-dark-canvas"
                          : "border-[1.5px] border-ink-muted-48/65 dark:border-body-muted/65 hover:border-primary dark:hover:border-primary-on-dark bg-transparent"
                      }`}
                    >
                      {sub.completed && <Check size={10} strokeWidth={2.6} />}
                    </button>
                    <span
                      className={`text-caption font-normal break-words ${
                        sub.completed
                          ? "line-through text-ink-muted-48 dark:text-body-muted"
                          : "text-ink dark:text-body-on-dark"
                      }`}
                    >
                      {sub.title}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteSubTask(task.id, sub.id)}
                    aria-label={`Remove step "${sub.title}"`}
                    title="Remove step"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark opacity-100 md:opacity-0 md:group-hover/sub:opacity-100 focus:opacity-100 active:scale-95 transition-all duration-150"
                  >
                    <X size={13} strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={(e) => void handleSubtaskSubmit(e)}
            className="flex items-center gap-2"
          >
            <input
              ref={subtaskInputRef}
              type="text"
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setSubtaskDraft("");
                  setIsSubtasksOpen(false);
                }
              }}
              placeholder="Add a 15-min micro-step and press Enter..."
              aria-label="Add a 15-minute micro-step"
              className={`h-[34px] flex-1 min-w-0 rounded-pill border border-hairline dark:border-hairline-dark px-3.5 text-caption font-normal text-ink dark:text-body-on-dark placeholder:text-ink-muted-48 dark:placeholder:text-body-muted focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus ${
                isMain
                  ? "bg-surface-pearl dark:bg-surface-tile-2"
                  : "bg-canvas dark:bg-surface-tile-1"
              }`}
            />
            {subtaskDraft.trim().length > 0 && (
              <button
                type="submit"
                aria-label="Add micro-step"
                className="inline-flex h-[34px] items-center gap-1 px-3 rounded-pill bg-primary dark:bg-primary-on-dark text-pill-label font-semibold text-on-primary dark:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
              >
                <Plus size={13} strokeWidth={2.2} />
                <span>Add</span>
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
