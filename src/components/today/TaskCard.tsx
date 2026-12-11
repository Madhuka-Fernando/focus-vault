"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CornerUpLeft,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import type { DailyTask } from "@/types";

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
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const isMain = task.tier === "main";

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void commitEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEditing();
    }
  };

  // MAIN PRIORITY CARD (`priority-card-main`: 18px radius, 1px hairline, 20px 24px padding, 17px semibold title, 0px shadow)
  if (isMain) {
    return (
      <div
        className={`group min-h-[66px] flex items-center rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[20px] transition-opacity duration-200 ${
          task.completed ? "opacity-[0.55]" : "opacity-100"
        }`}
      >
        {isEditing ? (
          <div className="flex w-full items-center gap-2 -my-[7px]">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Edit priority title"
              className="h-[38px] flex-1 min-w-0 rounded-pill bg-surface-pearl dark:bg-surface-tile-2 border border-hairline dark:border-hairline-dark px-3.5 text-body font-normal text-ink dark:text-body-on-dark focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus"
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
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-pearl dark:bg-surface-tile-2 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
            >
              <X size={15} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="flex w-full items-start justify-between gap-3">
            {/* Left: 22px Checkbox centered inside 24px line-box + 17px/24px Semibold Title */}
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
              <span className="inline-flex h-6 items-center shrink-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.completed}
                  aria-label={`Mark "${task.title}" as ${
                    task.completed ? "incomplete" : "completed"
                  }`}
                  onClick={() => void onToggleComplete(task.id)}
                  className={`inline-flex h-[22px] w-[22px] items-center justify-center rounded-full active:scale-95 transition-all duration-150 ${
                    task.completed
                      ? "bg-primary dark:bg-primary-on-dark border border-primary dark:border-primary-on-dark text-on-primary dark:text-surface-dark-canvas"
                      : "border-[1.5px] border-ink-muted-48/65 dark:border-body-muted/65 hover:border-primary dark:hover:border-primary-on-dark bg-transparent"
                  }`}
                >
                  {task.completed && <Check size={13} strokeWidth={2.5} />}
                </button>
              </span>

              <p
                onDoubleClick={startEditing}
                title="Double-click to edit"
                className={`flex-1 min-w-0 text-body-strong leading-6 font-semibold break-words transition-colors duration-200 ${
                  task.completed
                    ? "line-through decoration-ink-muted-48 dark:decoration-body-muted text-ink-muted-80 dark:text-body-muted"
                    : "text-ink dark:text-body-on-dark"
                }`}
              >
                {task.title}
              </p>
            </div>

            {/* Right: 32px hit-target buttons optically matched to the 24px line-box via -my-1 and flush right edge via -mr-1.5 */}
            <div className="flex items-center gap-0.5 shrink-0 -my-1 -mr-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
              {showDemoteAction && onDemoteToAdditional && (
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-surface-pearl dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
              >
                <Pencil size={14} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onReturnToVault(task.id)}
                aria-label={`Return "${task.title}" to Idea Vault`}
                title="Return to Idea Vault"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-surface-pearl dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
              >
                <CornerUpLeft size={14} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onDelete(task.id)}
                aria-label={`Delete "${task.title}"`}
                title="Delete task"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-surface-pearl dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
              >
                <Trash2 size={14} strokeWidth={1.9} />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ADDITIONAL TASK ROW (`additional-task-row`: 14px radius, 12px 16px padding, surface-pearl / surface-tile-2, subtle [↑] button)
  return (
    <div
      className={`group min-h-[50px] flex items-center rounded-md bg-surface-pearl dark:bg-surface-tile-2 border border-hairline dark:border-hairline-dark px-[16px] py-[12px] transition-opacity duration-200 ${
        task.completed ? "opacity-[0.55]" : "opacity-100"
      }`}
    >
      {isEditing ? (
        <div className="flex w-full items-center gap-2 -my-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Edit additional task title"
            className="h-[36px] flex-1 min-w-0 rounded-pill bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-3.5 text-body font-normal text-ink dark:text-body-on-dark focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus"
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
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>
      ) : (
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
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
                className={`inline-flex h-[20px] w-[20px] items-center justify-center rounded-full active:scale-95 transition-all duration-150 ${
                  task.completed
                    ? "bg-primary dark:bg-primary-on-dark border border-primary dark:border-primary-on-dark text-on-primary dark:text-surface-dark-canvas"
                    : "border-[1.5px] border-ink-muted-48/65 dark:border-body-muted/65 hover:border-primary dark:hover:border-primary-on-dark bg-canvas dark:bg-surface-tile-1"
                }`}
              >
                {task.completed && <Check size={12} strokeWidth={2.5} />}
              </button>
            </span>

            {/* 17px/24px Body Title */}
            <p
              onDoubleClick={startEditing}
              title="Double-click to edit"
              className={`flex-1 min-w-0 text-body leading-6 font-normal break-words transition-colors duration-200 ${
                task.completed
                  ? "line-through decoration-ink-muted-48 dark:decoration-body-muted text-ink-muted-80 dark:text-body-muted"
                  : "text-ink dark:text-body-on-dark"
              }`}
            >
              {task.title}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0 -my-1 -mr-1">
            {/* Secondary Hover Controls */}
            <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
              <button
                type="button"
                onClick={startEditing}
                aria-label={`Edit "${task.title}"`}
                title="Edit task"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-1 active:scale-95 transition-transform duration-150"
              >
                <Pencil size={13} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onReturnToVault(task.id)}
                aria-label={`Return "${task.title}" to Idea Vault`}
                title="Return to Idea Vault"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-1 active:scale-95 transition-transform duration-150"
              >
                <CornerUpLeft size={13} strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => void onDelete(task.id)}
                aria-label={`Delete "${task.title}"`}
                title="Delete task"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-1 active:scale-95 transition-transform duration-150"
              >
                <Trash2 size={13} strokeWidth={1.9} />
              </button>
            </div>

            {/* Subtle `[↑]` Button to Promote or Swap into Main 3 */}
            {onPromoteToMain && (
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-on-dark hover:text-primary dark:hover:text-primary-on-dark hover:bg-primary-tint active:scale-95 transition-transform duration-150"
              >
                <ArrowUp size={15} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
