"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Pencil, Trash2, X } from "lucide-react";
import type { Idea } from "@/types";
import { formatIdeaTimestamp } from "@/utils/dateUtils";

interface IdeaItemProps {
  idea: Idea;
  onUpdate: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onPromote?: (idea: Idea) => Promise<void> | void;
}

export function IdeaItem({
  idea,
  onUpdate,
  onDelete,
  onPromote,
}: IdeaItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(idea.content);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(idea.content);
    }
  }, [idea.content, isEditing]);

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
    setDraft(idea.content);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraft(idea.content);
    setIsEditing(false);
  };

  const commitEdit = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    if (trimmed !== idea.content) {
      await onUpdate(idea.id, trimmed);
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

  if (isEditing) {
    return (
      <li className="rounded-md bg-surface-pearl dark:bg-surface-dark-elevated px-[14px] py-[10px]">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Edit idea text"
            className="h-[38px] flex-1 min-w-0 rounded-pill bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark px-3.5 text-body font-normal text-ink-light dark:text-text-base-dark focus:outline-none focus:border-accent-green-border dark:focus:border-accent-green-border focus:ring-[0.5px] focus:ring-accent-green-border"
          />
          <button
            type="button"
            onClick={() => void commitEdit()}
            aria-label="Save edited idea"
            title="Save (Enter)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-green text-on-accent-green active:scale-95 transition-transform duration-150"
          >
            <Check size={15} strokeWidth={2.3} />
          </button>
          <button
            type="button"
            onClick={cancelEditing}
            aria-label="Cancel editing idea"
            title="Cancel (Esc)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-ink-light-muted dark:text-text-near-white hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center justify-between gap-3 rounded-md px-[14px] py-[12px] hover:bg-surface-pearl dark:hover:bg-surface-dark-elevated transition-colors duration-150">
      <div
        onDoubleClick={startEditing}
        title="Double-click to edit"
        className="flex-1 min-w-0 select-text"
      >
        <p className="text-body leading-6 font-normal text-ink-light dark:text-text-base-dark break-words">
          {idea.content}
        </p>
        <span className="mt-0.5 block text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums">
          {formatIdeaTimestamp(idea.createdAt)}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0 -mr-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Edit idea: ${idea.content}`}
          title="Edit idea"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-subtle dark:text-text-silver hover:text-ink-light dark:hover:text-text-base-dark hover:bg-canvas-light dark:hover:bg-surface-dark-mid border border-transparent hover:border-hairline-light dark:hover:border-border-dark active:scale-95 transition-all duration-150"
        >
          <Pencil size={14} strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() => void onDelete(idea.id)}
          aria-label={`Delete idea: ${idea.content}`}
          title="Delete idea"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-subtle dark:text-text-silver hover:text-negative-red dark:hover:text-negative-red hover:bg-negative-red-tint dark:hover:bg-negative-red-tint active:scale-95 transition-all duration-150"
        >
          <Trash2 size={14} strokeWidth={1.9} />
        </button>

        {onPromote && (
          <button
            type="button"
            onClick={() => void onPromote(idea)}
            aria-label={`Promote to Today: ${idea.content}`}
            title="Promote to Today"
            className="ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-blue-tint text-accent-blue hover:bg-accent-blue hover:text-white active:scale-95 transition-all duration-150"
          >
            <ArrowRight size={15} strokeWidth={2.1} />
          </button>
        )}
      </div>
    </li>
  );
}
