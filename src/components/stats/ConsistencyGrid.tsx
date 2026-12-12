"use client";

import React, { useMemo, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { useConsistencyActivity, useDailyLog } from "@/db/hooks";
import {
  buildTwelveWeekGrid,
  formatHours,
  formatLoggedDuration,
  getTodayDateString,
} from "@/utils/dateUtils";

interface ConsistencyGridProps {
  todayDate: string;
  onOpenEveningCheckIn: () => void;
}

function getIntensityLevel(
  completedCount: number,
  totalMinutesLogged: number
): 0 | 1 | 2 | 3 | 4 {
  const score = totalMinutesLogged + completedCount * 45;
  if (score <= 0) return 0;
  if (score < 45) return 1;
  if (score < 105) return 2;
  if (score < 195) return 3;
  return 4;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light/80 dark:border-surface-dark-alt",
  1: "bg-[#1db954]/25 dark:bg-[#1ed760]/25 border border-[#1db954]/20 dark:border-[#1ed760]/20",
  2: "bg-[#1db954]/50 dark:bg-[#1ed760]/50 border border-[#1db954]/30 dark:border-[#1ed760]/30",
  3: "bg-[#1db954]/75 dark:bg-[#1ed760]/75 border border-[#1db954]/40 dark:border-[#1ed760]/40",
  4: "bg-accent-green-border dark:bg-accent-green border border-accent-green-border dark:border-accent-green",
};

const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

export function ConsistencyGrid({
  todayDate,
  onOpenEveningCheckIn,
}: ConsistencyGridProps) {
  const safeToday =
    !todayDate || todayDate === "1970-01-01"
      ? getTodayDateString()
      : todayDate;

  const grid = useMemo(() => buildTwelveWeekGrid(safeToday), [safeToday]);
  const activityMap = useConsistencyActivity(grid.startDate, grid.endDate);
  const todayLog = useDailyLog(safeToday);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const hasReflectedToday = Boolean(
    todayLog?.helpedTag || todayLog?.blockerTag || todayLog?.note
  );

  const summaryStats = useMemo(() => {
    let activeDays = 0;
    let completedTasks = 0;
    let loggedMinutes = 0;

    for (const week of grid.weeks) {
      for (const cell of week) {
        if (cell.isFuture) continue;
        const entry = activityMap[cell.date];
        if (!entry) continue;
        const hasActivity =
          entry.completedCount > 0 ||
          entry.totalMinutesLogged > 0 ||
          Boolean(entry.helpedTag || entry.blockerTag || entry.note);
        if (hasActivity) activeDays += 1;
        completedTasks += entry.completedCount || 0;
        loggedMinutes += entry.totalMinutesLogged || 0;
      }
    }

    return { activeDays, completedTasks, loggedMinutes };
  }, [grid.weeks, activityMap]);

  const inspectedDate = selectedDate || safeToday;
  const inspectedCell = useMemo(() => {
    for (const week of grid.weeks) {
      for (const cell of week) {
        if (cell.date === inspectedDate) return cell;
      }
    }
    return null;
  }, [grid.weeks, inspectedDate]);

  const inspectedLog = activityMap[inspectedDate];

  const monthByCol = useMemo(() => {
    const map: Record<number, string> = {};
    for (const m of grid.monthLabels) {
      map[m.colIndex] = m.label;
    }
    return map;
  }, [grid.monthLabels]);

  return (
    <div>
      {/* Section Kicker Header */}
      <div className="h-5 flex items-center justify-between px-1 mb-2.5">
        <span className="section-kicker">CONSISTENCY & REFLECTION</span>
        <span className="text-fine-print font-normal text-ink-subtle dark:text-text-silver tabular-nums leading-none">
          Last 12 weeks
        </span>
      </div>

      {/* Main 18px Consistency Card (Zero Drop-Shadow) */}
      <div className="rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt px-[24px] py-[20px]">
        {/* Top Row: Calm Cumulative Totals + 30-Sec Evening Check-In Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-5">
            <div>
              <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
                Active days
              </span>
              <span className="mt-0.5 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
                {summaryStats.activeDays}
              </span>
            </div>

            <div className="h-7 w-[1px] bg-hairline-light dark:bg-surface-dark-alt" />

            <div>
              <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
                Completed
              </span>
              <span className="mt-0.5 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
                {summaryStats.completedTasks}
              </span>
            </div>

            <div className="h-7 w-[1px] bg-hairline-light dark:bg-surface-dark-alt" />

            <div>
              <span className="block text-micro-label uppercase font-semibold text-ink-subtle dark:text-text-silver">
                Focus logged
              </span>
              <span className="mt-0.5 block text-body-strong font-semibold text-ink-light dark:text-text-base-dark tabular-nums">
                {formatHours(summaryStats.loggedMinutes)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenEveningCheckIn}
            className={`inline-flex h-9 items-center gap-1.5 px-4 rounded-pill text-pill-label font-semibold active:scale-95 transition-all duration-150 ${
              hasReflectedToday
                ? "bg-accent-green-tint-light dark:bg-accent-green-tint-dark border border-accent-green-border/40 dark:border-accent-green/40 text-accent-green-border dark:text-accent-green"
                : "bg-accent-green text-on-accent-green"
            }`}
          >
            {hasReflectedToday ? (
              <>
                <Check size={14} strokeWidth={2.3} />
                <span className="leading-none">Reflected today</span>
              </>
            ) : (
              <>
                <Sparkles size={13} strokeWidth={2.2} />
                <span className="leading-none">Evening check-in</span>
              </>
            )}
          </button>
        </div>

        {/* 12-Week GitHub-Style Activity Heatmap */}
        <div className="select-none">
          {/* Month Header Row */}
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-7 shrink-0" aria-hidden="true" />
            <div className="grid flex-1 grid-cols-12 gap-1.5">
              {grid.weeks.map((_, colIdx) => (
                <div
                  key={`month-${colIdx}`}
                  className="h-3.5 text-fine-print font-normal text-ink-subtle dark:text-text-silver leading-none"
                >
                  {monthByCol[colIdx] || ""}
                </div>
              ))}
            </div>
          </div>

          {/* 7 Weekday Rows x 12 Week Columns */}
          <div className="flex items-stretch gap-2">
            {/* Weekday Micro-Labels */}
            <div
              className="w-7 shrink-0 grid grid-rows-7 gap-1.5"
              aria-hidden="true"
            >
              {DAY_LABELS.map((label, rowIdx) => (
                <div
                  key={`dow-${rowIdx}`}
                  className="flex items-center text-fine-print font-normal text-ink-subtle dark:text-text-silver leading-none"
                >
                  {label}
                </div>
              ))}
            </div>

            {/* 12 Columns */}
            <div
              role="grid"
              aria-label="12-week focus consistency heatmap"
              className="grid flex-1 grid-cols-12 gap-1.5"
            >
              {grid.weeks.map((week, colIdx) => (
                <div
                  key={`week-${colIdx}`}
                  role="row"
                  className="grid grid-rows-7 gap-1.5"
                >
                  {week.map((cell) => {
                    if (cell.isFuture) {
                      return (
                        <div
                          key={cell.date}
                          aria-hidden="true"
                          className="aspect-square w-full max-w-[22px] rounded-xs bg-surface-pearl/40 dark:bg-surface-dark-mid/35 border border-transparent opacity-40"
                        />
                      );
                    }

                    const log = activityMap[cell.date];
                    const completed = log?.completedCount ?? 0;
                    const minutes = log?.totalMinutesLogged ?? 0;
                    const level = getIntensityLevel(completed, minutes);
                    const isSelected = inspectedDate === cell.date;

                    const cellSummary = `${cell.shortLabel}: ${completed} ${
                      completed === 1 ? "task" : "tasks"
                    } completed, ${formatLoggedDuration(minutes)} logged`;

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => setSelectedDate(cell.date)}
                        onMouseEnter={() => setSelectedDate(cell.date)}
                        aria-label={cellSummary}
                        title={cellSummary}
                        className={`aspect-square w-full max-w-[22px] rounded-xs active:scale-95 transition-all duration-150 ${
                          LEVEL_CLASSES[level]
                        } ${
                          cell.isToday
                            ? "ring-1 ring-ink-light/55 dark:ring-text-base-dark/70"
                            : ""
                        } ${
                          isSelected && !cell.isToday
                            ? "ring-1 ring-accent-blue"
                            : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Footer: Inspected Day Summary + Less/More Legend */}
        <div className="mt-4 pt-3.5 border-t border-hairline-light dark:border-surface-dark-alt flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex flex-wrap items-center gap-2 text-fine-print font-normal text-ink-light-muted dark:text-text-near-white tabular-nums">
            <span className="font-semibold text-ink-light dark:text-text-base-dark">
              {inspectedCell?.isToday
                ? `Today (${inspectedCell.shortLabel})`
                : inspectedCell?.shortLabel || inspectedDate}
            </span>
            <span>·</span>
            <span>
              {inspectedLog?.completedCount ?? 0} completed ·{" "}
              {formatLoggedDuration(inspectedLog?.totalMinutesLogged ?? 0)}{" "}
              logged
            </span>

            {inspectedLog?.helpedTag && (
              <span className="inline-flex items-center rounded-pill bg-accent-green-tint-light dark:bg-accent-green-tint-dark px-2 py-0.5 text-fine-print font-semibold text-accent-green-border dark:text-accent-green">
                + {inspectedLog.helpedTag}
              </span>
            )}

            {inspectedLog?.blockerTag && (
              <span className="inline-flex items-center rounded-pill bg-warning-orange-tint px-2 py-0.5 text-fine-print font-semibold text-ink-light dark:text-warning-orange">
                {inspectedLog.blockerTag}
              </span>
            )}
          </div>

          {/* Color Scale Legend */}
          <div
            className="flex items-center gap-1.5 text-fine-print font-normal text-ink-subtle dark:text-text-silver shrink-0"
            aria-label="Activity intensity legend"
          >
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`inline-block h-3 w-3 rounded-[3px] ${LEVEL_CLASSES[lvl]}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        {/* Today's Reflection Note Preview (if user added a note today) */}
        {todayLog?.note && (
          <div className="mt-3 rounded-md bg-surface-pearl dark:bg-surface-dark-mid border border-hairline-light dark:border-border-dark px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-caption font-normal text-ink-light-muted dark:text-text-near-white break-words">
              &ldquo;{todayLog.note}&rdquo;
            </p>
            <button
              type="button"
              onClick={onOpenEveningCheckIn}
              className="shrink-0 text-pill-label font-semibold text-accent-blue active:scale-95 transition-transform duration-150"
            >
              Edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
