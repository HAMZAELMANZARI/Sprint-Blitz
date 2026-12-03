'use client';

import React from 'react';
import {
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
  Kanban,
  Inbox,
  Route,
  Users,
  Settings,
} from 'lucide-react';
import type { NavView } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';

export function Sidebar() {
  const {
    activeView,
    setActiveView,
    sidebarCollapsed,
    toggleSidebar,
    t,
    members,
    currentMemberId,
    currentRole,
    authEmail,
  } = useWorkspace();

  const currentMember = members.find((member) => member.id === currentMemberId) ?? null;
  const memberName = currentMember?.name ?? authEmail ?? 'Workspace member';
  const memberInitials = currentMember?.initials ?? memberName.slice(0, 2).toUpperCase();
  const memberRole =
    currentRole === 'owner' || currentRole === 'admin' ? t.roleLead : 'Team member';

  const navItems: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'active-sprint', label: t.navSprint, icon: Kanban },
    { id: 'backlog', label: t.navBacklog, icon: Inbox },
    { id: 'roadmap', label: t.navRoadmap, icon: Route },
    { id: 'team', label: t.navTeam, icon: Users },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  return (
    <aside
      aria-label="Primary workspace navigation"
      className={`${
        sidebarCollapsed ? 'w-16' : 'w-56'
      } shrink-0 min-h-screen bg-light-surface-container-low dark:bg-dark-surface-container-low border-e border-light-outline-variant dark:border-dark-outline-variant hidden lg:flex flex-col justify-between p-4 transition-all duration-150 ease-out`}
    >
      <div className="flex flex-col gap-6">
        {/* Brand + Collapse Toggle */}
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface tracking-tight truncate">
                Sprint Blitz
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary shrink-0 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Identity */}
      <div
        className={`border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex items-center gap-3 px-1 ${
          sidebarCollapsed ? 'justify-center' : ''
        }`}
      >
        <Avatar memberId={currentMemberId ?? memberInitials} />
        {!sidebarCollapsed && (
          <div className="min-w-0 flex flex-col">
            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {memberName}
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {memberRole}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
