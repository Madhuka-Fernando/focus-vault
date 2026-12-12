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
    <>
      {/* ROW 1: Sticky Frosted Top Header (Full single-row on Desktop >=768px; Date + 2 circular 36px buttons on Mobile <768px) */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[52px] w-full frosted-bar border-b border-hairline-light dark:border-surface-dark-alt">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Full Date Title (never truncated) & Desktop App Identifier */}
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-display text-tagline font-semibold text-ink-light dark:text-text-emphasis-dark whitespace-nowrap">
              {dateLabel || "FocusVault"}
            </h1>
            <span className="hidden md:inline-block text-caption text-ink-subtle dark:text-text-silver whitespace-nowrap">
              FocusVault
            </span>
          </div>

          {/* Right: Desktop CapacityBar + Mini-Bar Toggle + Circular Action Buttons (36x36 on mobile, 32x32 on desktop) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center">
              <CapacityBar loggedMinutes={loggedMinutes} variant="compact" />
            </div>

            {/* Desktop Mini-Bar Toggle Pill (Connected in Milestone 6) */}
            <button
              type="button"
              onClick={onOpenMiniBar}
              aria-label="Toggle Desktop Mini-Bar"
              title="Mini-Bar mode (Milestone 6)"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-pill bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-pill-label font-semibold text-ink-light dark:text-text-near-white hover:bg-canvas-light dark:hover:bg-surface-dark-elevated dark:hover:text-text-base-dark active:scale-95 transition-all duration-150 whitespace-nowrap"
            >
              <Pin size={13} strokeWidth={2} className="text-accent-blue" />
              <span className="leading-none">Mini-Bar</span>
            </button>

            {/* Backup Icon Button (36x36 on mobile, 32x32 on desktop) */}
            <button
              type="button"
              onClick={onOpenBackup}
              aria-label="Local JSON Backup"
              title="JSON Backup & Restore (Milestone 5)"
              className="inline-flex h-9 w-9 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-ink-light-muted dark:text-text-near-white hover:bg-surface-pearl dark:hover:bg-surface-dark-elevated hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              <Archive size={16} strokeWidth={1.8} className="md:w-[15px] md:h-[15px]" />
            </button>

            {/* Theme Toggle Circular Button (36x36 on mobile, 32x32 on desktop) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
              className="inline-flex h-9 w-9 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full bg-canvas-light dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark text-ink-light-muted dark:text-text-near-white hover:bg-surface-pearl dark:hover:bg-surface-dark-elevated hover:text-ink-light dark:hover:text-text-base-dark active:scale-95 transition-all duration-150"
            >
              {theme === "dark" ? (
                <Sun
                  size={16}
                  strokeWidth={1.9}
                  className="text-accent-green md:w-[15px] md:h-[15px]"
                />
              ) : (
                <Moon
                  size={16}
                  strokeWidth={1.9}
                  className="text-ink-light-muted md:w-[15px] md:h-[15px]"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ROW 2 (Mobile <768px only): Full-width single-line Focus Capacity Bar right below header */}
      <div className="md:hidden mx-auto w-full max-w-6xl px-4 sm:px-6 pt-3.5">
        <CapacityBar loggedMinutes={loggedMinutes} variant="mobile-full" />
      </div>
    </>
  );
}
