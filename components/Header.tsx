'use client';

import React, { useState } from 'react';
import {
  Zap,
  Moon,
  Sun,
  SlidersHorizontal,
  Kanban,
  List,
  Plus,
  Search,
  X,
  Settings,
  LogOut,
  Cloud,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { computeSprintProgress, type ProgressBasis } from '@/lib/sprint-progress';
import type { Language, MemberId, TaskSignal } from '@/lib/types';

export function Header() {
  const {
    activeView,
    setActiveView,
    tasks,
    members,
    settings,
    backend,
    authStatus,
    authEmail,
    isSyncing,
    signOut,
    viewMode,
    setViewMode,
    theme,
    toggleTheme,
    lang,
    setLang,
    t,
    filters,
    setFilters,
    filterOpen,
    setFilterOpen,
    setIsNewTaskOpen,
    canManage,
  } = useWorkspace();

  const [progressBasis, setProgressBasis] = useState<ProgressBasis>('points');

  const sprint24Tasks = tasks.filter((item) => item.sprint === 'sprint-24');
  const sprintProgress = computeSprintProgress(tasks, 'sprint-24', progressBasis);
  const unscheduledTasks = tasks.filter((item) => item.sprint === 'unscheduled');
  const sprint25Tasks = tasks.filter((item) => item.sprint === 'sprint-25');

  const readyPoints = unscheduledTasks
    .filter((item) => item.estimatePts !== null)
    .reduce((acc, item) => acc + (item.estimatePts ?? 0), 0);

  const committed25Points = sprint25Tasks.reduce(
    (acc, item) => acc + (item.estimatePts ?? 0),
    0
  );

  const getHeaderCopy = () => {
    switch (activeView) {
      case 'active-sprint':
        return {
          title: t.sprintTitle,
          mobileTitle: 'Sprint 24',
          subtitle: `${sprint24Tasks.length} ${t.sprintSubtitlePrefix} · ${t.sprintSubtitleSuffix}`,
        };
      case 'backlog':
        return {
          title: t.backlogTitle,
          mobileTitle: t.navBacklog,
          subtitle: `${unscheduledTasks.length} unscheduled tasks · ${readyPoints} pts ready for Sprint 25`,
        };
      case 'roadmap':
        return {
          title: t.planningTitle,
          mobileTitle: 'Sprint 25',
          subtitle: `Dec 15 – Dec 26 · ${committed25Points} of ${settings.defaultCapacityPts} pts committed`,
        };
      case 'team':
        return {
          title: t.teamTitle,
          mobileTitle: t.navTeam,
          subtitle: `${members.length} contributors · ${sprint24Tasks.length} tasks in Sprint 24`,
        };
      case 'settings':
        return {
          title: t.settingsTitle,
          mobileTitle: t.navSettings,
          subtitle: t.settingsSubtitle,
        };
    }
  };

  const copy = getHeaderCopy();
  const hasActiveFilters =
    filters.search.trim() !== '' || filters.signal !== 'all' || filters.assigneeId !== 'all';

  return (
    <header className="sticky top-0 z-20 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
      {/* Desktop & Mobile Top Row */}
      <div className="px-4 lg:px-6 py-3 lg:py-4 flex flex-wrap items-center justify-between gap-3 lg:gap-4">
        {/* Left Title Block */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden w-8 h-8 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <h1 className="font-headline text-base lg:text-[28px] lg:leading-[34px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface truncate">
              <span className="hidden lg:inline">{copy.title}</span>
              <span className="lg:hidden">{copy.mobileTitle}</span>
            </h1>
            <p className="text-xs lg:text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
              {settings.workspaceArchived ? `Archived · ${copy.subtitle}` : copy.subtitle}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop Language Switcher */}
          <div
            className="hidden sm:flex items-center border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container-low h-9"
            role="group"
            aria-label="Language"
          >
            {(['en', 'fr', 'ar'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 h-7 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  lang === code
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          {backend === 'supabase' && authStatus === 'signed-in' && (
            <div className="hidden sm:flex items-center gap-1.5">
              <span
                title={authEmail ?? 'Signed in'}
                className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <Cloud
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                <span className="max-w-24 truncate">{authEmail ?? 'Cloud'}</span>
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-150 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Desktop Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            aria-pressed={theme === 'dark'}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant transition-colors duration-150 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Filter Button */}
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            aria-expanded={filterOpen}
            aria-label={t.btnFilter}
            className={`inline-flex items-center justify-center gap-2 h-9 px-2.5 sm:px-3 rounded-lg border text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer whitespace-nowrap ${
              filterOpen || hasActiveFilters
                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary dark:border-dark-primary'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.btnFilter}</span>
          </button>

          {/* Board / List View Switcher */}
          <div className="hidden sm:flex items-center gap-1" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => {
                setViewMode('board');
                if (activeView !== 'active-sprint') setActiveView('active-sprint');
              }}
              aria-label="Board view"
              aria-pressed={viewMode === 'board' && activeView === 'active-sprint'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
                viewMode === 'board' && activeView === 'active-sprint'
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary border-light-outline-variant dark:border-dark-outline-variant'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
              }`}
            >
              <Kanban className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                if (activeView !== 'active-sprint') setActiveView('active-sprint');
              }}
              aria-label="List view"
              aria-pressed={viewMode === 'list' || activeView !== 'active-sprint'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
                viewMode === 'list' || activeView !== 'active-sprint'
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary border-light-outline-variant dark:border-dark-outline-variant'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Action: New Task */}
          {canManage && (
            <button
              type="button"
              onClick={() => setIsNewTaskOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 h-9 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-3 sm:px-4 rounded-lg text-sm font-medium transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.btnNewTask}</span>
              <span className="sm:hidden">{t.btnNewShort}</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Sprint Visual Progress Bar */}
      <div className="px-4 lg:px-6 py-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/50 flex items-center gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
            <span className="hidden sm:inline">{t.sprintProgressLabel}</span>
            <span className="sm:hidden">{t.navSprintShort} 24</span>
          </span>
          <span
            data-testid="sprint-progress-percent"
            className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
              sprintProgress.percent === 100
                ? 'text-success'
                : 'text-light-primary dark:text-dark-primary'
            }`}
          >
            {sprintProgress.percent}%
          </span>
        </div>

        <div
          role="progressbar"
          data-testid="sprint-progress-bar"
          aria-label={t.sprintProgressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={sprintProgress.percent}
          aria-valuetext={`${sprintProgress.percent}% (${
            sprintProgress.effectiveBasis === 'points'
              ? `${sprintProgress.completedPoints}/${sprintProgress.totalPoints} ${t.progressPtsUnit}`
              : `${sprintProgress.completedTasks}/${sprintProgress.totalTasks} ${t.progressTasksUnit}`
          })`}
          className="flex-1 h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
              sprintProgress.percent === 100
                ? 'bg-success'
                : 'bg-light-primary dark:bg-dark-primary'
            }`}
            style={{ width: `${sprintProgress.percent}%` }}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            data-testid="sprint-progress-ratio"
            className="hidden md:inline font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap"
          >
            {sprintProgress.effectiveBasis === 'points'
              ? `${sprintProgress.completedPoints}/${sprintProgress.totalPoints} ${t.progressPtsUnit}`
              : `${sprintProgress.completedTasks}/${sprintProgress.totalTasks} ${t.progressTasksUnit}`}
          </span>

          <div
            className="flex items-center border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-0.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest h-6"
            role="group"
            aria-label={t.sprintProgressBasisLabel}
          >
            <button
              type="button"
              onClick={() => setProgressBasis('points')}
              aria-pressed={sprintProgress.effectiveBasis === 'points'}
              disabled={sprintProgress.totalPoints === 0 && sprintProgress.totalTasks > 0}
              className={`px-1.5 h-4.5 rounded-sm text-[11px] font-medium leading-none transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                sprintProgress.effectiveBasis === 'points'
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {t.progressPtsShort}
            </button>
            <button
              type="button"
              onClick={() => setProgressBasis('tasks')}
              aria-pressed={sprintProgress.effectiveBasis === 'tasks'}
              className={`px-1.5 h-4.5 rounded-sm text-[11px] font-medium leading-none transition-colors cursor-pointer whitespace-nowrap ${
                sprintProgress.effectiveBasis === 'tasks'
                  ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {t.progressTasksShort}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Compact Utility Bar (Matches Stitch Mobile Design) */}
      <div className="sm:hidden flex items-center justify-between gap-2 px-4 py-1.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
        <div
          className="flex items-center border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container-low h-7"
          role="group"
          aria-label="Language"
        >
          {(['en', 'fr', 'ar'] as Language[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`px-2 h-5 rounded-sm text-xs font-medium transition-colors ${
                lang === code
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveView('settings')}
            aria-label={t.navSettings}
            className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors ${
              activeView === 'settings'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            aria-pressed={theme === 'dark'}
            className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Inline Filter Toolbar */}
      {filterOpen && (
        <div className="px-4 lg:px-6 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search key or title..."
              aria-label="Search tasks"
              className="w-full h-9 ps-9 pe-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </div>

          <select
            aria-label="Filter by signal"
            value={filters.signal}
            onChange={(e) =>
              setFilters((f) => ({ ...f, signal: e.target.value as TaskSignal | 'all' }))
            }
            className="h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          >
            <option value="all">All signals</option>
            <option value="urgent">{t.tagUrgent}</option>
            <option value="bug">{t.tagBug}</option>
            <option value="verified">{t.tagVerified}</option>
            <option value="ready">{t.tagReady}</option>
            <option value="none">{t.tagStandard}</option>
          </select>

          <select
            aria-label="Filter by assignee"
            value={filters.assigneeId}
            onChange={(e) =>
              setFilters((f) => ({ ...f, assigneeId: e.target.value as MemberId | 'all' }))
            }
            className="h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          >
            <option value="all">All owners</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
            <option value="unassigned">{t.unassigned}</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters({ search: '', signal: 'all', assigneeId: 'all' })}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
