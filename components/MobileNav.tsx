'use client';

import React from 'react';
import { Kanban, Inbox, Route, Users } from 'lucide-react';
import type { NavView } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';

export function MobileNav() {
  const { activeView, setActiveView, t } = useWorkspace();

  const items: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'active-sprint', label: t.navSprintShort, icon: Kanban },
    { id: 'backlog', label: t.navBacklog, icon: Inbox },
    { id: 'roadmap', label: t.navRoadmap, icon: Route },
    { id: 'team', label: t.navTeam, icon: Users },
  ];

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="lg:hidden sticky bottom-0 z-20 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant px-2 py-1.5 grid grid-cols-4 gap-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              isActive
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span className="truncate max-w-full">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
