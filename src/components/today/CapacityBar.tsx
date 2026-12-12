"use client";

import React from "react";
import { DAILY_CAPACITY_MINUTES } from "@/db/db";
import { formatHours, formatLoggedDuration } from "@/utils/dateUtils";

interface CapacityBarProps {
  loggedMinutes: number;
  capacityMinutes?: number;
}

export function CapacityBar({
  loggedMinutes,
  capacityMinutes = DAILY_CAPACITY_MINUTES,
}: CapacityBarProps) {
  const safeLogged = Math.max(0, loggedMinutes);
  const ratio = Math.min(safeLogged / capacityMinutes, 1);
  const isOverCapacity = safeLogged > capacityMinutes;
  const capacityHoursLabel = formatHours(capacityMinutes);

  const tooltip = isOverCapacity
    ? `${formatLoggedDuration(
        safeLogged
      )} logged today — gently past the ${capacityHoursLabel} realistic focus capacity`
    : `${formatLoggedDuration(
        safeLogged
      )} logged of ${capacityHoursLabel} daily realistic focus capacity`;

  return (
    <div
      role="meter"
      aria-label="Daily focus capacity"
      aria-valuenow={safeLogged}
      aria-valuemin={0}
      aria-valuemax={capacityMinutes}
      title={tooltip}
      className={`flex items-center gap-2.5 h-8 px-3 rounded-pill border transition-colors duration-200 ${
        isOverCapacity
          ? "bg-warning-tint border-warning-amber/35"
          : "bg-canvas dark:bg-surface-tile-1 border-hairline dark:border-hairline-dark"
      }`}
    >
      <span
        className={`text-pill-label font-semibold tabular-nums leading-none transition-colors duration-200 ${
          isOverCapacity
            ? "text-warning-amber"
            : "text-ink dark:text-body-on-dark"
        }`}
      >
        {formatHours(safeLogged)} / {capacityHoursLabel}
      </span>

      <div className="w-12 sm:w-16 h-[4px] rounded-pill bg-surface-pearl dark:bg-surface-tile-2 overflow-hidden">
        <div
          className={`h-full rounded-pill transition-all duration-300 ${
            isOverCapacity
              ? "bg-warning-amber"
              : "bg-primary dark:bg-primary-on-dark"
          }`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
