"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Archive,
  Check,
  Download,
  Upload,
  X,
} from "lucide-react";
import {
  exportVaultBackupData,
  importVaultBackupData,
  useBackupTableCounts,
} from "@/db/hooks";
import { getTodayDateString } from "@/utils/dateUtils";

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BackupModal({ isOpen, onClose }: BackupModalProps) {
  const counts = useBackupTableCounts();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStatusMessage(null);
    }
  }, [isOpen]);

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

  const handleExport = async () => {
    setIsBusy(true);
    setStatusMessage(null);
    try {
      const payload = await exportVaultBackupData();
      const jsonString = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `focusvault-backup-${getTodayDateString()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setStatusMessage({
        type: "success",
        text: `Exported ${payload.ideas.length} ideas, ${payload.dailyTasks.length} tasks, and ${payload.dailyLogs.length} daily logs.`,
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error ? err.message : "Failed to export backup file.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsBusy(true);
    setStatusMessage(null);
    try {
      const rawText = await file.text();
      const restored = await importVaultBackupData(rawText);
      setStatusMessage({
        type: "success",
        text: `Restored ${restored.ideasCount} ideas, ${restored.tasksCount} tasks, and ${restored.logsCount} daily logs.`,
      });
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not restore from selected JSON file.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-border-dark p-6 shadow-floating">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-blue-tint text-accent-blue">
              <Archive size={17} strokeWidth={2} />
            </span>
            <div>
              <h2
                id="backup-modal-title"
                className="font-display text-tagline font-semibold text-ink-light dark:text-text-emphasis-dark"
              >
                Local JSON Backup
              </h2>
              <p className="text-fine-print font-normal text-ink-subtle dark:text-text-silver">
                100% local-first · Export or restore anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-ink-light-muted dark:text-text-near-white hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        {/* Current IndexedDB Snapshot Counts */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="rounded-md bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-surface-dark-alt px-3 py-2.5">
            <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
              Ideas
            </span>
            <span className="mt-1 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
              {counts.ideas}
            </span>
          </div>
          <div className="rounded-md bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-surface-dark-alt px-3 py-2.5">
            <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
              Tasks
            </span>
            <span className="mt-1 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
              {counts.dailyTasks}
            </span>
          </div>
          <div className="rounded-md bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-surface-dark-alt px-3 py-2.5">
            <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
              Daily logs
            </span>
            <span className="mt-1 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
              {counts.dailyLogs}
            </span>
          </div>
        </div>

        <p className="text-caption font-normal text-ink-light-muted dark:text-text-near-white mb-5">
          Your ideas, daily priorities, and reflection logs live exclusively in
          this browser&apos;s IndexedDB. Export a `.json` snapshot for safekeeping
          or device migration, and restore it in one click.
        </p>

        {/* Status Feedback Banner */}
        {statusMessage && (
          <div
            role="status"
            className={`mb-4 rounded-md border px-3.5 py-2.5 flex items-start gap-2.5 text-caption font-normal ${
              statusMessage.type === "success"
                ? "bg-accent-green-tint-light dark:bg-accent-green-tint-dark border-accent-green-border/40 dark:border-accent-green/40 text-accent-green-border dark:text-accent-green"
                : "bg-warning-orange-tint border-warning-orange/35 text-ink-light dark:text-warning-orange"
            }`}
          >
            {statusMessage.type === "success" ? (
              <Check size={16} strokeWidth={2.3} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle
                size={16}
                strokeWidth={2.1}
                className="mt-0.5 shrink-0 text-warning-orange"
              />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Export & Import Action Pills */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleExport()}
            className="flex-1 inline-flex h-10 items-center justify-center gap-2 px-4 rounded-pill bg-accent-green text-caption-strong font-semibold text-on-accent-green active:scale-95 transition-transform duration-150 disabled:opacity-60"
          >
            <Download size={15} strokeWidth={2.2} />
            <span>Export JSON backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileSelected(e)}
            className="hidden"
          />

          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 inline-flex h-10 items-center justify-center gap-2 px-4 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-caption-strong font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150 disabled:opacity-60"
          >
            <Upload size={15} strokeWidth={2} />
            <span>Restore from JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
}
