"use client";

import React, { useEffect, useState } from "react";
import { Archive, Moon, Pin, Sun } from "lucide-react";
import { CapacityBar } from "@/components/today/CapacityBar";
import { formatHeaderDate } from "@/utils/dateUtils";
import { useTheme } from "./ThemeProvider";

interface HeaderProps {
  loggedMinutes?: number;
  onOpenMiniBar?: () => void;
  onOpenBackup?: () => void;
}

export function Header({
  loggedMinutes = 0,
  onOpenMiniBar,
  onOpenBackup,
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [dateLabel, setDateLabel] = useState<string>("");

  useEffect(() => {
    setDateLabel(formatHeaderDate(new Date()));
  }, []);

  return (
    <header className="sticky top-0 z-30 h-[52px] w-full frosted-bar border-b border-hairline dark:border-hairline-dark">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left: Date Title & Quiet App Identifier */}
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="font-display text-tagline font-semibold text-ink dark:text-body-on-dark truncate">
            {dateLabel || "FocusVault"}
          </h1>
          <span className="hidden sm:inline-block text-caption text-ink-muted-48 dark:text-body-muted">
            FocusVault
          </span>
        </div>

        {/* Center / Right: CapacityBar Pill, Mini-Bar Toggle, Theme & Backup Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <CapacityBar loggedMinutes={loggedMinutes} />

          {/* Desktop Mini-Bar Toggle Pill (Connected in Milestone 6) */}
          <button
            type="button"
            onClick={onOpenMiniBar}
            aria-label="Toggle Desktop Mini-Bar"
            title="Mini-Bar mode (Milestone 6)"
            className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-pill bg-surface-pearl dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-pill-label font-semibold text-ink-muted-80 dark:text-body-on-dark hover:bg-primary-tint active:scale-95 transition-transform duration-150"
          >
            <Pin
              size={13}
              strokeWidth={2}
              className="text-primary dark:text-primary-on-dark"
            />
            <span className="leading-none">Mini-Bar</span>
          </button>

          {/* Backup Icon Button (Connected in Milestone 5) */}
          <button
            type="button"
            onClick={onOpenBackup}
            aria-label="Local JSON Backup"
            title="JSON Backup & Restore (Milestone 5)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-muted hover:text-ink dark:hover:text-body-on-dark active:scale-95 transition-transform duration-150"
          >
            <Archive size={15} strokeWidth={1.8} />
          </button>

          {/* Theme Toggle Circular Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark"
                ? "Switch to Warm Parchment (Light)"
                : "Switch to Deep Slate (Dark)"
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark text-ink-muted-80 dark:text-body-on-dark hover:bg-surface-pearl dark:hover:bg-surface-tile-2 active:scale-95 transition-transform duration-150"
          >
            {theme === "dark" ? (
              <Sun
                size={15}
                strokeWidth={1.9}
                className="text-primary-on-dark"
              />
            ) : (
              <Moon size={15} strokeWidth={1.9} className="text-ink-muted-80" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
