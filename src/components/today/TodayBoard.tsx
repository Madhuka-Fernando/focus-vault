"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  MAIN_PRIORITY_LIMIT,
  addDailyTask,
  deleteDailyTask,
  demoteMainToAdditional,
  promoteAdditionalToMain,
  returnTaskToVault,
  toggleTaskCompleted,
  updateTaskTitle,
  useDailyTasks,
} from "@/db/hooks";
import { getTodayDateString } from "@/utils/dateUtils";
import { TaskCard } from "./TaskCard";

interface TodayBoardProps {
  date: string;
}

export function TodayBoard({ date }: TodayBoardProps) {
  const { mainTasks, additionalTasks } = useDailyTasks(date);

  const [activeEmptySlot, setActiveEmptySlot] = useState<number | null>(null);
  const [slotDraft, setSlotDraft] = useState("");
  const slotInputRef = useRef<HTMLInputElement>(null);

  const [isAddingAdditional, setIsAddingAdditional] = useState(false);
  const [additionalDraft, setAdditionalDraft] = useState("");
  const additionalInputRef = useRef<HTMLInputElement>(null);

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

  return (
    <div className="space-y-6">
      {/* TIER 1: MAIN 3 PRIORITIES */}
      <div>
        <div className="h-5 flex items-center justify-between px-1 mb-2.5">
          <span className="section-kicker">MAIN 3 PRIORITIES</span>
          <span className="text-fine-print font-normal text-ink-muted-48 dark:text-body-muted tabular-nums leading-none">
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
            />
          ))}

          {/* Remaining Dashed Empty Slots when < 3 Main Tasks (matched 66px height) */}
          {Array.from({ length: openSlotsCount }).map((_, idx) => {
            const slotNumber = mainTasks.length + idx + 1;
            const isSlotActive = activeEmptySlot === slotNumber;

            if (isSlotActive) {
              return (
                <form
                  key={`empty-slot-${slotNumber}`}
                  onSubmit={(e) => void handleEmptySlotSubmit(e)}
                  className="min-h-[66px] rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[13px] flex items-center gap-2.5"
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
                    className="h-[38px] flex-1 min-w-0 rounded-pill bg-surface-pearl dark:bg-surface-tile-2 border border-hairline dark:border-hairline-dark px-4 text-body font-normal text-ink dark:text-body-on-dark placeholder:text-ink-muted-48 dark:placeholder:text-body-muted focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center px-4 rounded-pill bg-primary dark:bg-primary-on-dark text-pill-label font-semibold text-on-primary dark:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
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
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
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
                className="w-full min-h-[66px] rounded-lg border border-dashed border-hairline-dashed dark:border-white/[0.14] px-[24px] py-[20px] flex items-center justify-center text-center hover:bg-surface-pearl/60 dark:hover:bg-surface-tile-1/40 active:scale-[0.99] transition-all duration-150"
              >
                <span className="text-caption font-normal text-ink-muted-48 dark:text-body-muted">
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
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-pill bg-surface-pearl dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-pill-label font-semibold text-ink-muted-80 dark:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
            >
              <Plus
                size={14}
                strokeWidth={2.2}
                className="text-primary dark:text-primary-on-dark"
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
            <span className="text-fine-print font-normal text-ink-muted-48 dark:text-body-muted tabular-nums leading-none">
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
                  className="h-[44px] w-full rounded-pill bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark pl-[18px] pr-12 text-body font-normal text-ink dark:text-body-on-dark placeholder:text-ink-muted-48 dark:placeholder:text-body-muted focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus"
                />
                {additionalDraft.trim().length > 0 && (
                  <button
                    type="submit"
                    aria-label="Save additional task"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary dark:bg-primary-on-dark text-on-primary dark:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
                  >
                    <Plus size={16} strokeWidth={2.2} />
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
                className="inline-flex h-9 items-center px-3.5 rounded-pill bg-surface-pearl dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-pill-label font-semibold text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
              >
                Done
              </button>
            </form>
          ) : (
            isMainFull && (
              <button
                type="button"
                onClick={() => setIsAddingAdditional(true)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-pill bg-surface-pearl dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-pill-label font-semibold text-ink-muted-80 dark:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
              >
                <Plus
                  size={14}
                  strokeWidth={2.2}
                  className="text-primary dark:text-primary-on-dark"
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
