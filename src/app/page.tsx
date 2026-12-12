"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { BackupModal } from "@/components/settings/BackupModal";
import { ConsistencyGrid } from "@/components/stats/ConsistencyGrid";
import { EveningCheckIn } from "@/components/stats/EveningCheckIn";
import { TodayBoard } from "@/components/today/TodayBoard";
import { IdeaVault } from "@/components/vault/IdeaVault";
import { promoteIdeaToToday, useDailyTasks } from "@/db/hooks";
import { getTodayDateString } from "@/utils/dateUtils";
import {
  enterMiniBarWindow,
  restoreFullWorkspaceWindow,
} from "@/utils/tauriWindow";
import type { Idea, MobileTab } from "@/types";

export default function HomePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MobileTab>("today");
  const [todayKey, setTodayKey] = useState<string>("");
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  useEffect(() => {
    setTodayKey(getTodayDateString());
    // If returning from `/mini` via history navigation inside Tauri, ensure full window size is restored
    void restoreFullWorkspaceWindow(true);
  }, []);

  const resolvedDate = todayKey || "1970-01-01";
  const { totalLoggedMinutes } = useDailyTasks(resolvedDate);

  const handlePromoteIdea = async (idea: Idea) => {
    const targetDate = todayKey || getTodayDateString();
    await promoteIdeaToToday(idea, targetDate);
  };

  const handleOpenMiniBar = async () => {
    await enterMiniBarWindow();
    router.push("/mini");
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas-parchment dark:bg-canvas-dark">
      <Header
        loggedMinutes={totalLoggedMinutes}
        onOpenMiniBar={() => void handleOpenMiniBar()}
        onOpenBackup={() => setIsBackupOpen(true)}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-4 md:pt-6 pb-24 md:pb-12">
        {/* Responsive Split Workspace on Desktop (>=768px) / Tabbed View on Mobile (<768px) */}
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

          {/* RIGHT PANEL ON DESKTOP: Today's Focus Board + 12-Week Consistency & Reflection */}
          <div
            className={`${
              activeTab === "today" || activeTab === "stats"
                ? "block"
                : "hidden"
            } md:block md:col-span-7 lg:col-span-7`}
          >
            <section
              aria-label="Today's Focus"
              className={`${
                activeTab === "today" ? "block" : "hidden"
              } md:block`}
            >
              <TodayBoard date={resolvedDate} />
            </section>

            <section
              aria-label="Consistency and Reflection"
              className={`${
                activeTab === "stats" ? "block" : "hidden"
              } md:block md:mt-8`}
            >
              <ConsistencyGrid
                todayDate={resolvedDate}
                onOpenEveningCheckIn={() => setIsCheckInOpen(true)}
              />
            </section>
          </div>
        </div>
      </main>

      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <EveningCheckIn
        isOpen={isCheckInOpen}
        date={resolvedDate}
        onClose={() => setIsCheckInOpen(false)}
      />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
      />
    </div>
  );
}
