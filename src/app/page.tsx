"use client";

import React, { useEffect, useState } from "react";
import { Database, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { useDailyTasks, useDatabaseReady } from "@/db/hooks";
import { getTodayDateString } from "@/utils/dateUtils";
import type { MobileTab } from "@/types";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<MobileTab>("today");
  const [todayKey, setTodayKey] = useState<string>("");

  useEffect(() => {
    setTodayKey(getTodayDateString());
  }, []);

  const { isReady, error, counts } = useDatabaseReady();
  const { totalLoggedMinutes } = useDailyTasks(todayKey || "1970-01-01");

  return (
    <div className="min-h-screen flex flex-col bg-canvas-parchment dark:bg-surface-dark-canvas">
      <Header loggedMinutes={totalLoggedMinutes} />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {/* Responsive Split Workspace on Desktop (>768px) / Tabbed View on Mobile (<=768px) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT PANEL: Idea Vault Skeleton */}
          <section
            aria-label="Idea Vault"
            className={`${
              activeTab === "vault" ? "block" : "hidden"
            } md:block md:col-span-5 lg:col-span-4`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="section-kicker">IDEA VAULT</span>
              <span className="text-fine-print text-ink-muted-48 dark:text-body-muted tabular-nums">
                {counts.ideas} saved
              </span>
            </div>

            {/* Capture Pill Input Skeleton (design.md: 44px height, 9999px pill radius, 17px body text) */}
            <div className="h-[44px] w-full rounded-pill bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[18px] flex items-center text-body text-ink-muted-48 dark:text-body-muted mb-3">
              <span>Capture an idea... (Milestone 2)</span>
            </div>

            {/* Hairline Vault Container */}
            <div className="rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[20px]">
              <p className="text-body-strong font-semibold text-ink dark:text-body-on-dark mb-1">
                Zero-Friction Capture
              </p>
              <p className="text-body text-ink-muted-80 dark:text-body-muted">
                Unstructured thoughts live here without dates, tags, or overdue
                pressure until you promote them to today.
              </p>
            </div>
          </section>

          {/* RIGHT PANEL: Today's Focus Board Skeleton */}
          <section
            aria-label="Today's Focus"
            className={`${
              activeTab === "today" ? "block" : "hidden"
            } md:block md:col-span-7 lg:col-span-8 space-y-6`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="section-kicker">MAIN 3 PRIORITIES</span>
                <span className="text-fine-print text-ink-muted-48 dark:text-body-muted">
                  Soft Cap · Rule of 3
                </span>
              </div>

              {/* 3 Main Priority Empty Slot Cards (design.md: 18px radius, 1px dashed #d2d2d7 hairline, 20px 24px padding) */}
              <div className="space-y-3">
                {[1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-lg border border-dashed border-hairline-dashed dark:border-white/[0.14] px-[24px] py-[20px] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-pearl dark:bg-surface-tile-1 text-fine-print font-semibold text-ink-muted-48 dark:text-body-muted tabular-nums">
                        {slot}
                      </span>
                      <span className="text-caption text-ink-muted-48 dark:text-body-muted">
                        + Pick a priority from Vault or type here
                      </span>
                    </div>
                    <span className="hidden sm:inline-block text-fine-print text-ink-muted-48 dark:text-body-muted">
                      Milestone 3
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Local Database Status Card (Verifies Dexie IndexedDB Layer for Milestone 1) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="section-kicker">LOCAL DATABASE LAYER</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill bg-primary-tint text-pill-label font-semibold text-primary dark:text-primary-on-dark">
                  <Sparkles size={12} strokeWidth={2} />
                  <span>{isReady ? "IndexedDB Ready" : "Connecting..."}</span>
                </span>
              </div>

              <div className="rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[20px]">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-body-strong font-semibold text-ink dark:text-body-on-dark">
                      FocusVaultDB · Pure Local-First Storage
                    </h2>
                    <p className="text-caption text-ink-muted-80 dark:text-body-muted mt-0.5">
                      {error
                        ? `Database notice: ${error}`
                        : "Dexie.js schema initialized locally in your browser with zero external servers."}
                    </p>
                  </div>
                  <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-pearl dark:bg-surface-tile-2 text-primary dark:text-primary-on-dark">
                    <Database size={17} strokeWidth={1.9} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-md bg-surface-pearl dark:bg-surface-tile-2 px-3.5 py-2.5">
                    <div className="text-micro-label uppercase font-semibold text-ink-muted-48 dark:text-body-muted">
                      IDEAS
                    </div>
                    <div className="text-body-strong font-semibold text-ink dark:text-body-on-dark tabular-nums mt-1">
                      {counts.ideas}
                    </div>
                  </div>
                  <div className="rounded-md bg-surface-pearl dark:bg-surface-tile-2 px-3.5 py-2.5">
                    <div className="text-micro-label uppercase font-semibold text-ink-muted-48 dark:text-body-muted">
                      TASKS
                    </div>
                    <div className="text-body-strong font-semibold text-ink dark:text-body-on-dark tabular-nums mt-1">
                      {counts.tasks}
                    </div>
                  </div>
                  <div className="rounded-md bg-surface-pearl dark:bg-surface-tile-2 px-3.5 py-2.5">
                    <div className="text-micro-label uppercase font-semibold text-ink-muted-48 dark:text-body-muted">
                      DAILY LOGS
                    </div>
                    <div className="text-body-strong font-semibold text-ink dark:text-body-on-dark tabular-nums mt-1">
                      {counts.dailyLogs}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* MOBILE STATS TAB SKELETON (Visible when 'Stats' tab is selected on mobile) */}
          <section
            aria-label="Consistency and Stats"
            className={`${
              activeTab === "stats" ? "block" : "hidden"
            } md:hidden space-y-3`}
          >
            <span className="section-kicker block">CONSISTENCY & REFLECTION</span>
            <div className="rounded-lg bg-canvas dark:bg-surface-tile-1 border border-hairline dark:border-hairline-dark px-[24px] py-[20px]">
              <p className="text-body-strong font-semibold text-ink dark:text-body-on-dark mb-1">
                12-Week Activity Grid & Evening Check-In
              </p>
              <p className="text-body text-ink-muted-80 dark:text-body-muted">
                Calm consistency tracking without streak-reset guilt arrives in
                Milestone 5.
              </p>
            </div>
          </section>
        </div>
      </main>

      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
