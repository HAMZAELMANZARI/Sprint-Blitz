'use client';

import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

export function SprintPlanningView() {
  const {
    tasks,
    filters,
    settings,
    t,
    setSelectedTaskId,
    assignTaskSprint,
    updateSettings,
    showToast,
    canManage,
  } = useWorkspace();

  const committedTasks = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return tasks.filter((item) => {
      if (item.sprint !== 'sprint-25') return false;
      if (filters.signal !== 'all' && item.signal !== filters.signal) return false;
      if (filters.assigneeId !== 'all' && item.assigneeId !== filters.assigneeId) return false;
      if (
        query &&
        !item.key.toLowerCase().includes(query) &&
        !item.title.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, filters]);

  const readyCandidates = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return tasks.filter((item) => {
      if (item.sprint !== 'unscheduled' || item.estimatePts === null) return false;
      if (filters.signal !== 'all' && item.signal !== filters.signal) return false;
      if (filters.assigneeId !== 'all' && item.assigneeId !== filters.assigneeId) return false;
      if (
        query &&
        !item.key.toLowerCase().includes(query) &&
        !item.title.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, filters]);

  const totalCommittedPts = tasks
    .filter((item) => item.sprint === 'sprint-25')
    .reduce((acc, item) => acc + (item.estimatePts ?? 0), 0);

  const committedPct = Math.min(
    100,
    Math.round((totalCommittedPts / (settings.defaultCapacityPts || 1)) * 100)
  );

  const handleToggleStartSprint = () => {
    const next = !settings.sprint25Started;
    updateSettings({ sprint25Started: next });
    showToast(
      next
        ? `Sprint 25 started with ${totalCommittedPts} committed points`
        : 'Sprint 25 returned to planning draft'
    );
  };

  return (
    <main className="flex-1 p-4 lg:p-6 pb-24 space-y-6">
      {/* Goal & Capacity Strip - Stacked on mobile, row on desktop */}
      <section
        aria-label="Sprint 25 goal"
        className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 lg:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6"
      >
        <div className="space-y-1 max-w-2xl flex-1">
          <span className="block text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.goalLabel}
          </span>
          <p className="text-title-md text-light-on-surface dark:text-dark-on-surface text-pretty">
            {settings.sprint25Goal}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0 w-full lg:w-auto">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="text-start sm:text-end shrink-0">
              <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.capacityLabel}
              </span>
              <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {totalCommittedPts} / {settings.defaultCapacityPts} pts
              </span>
            </div>
            <div className="flex-1 sm:flex-none sm:w-32 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-150"
                style={{ width: `${committedPct}%` }}
              />
            </div>
          </div>
          
          <button
            type="button"
            onClick={handleToggleStartSprint}
            disabled={!canManage}
            title={canManage ? undefined : 'Only the project owner can change sprint status.'}
            className={`inline-flex items-center justify-center gap-1.5 h-10 lg:h-9 px-4 w-full sm:w-auto rounded-lg text-label-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
              settings.sprint25Started
                ? 'bg-success text-on-success'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container'
            }`}
          >
            {settings.sprint25Started && <Check className="w-4 h-4" aria-hidden="true" />}
            <span>{settings.sprint25Started ? t.sprintStarted : t.startSprint}</span>
          </button>
        </div>
      </section>

      {/* Two-Column Planning Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        
        {/* Sprint 25 Scope */}
        <section
          aria-label="Sprint 25 scope"
          className="xl:col-span-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.scopeTitle}
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {committedTasks.length}
              </span>
            </div>
            <span className="hidden sm:inline text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.scopeHint}
            </span>
          </div>

          <div className="space-y-2">
            {committedTasks.length === 0 ? (
              <p className="py-8 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.committedTitle} — {t.filterAll.toLowerCase()}
              </p>
            ) : (
              committedTasks.map((task) => (
                <article
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex items-start sm:items-center gap-2 sm:gap-3 flex-1">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 pt-0.5 sm:pt-0">
                      {task.key}
                    </span>
                    <h3 className="text-title-sm text-light-on-surface dark:text-dark-on-surface line-clamp-2 sm:line-clamp-1 sm:truncate leading-tight">
                      {task.title}
                    </h3>
                    <span className="hidden sm:inline-flex shrink-0">
                      <SignalBadge signal={task.signal} />
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between sm:justify-end gap-3 shrink-0 w-full sm:w-auto mt-1 sm:mt-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {task.estimatePts ?? '—'} pts
                      </span>
                      <Avatar memberId={task.assigneeId} />
                    </div>

                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => {
                          assignTaskSprint(task.id, 'unscheduled');
                          showToast(`${task.key} removed from Sprint 25`);
                        }}
                        className="h-8 sm:h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                      >
                        {t.removeAction}
                      </button>
                    ) : (
                      <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        View only
                      </span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Ready Backlog */}
        <section
          aria-label="Ready backlog"
          className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.planningBacklogTitle}
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {readyCandidates.length}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {readyCandidates.length === 0 ? (
              <p className="py-8 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.candidatesTitle}
              </p>
            ) : (
              readyCandidates.map((task) => (
                <article
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {task.key}
                    </span>
                    <SignalBadge signal={task.signal} />
                  </div>
                  <h3 className="text-title-sm text-light-on-surface dark:text-dark-on-surface text-pretty line-clamp-2 sm:line-clamp-none">
                    {task.title}
                  </h3>
                  <div
                    className="flex items-center justify-between gap-3 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {task.estimatePts} pts
                    </span>
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => {
                          assignTaskSprint(task.id, 'sprint-25');
                          showToast(`${task.key} committed to Sprint 25`);
                        }}
                        className="flex-1 sm:flex-none h-8 sm:h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                      >
                        {t.addAction}
                      </button>
                    ) : (
                      <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        View only
                      </span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}