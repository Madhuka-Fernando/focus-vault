"use client";

import React, { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { TodayBoard } from "@/components/today/TodayBoard";
import { IdeaVault } from "@/components/vault/IdeaVault";
import { promoteIdeaToToday, useDailyTasks } from "@/db/hooks";
import { getTodayDateString } from "@/utils/dateUtils";
import type { Idea, MobileTab } from "@/types";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<MobileTab>("today");
  const [todayKey, setTodayKey] = useState<string>("");

  useEffect(() => {
    setTodayKey(getTodayDateString());
  }, []);

  const resolvedDate = todayKey || "1970-01-01";
  const { totalLoggedMinutes } = useDailyTasks(resolvedDate);

  const handlePromoteIdea = async (idea: Idea) => {
    const targetDate = todayKey || getTodayDateString();
    await promoteIdeaToToday(idea, targetDate);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas-parchment dark:bg-canvas-dark">
      <Header loggedMinutes={totalLoggedMinutes} />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-4 md:pt-6 pb-24 md:pb-12">
        {/* Responsive Split Workspace on Desktop (>768px) / Tabbed View on Mobile (<=768px) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT PANEL: Idea Vault (Zero-Friction Capture + Promote to Today) */}
          <section
            aria-label="Idea Vault"
            className={`${
              activeTab === "vault" ? "block" : "hidden"
            } md:block md:col-span-5 lg:col-span-5`}
          >
            <IdeaVault onPromoteIdea={handlePromoteIdea} />
          </section>

          {/* RIGHT PANEL: "Rule of 3" Today's Focus Board */}
          <section
            aria-label="Today's Focus"
            className={`${
              activeTab === "today" ? "block" : "hidden"
            } md:block md:col-span-7 lg:col-span-7`}
          >
            <TodayBoard date={resolvedDate} />
          </section>

          {/* MOBILE STATS TAB SKELETON (Visible when 'Stats' tab is selected on mobile) */}
          <section
            aria-label="Consistency and Stats"
            className={`${
              activeTab === "stats" ? "block" : "hidden"
            } md:hidden`}
          >
            <div className="h-5 flex items-center px-1 mb-2.5">
              <span className="section-kicker">CONSISTENCY & REFLECTION</span>
            </div>
            <div className="rounded-lg bg-canvas-light dark:bg-surface-dark-card border border-hairline-light dark:border-surface-dark-alt px-[24px] py-[20px]">
              <p className="text-body-strong font-semibold text-ink-light dark:text-text-base-dark mb-1">
                12-Week Activity Grid & Evening Check-In
              </p>
              <p className="text-body font-normal text-ink-light-muted dark:text-text-near-white">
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
