'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, FlaskConical, Focus, Moon, Sun } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { AppSidebar } from './AppSidebar';
import { AppHeader } from './AppHeader';

interface ShellContextValue {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
  const value = useContext(ShellContext);
  if (!value) throw new Error('useShell must be used within AppShell');
  return value;
}

export function SkipToContent() {
  const { t } = useWorkspace();
  return (
    <a
      href="#main-content"
      onClick={(event) => {
        event.preventDefault();
        const main = document.getElementById('main-content');
        main?.focus();
        main?.scrollIntoView({ block: 'start' });
      }}
      className="fixed z-[100] top-2 start-2 -translate-y-16 focus:translate-y-0 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 py-2 rounded-lg text-label-lg transition-transform duration-150 ease-out"
    >
      {t.skipToContent}
    </a>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme, t } = useWorkspace();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
      aria-label={t.toggleTheme}
      className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
    >
      {theme === 'dark'
        ? <Sun className="w-4 h-4" aria-hidden="true" />
        : <Moon className="w-4 h-4" aria-hidden="true" />}
    </button>
  );
}

export function FocusModeToggle() {
  const { focusMode, toggleFocusMode, t } = useWorkspace();
  return (
    <button
      type="button"
      onClick={toggleFocusMode}
      aria-pressed={focusMode}
      className={`hidden xl:inline-flex h-9 px-3 rounded-lg border items-center gap-1.5 text-label-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
        focusMode
          ? 'border-light-primary bg-light-secondary-container text-light-on-secondary-container dark:border-dark-primary dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
          : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
      }`}
    >
      <Focus className="w-4 h-4" aria-hidden="true" />
      <span>{focusMode ? t.exitFocus : t.btnFocus}</span>
    </button>
  );
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useWorkspace();
  return (
    <div
      role="group"
      aria-label={t.language}
      className={`${compact ? 'grid grid-cols-3 gap-1.5 w-full border-0 bg-transparent p-0' : 'hidden sm:inline-flex h-9'} items-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-0.5`}
    >
      {(['en', 'fr', 'ar'] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`${compact ? 'min-h-[44px] rounded-lg border text-label-md' : 'h-7 px-2 rounded text-label-md'} transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
            compact
              ? lang === code
                ? 'border-light-primary bg-light-secondary-container text-light-on-secondary-container dark:border-dark-primary dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
                : 'border-light-outline-variant text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
              : lang === code
              ? 'bg-light-surface-container-lowest text-light-primary dark:bg-dark-surface-container-lowest dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function Breadcrumb() {
  const { t } = useWorkspace();
  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1 min-w-0 text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
      <span>{t.crumbProjects}</span>
      <ChevronRight className="w-[14px] h-[14px] rtl:rotate-180" aria-hidden="true" />
      <span>{t.crumbAtlas}</span>
      <ChevronRight className="w-[14px] h-[14px] rtl:rotate-180" aria-hidden="true" />
      <span className="text-light-on-surface dark:text-dark-on-surface" aria-current="page">
        {t.crumbSprint24}
      </span>
    </nav>
  );
}

export function ViewSwitcher() {
  const { viewMode, setViewMode, setActiveView, t } = useWorkspace();
  return (
    <div
      role="group"
      aria-label="View mode"
      className="inline-flex h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-0.5"
    >
      {(['board', 'list'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={viewMode === mode}
          onClick={() => { setViewMode(mode); setActiveView('active-sprint'); }}
          className={`h-7 px-2.5 rounded text-label-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
            viewMode === mode
              ? 'bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          {mode === 'board' ? t.viewBoard : t.viewList}
        </button>
      ))}
    </div>
  );
}

function TestModePanel() {
  const { toggleSidebar, setBoardState } = useWorkspace();
  const { setMobileOpen } = useShell();
  const [open, setOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sb_test_panel') === '1';
  });
  const [dot, setDot] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('sb_test_notif') !== '0';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') localStorage.setItem('sb_test_panel', open ? '1' : '0');
  }, [open]);

  useEffect(() => {
    if (typeof window !== 'undefined') localStorage.setItem('sb_test_notif', dot ? '1' : '0');
    window.dispatchEvent(new CustomEvent('sb:notif-dot', { detail: dot }));
  }, [dot]);

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="fixed bottom-4 end-4 z-[70] w-56 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-lg dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface"
    >
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2 px-3 text-label-lg">
        <FlaskConical className="w-4 h-4" aria-hidden="true" />
        <span>Test mode</span>
        <ChevronDown className="ms-auto w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-light-outline-variant dark:border-dark-outline-variant p-1.5 text-label-lg">
        <button type="button" onClick={toggleSidebar} className="block w-full text-start px-2 py-2 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container">
          Toggle sidebar
        </button>
        <button type="button" onClick={() => setBoardState('loading')} className="block w-full text-start px-2 py-2 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container">
          Simulate loading
        </button>
        <button
          type="button"
          aria-pressed={dot}
          onClick={() => setDot((v) => !v)}
          className="flex w-full items-center justify-between px-2 py-2 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
        >
          <span>Show notif dot</span>
          <span className={`h-2 w-2 rounded-full ${dot ? 'bg-light-error dark:bg-dark-error' : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'}`} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setMobileOpen(true)} className="block w-full text-start px-2 py-2 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container">
          Open mobile sheet
        </button>
      </div>
    </details>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { lang, theme } = useWorkspace();
  const testMode = process.env.NEXT_PUBLIC_ONBOARDING_TEST_MODE === 'true';

  // Sync document language + direction from workspace state
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Sync dark class from workspace theme
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <ShellContext.Provider value={{ mobileOpen, setMobileOpen, triggerRef }}>
      <SkipToContent />
      <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
        <AppSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <AppHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col outline-none">
            {children}
          </main>
        </div>
        {testMode && <TestModePanel />}
      </div>
    </ShellContext.Provider>
  );
}