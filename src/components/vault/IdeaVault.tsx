"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { addIdea, deleteIdea, updateIdea, useIdeas } from "@/db/hooks";
import type { Idea } from "@/types";
import { IdeaItem } from "./IdeaItem";

interface IdeaVaultProps {
  onPromoteIdea?: (idea: Idea) => Promise<void> | void;
}

export function IdeaVault({ onPromoteIdea }: IdeaVaultProps) {
  const ideas = useIdeas();
  const [captureText, setCaptureText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const captureInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches
    ) {
      captureInputRef.current?.focus();
    }
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredIdeas = useMemo(() => {
    if (!normalizedQuery) return ideas;
    return ideas.filter((idea) =>
      idea.content.toLowerCase().includes(normalizedQuery)
    );
  }, [ideas, normalizedQuery]);

  const handleCaptureSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const content = captureText.trim();
    if (!content) return;

    // Clear input synchronously so rapid keyboard entry feels instantaneous
    setCaptureText("");
    captureInputRef.current?.focus();

    await addIdea(content);
  };

  const clearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      {/* Section Kicker Header */}
      <div className="h-5 flex items-center justify-between px-1 mb-2.5">
        <span className="section-kicker">IDEA VAULT</span>
        <span className="text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums leading-none">
          {normalizedQuery
            ? `${filteredIdeas.length} of ${ideas.length} saved`
            : `${ideas.length} saved`}
        </span>
      </div>

      {/* Zero-Friction Capture Pill Input (design.md v3.0.0: 44px height, 9999px pill, 17px body text, 1.5px #1db954 focus border) */}
      <form onSubmit={(e) => void handleCaptureSubmit(e)} className="relative">
        <input
          ref={captureInputRef}
          type="text"
          value={captureText}
          onChange={(e) => setCaptureText(e.target.value)}
          placeholder="Capture an idea..."
          aria-label="Capture an idea"
          autoComplete="off"
          className="h-[44px] w-full rounded-pill bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark pl-[18px] pr-12 text-body font-normal text-ink-light dark:text-text-base-dark placeholder:text-ink-subtle dark:placeholder:text-text-silver focus:outline-none focus:border-accent-green-border dark:focus:border-accent-green-border focus:ring-[0.5px] focus:ring-accent-green-border"
        />

        {captureText.trim().length > 0 ? (
          <button
            type="submit"
            aria-label="Save idea"
            title="Save idea (Enter)"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-green text-on-accent-green active:scale-95 transition-transform duration-150"
          >
            <Plus size={16} strokeWidth={2.3} />
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-4 top-1/2 -translate-y-1/2 text-fine-print font-normal text-ink-subtle dark:text-text-silver"
          >
            Enter ↵
          </span>
        )}
      </form>

      {/* Instant Real-Time Search Pill */}
      <div className="relative mt-2.5">
        <Search
          size={14}
          strokeWidth={1.9}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle dark:text-text-silver"
        />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && searchQuery) {
              e.preventDefault();
              clearSearch();
            }
          }}
          placeholder="Search vault..."
          aria-label="Search ideas in vault"
          autoComplete="off"
          className="h-[38px] w-full rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark pl-9 pr-9 text-caption font-normal text-ink-light dark:text-text-base-dark placeholder:text-ink-subtle dark:placeholder:text-text-silver focus:outline-none focus:border-ink-subtle dark:focus:border-border-dark-muted"
        />
        {searchQuery.length > 0 && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search filter"
            title="Clear search (Esc)"
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-subtle dark:text-text-silver hover:text-ink-light dark:hover:text-text-base-dark hover:bg-canvas-light dark:hover:bg-surface-dark-elevated active:scale-95 transition-all duration-150"
          >
            <X size={13} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Idea List Surface */}
      <div className="mt-3">
        {ideas.length === 0 ? (
          <div className="rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt px-[24px] py-[20px]">
            <p className="text-body-strong font-semibold text-ink-light dark:text-text-base-dark mb-1">
              Your Idea Vault is quiet
            </p>
            <p className="text-body font-normal text-ink-light-muted dark:text-text-near-white">
              Type any thought above and press Enter. No dates, tags, or
              overdue pressure—just zero-friction capture.
            </p>
          </div>
        ) : filteredIdeas.length === 0 ? (
          <div className="rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt px-[24px] py-[20px]">
            <p className="text-body font-normal text-ink-light-muted dark:text-text-near-white">
              No ideas matching &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={clearSearch}
              className="mt-3 inline-flex h-8 items-center px-3.5 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt p-1.5">
            <ul role="list" aria-label="Saved ideas" className="space-y-0.5">
              {filteredIdeas.map((idea) => (
                <IdeaItem
                  key={idea.id}
                  idea={idea}
                  onUpdate={updateIdea}
                  onDelete={deleteIdea}
                  onPromote={onPromoteIdea}
                />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
