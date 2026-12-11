"use client";

import React from "react";
import { BarChart3, CheckCircle2, Lightbulb } from "lucide-react";
import type { MobileTab } from "@/types";

interface MobileNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
}

const TABS: {
  id: MobileTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}[] = [
  { id: "today", label: "Today", Icon: CheckCircle2 },
  { id: "vault", label: "Vault", Icon: Lightbulb },
  { id: "stats", label: "Stats", Icon: BarChart3 },
];

export function MobileNav({ activeTab, onSelectTab }: MobileNavProps) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[60px] frosted-bar border-t border-hairline dark:border-hairline-dark"
    >
      <div className="mx-auto grid h-full max-w-md grid-cols-3 items-center px-2">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-1 rounded-md active:scale-95 transition-transform duration-150 ${
                isActive
                  ? "text-primary dark:text-primary-on-dark font-semibold"
                  : "text-ink-muted-48 dark:text-body-muted font-normal"
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.1 : 1.75} />
              <span className="text-fine-print">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
