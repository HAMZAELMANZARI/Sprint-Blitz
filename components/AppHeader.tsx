'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bell, Menu, Plus } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { useShell, Breadcrumb, LanguageSwitcher, ThemeToggle, FocusModeToggle } from './AppShell';

export function AppHeader() {
  const { activeView, tasks, lang, t, setActiveView, setIsNewTaskOpen, canManage, signOut, authEmail } = useWorkspace();
  const { mobileOpen, setMobileOpen, triggerRef } = useShell();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unread, setUnread] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    return localStorage.getItem('sb_test_notif') !== '0' ? 3 : 0;
  });

  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notificationsOpen]);

  const initials = (authEmail ?? 'Sarah Jenkins')
    .split(/[@ .]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const count = tasks.filter((item) => item.sprint === 'sprint-24').length;
  const formattedCount = new Intl.NumberFormat(lang, { useGrouping: false }).format(count);
  const subtitle =
    lang === 'fr'
      ? `${formattedCount} tâches · Fin le 12 déc.`
      : lang === 'ar'
      ? `${formattedCount} مهمة · ينتهي ١٢ ديسمبر`
      : `${formattedCount} tasks · Ends Dec 12`;

  const headerTitle = (() => {
    switch (activeView) {
      case 'active-sprint': return t.sprintTitle;
      case 'backlog': return t.backlogTitle;
      case 'roadmap': return t.planningTitle;
      case 'team': return t.teamTitle;
      case 'settings': return t.settingsTitle;
      default: return t.sprintTitle;
    }
  })();

  // FIX: Only show the "13 tasks" subtitle on views where it makes sense
  const showSubtitle = activeView !== 'settings';

  return (
    <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface-container-lowest/95 backdrop-blur-md dark:border-dark-outline-variant dark:bg-dark-surface-container-lowest/95">
      <div className="flex min-h-16 items-center justify-between gap-3 px-3 py-2 lg:px-6">
        
        {/* Left Side: Menu, Breadcrumb, Title */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            ref={triggerRef}
            type="button"
            aria-label={t.openNavigation}
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex flex-col min-w-0 flex-1 justify-center">
            {/* FIX: Hide breadcrumbs on mobile to save space, show on md+ */}
            <div className="hidden md:block">
              <Breadcrumb />
            </div>
            
            <div className="flex min-w-0 items-center gap-2">
              {/* FIX: Responsive text size. Smaller on mobile, larger on desktop. */}
              <h1 className="truncate font-headline text-[20px] leading-tight text-light-on-surface dark:text-dark-on-surface lg:text-headline-lg">
                {headerTitle}
              </h1>
              <span className="h-2 w-2 shrink-0 rounded-full bg-success" aria-label="Active" />
            </div>
            
            {/* FIX: Conditionally render subtitle to prevent it from showing on Settings */}
            {showSubtitle && (
              <p className="hidden truncate text-body-sm text-light-on-surface-variant lg:block dark:text-dark-on-surface-variant">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right Side: Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <FocusModeToggle />

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => { setNotificationsOpen((v) => !v); }}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container dark:border-dark-outline-variant dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unread > 0 && <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-light-error notif-dot dark:bg-dark-error" />}
            </button>

            {notificationsOpen && (
              <div
                className="fixed start-2 end-2 top-[4.25rem] z-50 overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-xl dark:border-dark-outline-variant dark:bg-dark-surface-container-lowest sm:absolute sm:start-auto sm:end-0 sm:top-full sm:mt-2 sm:w-80"
              >
                <div className="flex items-center justify-between border-b border-light-outline-variant px-4 py-3 dark:border-dark-outline-variant">
                  <h2 className="text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface">{t.notifTitle}</h2>
                  <button
                    type="button"
                    onClick={() => { setUnread(0); localStorage.setItem('sb_test_notif', '0'); }}
                    className="text-label-md font-medium text-light-primary hover:underline dark:text-dark-primary"
                  >
                    {t.notifMarkAll}
                  </button>
                </div>
                {/* FIX: Added max-h and overflow-y-auto so it scrolls on small screens */}
                <ul className="max-h-[60vh] overflow-y-auto">
                  <li className="border-b border-light-outline-variant/50 px-4 py-3 dark:border-dark-outline-variant/50">
                    <p className="text-label-lg text-light-on-surface dark:text-dark-on-surface">Alex mentioned you in SB-118</p>
                    <p className="mt-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">2 min ago</p>
                  </li>
                  <li className="border-b border-light-outline-variant/50 px-4 py-3 dark:border-dark-outline-variant/50">
                    <p className="text-label-lg text-light-on-surface dark:text-dark-on-surface">SB-120 moved to Review</p>
                    <p className="mt-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">18 min ago</p>
                  </li>
                  <li className="px-4 py-3">
                    <p className="text-label-lg text-light-on-surface dark:text-dark-on-surface">Sprint 24 ends in 3 days</p>
                    <p className="mt-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">1 hour ago</p>
                  </li>
                </ul>
              </div>
            )}
          </div>

          <LanguageSwitcher />
          <ThemeToggle />

          {/* New Task Button */}
          {canManage && (
            <button
              type="button"
              onClick={() => setIsNewTaskOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-light-primary px-3 text-label-lg text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:hover:bg-dark-primary-container"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.btnNewTask}</span>
            </button>
          )}

          
        </div>
      </div>
    </header>
  );
}