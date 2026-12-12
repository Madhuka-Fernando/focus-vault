"use client";

import React, { useEffect, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import {
  saveEveningReflection,
  useDailyLog,
  useDailyTasks,
} from "@/db/hooks";
import {
  formatHeaderDate,
  formatLoggedDuration,
  getTodayDateString,
  parseDateKey,
} from "@/utils/dateUtils";

interface EveningCheckInProps {
  isOpen: boolean;
  date: string;
  onClose: () => void;
}

const HELPED_TAGS = [
  "Deep focus",
  "Small steps",
  "Rule of 3",
  "Clear morning",
  "Quiet space",
  "Steady energy",
] as const;

const BLOCKER_TAGS = [
  "Meetings",
  "Distractions",
  "Low energy",
  "Over-scoped",
  "Context switching",
  "Nothing major",
] as const;

export function EveningCheckIn({
  isOpen,
  date,
  onClose,
}: EveningCheckInProps) {
  const safeDate =
    !date || date === "1970-01-01" ? getTodayDateString() : date;
  const existingLog = useDailyLog(safeDate);
  const { allTasks, totalLoggedMinutes } = useDailyTasks(safeDate);

  const [helpedTag, setHelpedTag] = useState<string | undefined>(undefined);
  const [blockerTag, setBlockerTag] = useState<string | undefined>(undefined);
  const [note, setNote] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  const completedToday = allTasks.filter((t) => t.completed).length;

  useEffect(() => {
    if (isOpen) {
      setHelpedTag(existingLog?.helpedTag);
      setBlockerTag(existingLog?.blockerTag);
      setNote(existingLog?.note || "");
    }
  }, [
    isOpen,
    existingLog?.helpedTag,
    existingLog?.blockerTag,
    existingLog?.note,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveEveningReflection(safeDate, {
        helpedTag,
        blockerTag,
        note,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evening-checkin-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-border-dark p-6 shadow-floating">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles
                size={16}
                strokeWidth={2.1}
                className="text-accent-green-border dark:text-accent-green"
              />
              <h2
                id="evening-checkin-title"
                className="font-display text-tagline font-semibold text-ink-light dark:text-text-emphasis-dark"
              >
                30-Second Check-In
              </h2>
            </div>
            <p className="mt-1 text-caption font-normal text-ink-subtle dark:text-text-silver tabular-nums">
              {formatHeaderDate(parseDateKey(safeDate))} · {completedToday}{" "}
              completed · {formatLoggedDuration(totalLoggedMinutes)} logged
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close evening check-in"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-ink-light-muted dark:text-text-near-white hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
          {/* Question 1: What helped? */}
          <div>
            <span className="block text-caption-strong font-semibold text-ink-light dark:text-text-base-dark mb-2.5">
              1. What helped you focus today?
            </span>
            <div className="flex flex-wrap gap-2">
              {HELPED_TAGS.map((tag) => {
                const isSelected = helpedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setHelpedTag((prev) => (prev === tag ? undefined : tag))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-pill-label font-semibold active:scale-95 transition-all duration-150 ${
                      isSelected
                        ? "bg-accent-green-tint-light dark:bg-accent-green-tint-dark border-accent-green-border dark:border-accent-green text-accent-green-border dark:text-accent-green"
                        : "bg-surface-pearl dark:bg-surface-dark-mid border-hairline-light dark:border-border-dark text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark"
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={2.5} />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 2: What blocked? */}
          <div>
            <span className="block text-caption-strong font-semibold text-ink-light dark:text-text-base-dark mb-2.5">
              2. What got in the way?
            </span>
            <div className="flex flex-wrap gap-2">
              {BLOCKER_TAGS.map((tag) => {
                const isSelected = blockerTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setBlockerTag((prev) => (prev === tag ? undefined : tag))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-pill-label font-semibold active:scale-95 transition-all duration-150 ${
                      isSelected
                        ? "bg-warning-orange-tint border-warning-orange/50 text-ink-light dark:text-warning-orange"
                        : "bg-surface-pearl dark:bg-surface-dark-mid border-hairline-light dark:border-border-dark text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark"
                    }`}
                  >
                    {isSelected && (
                      <Check
                        size={12}
                        strokeWidth={2.5}
                        className="text-warning-orange"
                      />
                    )}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional 1-line note */}
          <div>
            <label
              htmlFor="evening-note-input"
              className="block text-fine-print font-normal text-ink-subtle dark:text-text-silver mb-1.5"
            >
              Optional note
            </label>
            <input
              id="evening-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="One small takeaway for tomorrow..."
              autoComplete="off"
              className="h-[40px] w-full rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark px-4 text-caption font-normal text-ink-light dark:text-text-base-dark placeholder:text-ink-subtle dark:placeholder:text-text-silver focus:outline-none focus:border-accent-green-border dark:focus:border-accent-green-border"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center px-4 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-caption-strong font-semibold text-ink-light-muted dark:text-text-near-white hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-10 items-center gap-1.5 px-5 rounded-pill bg-accent-green text-caption-strong font-semibold text-on-accent-green active:scale-95 transition-transform duration-150 disabled:opacity-60"
            >
              <Check size={15} strokeWidth={2.3} />
              <span>Save reflection</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
