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
      <li className="rounded-md bg-surface-pearl dark:bg-surface-tile-2 px-[14px] py-[10px]">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Edit idea text"
            className="h-[38px] flex-1 min-w-0 rounded-pill bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-3.5 text-body font-normal text-ink dark:text-body-on-dark focus:outline focus:outline-2 focus:-outline-offset-1 focus:outline-primary-focus"
          />
          <button
            type="button"
            onClick={() => void commitEdit()}
            aria-label="Save edited idea"
            title="Save (Enter)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary dark:bg-primary-on-dark text-on-primary dark:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
          >
            <Check size={15} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={cancelEditing}
            aria-label="Cancel editing idea"
            title="Cancel (Esc)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center justify-between gap-3 rounded-md px-[14px] py-[12px] hover:bg-surface-pearl dark:hover:bg-surface-tile-2 transition-colors duration-150">
      <div
        onDoubleClick={startEditing}
        title="Double-click to edit"
        className="flex-1 min-w-0 select-text"
      >
        <p className="text-body leading-6 font-normal text-ink dark:text-body-on-dark break-words">
          {idea.content}
        </p>
        <span className="mt-0.5 block text-fine-print font-normal text-ink-muted-48 dark:text-body-muted tabular-nums">
          {formatIdeaTimestamp(idea.createdAt)}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0 -mr-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Edit idea: ${idea.content}`}
          title="Edit idea"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-1 border border-transparent hover:border-hairline dark:hover:border-hairline-dark active:scale-95 transition-transform duration-150"
        >
          <Pencil size={14} strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() => void onDelete(idea.id)}
          aria-label={`Delete idea: ${idea.content}`}
          title="Delete idea"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted-48 hover:text-ink dark:text-body-muted dark:hover:text-body-on-dark hover:bg-canvas dark:hover:bg-surface-tile-1 border border-transparent hover:border-hairline dark:hover:border-hairline-dark active:scale-95 transition-transform duration-150"
        >
          <Trash2 size={14} strokeWidth={1.9} />
        </button>

        {onPromote && (
          <button
            type="button"
            onClick={() => void onPromote(idea)}
            aria-label={`Promote to Today: ${idea.content}`}
            title="Promote to Today"
            className="ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-tint text-primary dark:text-primary-on-dark hover:bg-primary hover:text-on-primary dark:hover:bg-primary-on-dark dark:hover:text-surface-dark-canvas active:scale-95 transition-transform duration-150"
          >
            <ArrowRight size={15} strokeWidth={2.1} />
          </button>
        )}
      </div>
    </li>
  );
}
