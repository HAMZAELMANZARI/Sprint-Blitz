'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CalendarRange, Kanban, ListTodo, PanelLeftClose, PanelLeftOpen, Settings, Users, X, Zap } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { useShell } from './AppShell';
import { computeSprintProgress } from '@/lib/sprint-progress';
import type { NavView } from '@/lib/types';

export function AppSidebar() {
  const { activeView, setActiveView, sidebarCollapsed, toggleSidebar, t, tasks, authEmail, signOut } = useWorkspace();
  const { mobileOpen, setMobileOpen, triggerRef } = useShell();
  const sheetRef = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);
  const [userOpen, setUserOpen] = useState(false);
  const progress = computeSprintProgress(tasks, 'sprint-24', 'points');

  const navItems: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'active-sprint', label: t.navSprint, icon: Kanban },
    { id: 'backlog', label: t.navBacklog, icon: ListTodo },
    { id: 'roadmap', label: t.navRoadmap, icon: CalendarRange },
    { id: 'team', label: t.navTeam, icon: Users },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.matches('input, textarea, select') || target.isContentEditable;
      if (event.key === '[' && !typing && window.innerWidth >= 1024) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [toggleSidebar]);

  useEffect(() => {
    if (!mobileOpen) return;
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const sheet = sheetRef.current;
    const getFocusables = () =>
      Array.from(
        sheet?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"]), input, select, textarea'
        ) ?? []
      ).filter((el) => el.offsetParent !== null);
    getFocusables()[0]?.focus();

    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = getFocusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const resize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    document.addEventListener('keydown', keydown);
    window.addEventListener('resize', resize);
    return () => {
      document.body.style.overflow = priorOverflow;
      document.removeEventListener('keydown', keydown);
      window.removeEventListener('resize', resize);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      triggerRef.current?.focus();
    };
  }, [mobileOpen, setMobileOpen, triggerRef]);

  useEffect(() => {
    if (!userOpen) return;
    const onDown = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserOpen(false);
        userButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [userOpen]);

  const renderNav = (inSheet: boolean) => (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        const showLabel = inSheet || !sidebarCollapsed;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveView(item.id);
              if (inSheet) setMobileOpen(false);
            }}
            aria-current={active ? 'page' : undefined}
            aria-label={!showLabel ? item.label : undefined}
            className={`group relative flex h-10 w-full items-center gap-3 rounded-lg px-3 text-label-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
              !showLabel ? 'justify-center px-0' : ''
            } ${
              active
                ? 'bg-light-secondary-container/70 text-light-on-secondary-container dark:bg-dark-secondary-container/60 dark:text-dark-on-secondary-container font-medium'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {showLabel && <span className="truncate">{item.label}</span>}
            {!showLabel && (
              <span
                role="tooltip"
                className="pointer-events-none absolute start-full ms-2 z-50 whitespace-nowrap rounded-md bg-light-on-surface px-2 py-1 text-label-md text-light-surface opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-dark-on-surface dark:text-dark-surface rtl:start-auto rtl:end-full rtl:ms-0 rtl:me-2"
              >
                {item.label}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const renderUser = (inSheet: boolean) => {
    const showText = inSheet || !sidebarCollapsed;
    
    // Parse a friendly name from the email if it exists (e.g. "admin@ehtshamul.com" -> "Admin")
    const rawName = authEmail ? authEmail.split('@')[0] : 'Sarah Jenkins';
    const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
    const initials = displayName
      .split(/[ ._-]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();

    return (
      <div ref={userMenuRef} className="relative">
        <button
          ref={userButtonRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={userOpen}
          aria-controls="sidebar-user-menu"
          aria-label={!showText ? 'Account menu' : undefined}
          onClick={() => setUserOpen((v) => !v)}
          className={`flex w-full items-center gap-3 rounded-lg px-1 py-2 text-start transition-colors duration-150 hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
            !showText ? 'justify-center' : ''
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-primary-container text-label-md text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
            {initials}
          </span>
          {showText && (
            <span className="flex flex-col min-w-0 flex-1 overflow-hidden">
              <span className="block truncate text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {displayName}
              </span>
              <span className="block truncate text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.roleLead}
              </span>
            </span>
          )}
        </button>
        
        {userOpen && showText && (
          <div
            id="sidebar-user-menu"
            role="menu"
            aria-label="Account"
            className="absolute bottom-full mb-2 w-full min-w-[12rem] rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-1 shadow-lg dark:border-dark-outline-variant dark:bg-dark-surface-container-lowest z-50"
          >
            <button
              role="menuitem"
              type="button"
              onClick={() => { setActiveView('settings'); setUserOpen(false); }}
              className="block w-full rounded px-2 py-2 text-start text-body-md text-light-on-surface hover:bg-light-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container"
            >
              {t.menuProfile}
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={() => { setActiveView('settings'); setUserOpen(false); }}
              className="block w-full rounded px-2 py-2 text-start text-body-md text-light-on-surface hover:bg-light-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container"
            >
              {t.menuSettings}
            </button>
            <a
              role="menuitem"
              href="#"
              className="block w-full rounded px-2 py-2 text-start text-body-md text-light-on-surface hover:bg-light-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container"
            >
              {t.menuHelp}
            </a>
            <hr className="my-1 border-light-outline-variant dark:border-dark-outline-variant" />
            <button
              role="menuitem"
              type="button"
              onClick={() => { setUserOpen(false); void signOut(); }}
              className="block w-full rounded px-2 py-2 text-start text-body-md text-light-error hover:bg-light-error-container/30 dark:text-dark-error dark:hover:bg-dark-error-container/30"
            >
              {t.menuSignOut}
            </button>
          </div>
        )}
      </div>
    );
  };

  const progressBlock = (inSheet: boolean) => {
    if (!inSheet && sidebarCollapsed) {
      return (
        <div className="flex justify-center">
          <span
            className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            aria-label={`${t.sprintProgressLabel}: ${progress.percent}%`}
          >
            {progress.percent}%
          </span>
        </div>
      );
    }
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="truncate">{t.sprintProgressLabel}</span>
          <span className="font-mono text-mono-sm tabular-nums">{progress.percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={t.sprintProgressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          className="h-1.5 w-full rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
              progress.percent === 100 ? 'bg-success' : 'bg-light-primary dark:bg-dark-primary'
            }`}
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
          {t.daysRemaining}
        </p>
      </div>
    );
  };

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside
        id="workspace-sidebar"
        aria-label="Workspace navigation"
        className={`hidden h-screen sticky top-0 shrink-0 flex-col justify-between overflow-y-auto overflow-x-hidden border-e border-light-outline-variant/70 bg-light-surface-container-low py-4 transition-[width] duration-200 ease-out dark:border-dark-outline-variant/70 dark:bg-dark-surface-container-low lg:flex ${
          sidebarCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* Brand & Toggle */}
          <div className="flex h-12 shrink-0 items-center justify-between px-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                <Zap className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true" aria-label="Sprint Blitz" />
              </span>
              {!sidebarCollapsed && (
                <span className="truncate font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Sprint Blitz
                </span>
              )}
            </div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-expanded="true"
                aria-controls="workspace-sidebar"
                aria-label={t.collapseSidebar}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:focus-visible:ring-dark-primary"
              >
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
          
          {sidebarCollapsed && (
            <div className="flex justify-center pb-2 pt-1 shrink-0">
              <button
                type="button"
                onClick={toggleSidebar}
                aria-expanded="false"
                aria-controls="workspace-sidebar"
                aria-label={t.expandSidebar}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:focus-visible:ring-dark-primary"
              >
                <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Nav Links */}
          <div className="px-2.5 flex-1 overflow-y-auto mt-2">
            {renderNav(false)}
          </div>
        </div>

        {/* Bottom Section: Progress & User */}
        <div className="border-t border-light-outline-variant/60 px-3 pt-3 space-y-3 shrink-0 dark:border-dark-outline-variant/60">
          {progressBlock(false)}
          {renderUser(false)}
        </div>
      </aside>

      {/* MOBILE SHEET */}
      {mobileOpen && (
        <>
          <button
            type="button"
            aria-label={t.closeNavigation}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-[rgba(14,14,12,0.45)] backdrop-blur-[2px] lg:hidden"
          />
          <aside
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation"
            className="fixed inset-y-0 start-0 z-50 flex w-72 max-w-[85vw] flex-col justify-between border-e border-light-outline-variant bg-light-surface-container-low p-3 shadow-lg dark:border-dark-outline-variant dark:bg-dark-surface-container-low lg:hidden"
          >
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex h-12 shrink-0 items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                  <Zap className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true" />
              </span>
                  <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Sprint Blitz
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={t.closeNavigation}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container dark:focus-visible:ring-dark-primary"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 flex-1 overflow-y-auto">{renderNav(true)}</div>
            </div>
            
            <div className="border-t border-light-outline-variant/60 pt-3 space-y-3 shrink-0 dark:border-dark-outline-variant/60">
              {progressBlock(true)}
              {renderUser(true)}
            </div>
          </aside>
        </>
      )}
    </>
  );
}