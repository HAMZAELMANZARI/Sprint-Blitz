'use client';

import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

const ESTIMATE_CYCLE = [1, 2, 3, 5, 8];

export function BacklogGroomingView() {
  const {
    tasks,
    settings,
    filters,
    t,
    setSelectedTaskId,
    assignTaskSprint,
    updateTask,
    showToast,
    canManage,
    backlogTab,
  } = useWorkspace();

  const unscheduledAll = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return tasks.filter((item) => {
      if (item.sprint !== 'unscheduled') return false;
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

  const queueItems = useMemo(() => {
    if (backlogTab === 'unestimated') return unscheduledAll.filter((i) => i.estimatePts === null);
    if (backlogTab === 'ready') return unscheduledAll.filter((i) => i.estimatePts !== null);
    return unscheduledAll;
  }, [unscheduledAll, backlogTab]);

  const readyTasks = unscheduledAll.filter((i) => i.estimatePts !== null);
  const readyPts = readyTasks.reduce((acc, i) => acc + (i.estimatePts ?? 0), 0);
  const unestimatedCount = unscheduledAll.filter((i) => i.estimatePts === null).length;
  const urgentCount = unscheduledAll.filter(
    (i) => i.signal === 'urgent' || i.signal === 'bug'
  ).length;

  const handleAddToSprint25 = (taskId: string, key: string, pts: number | null) => {
    if (settings.requireEstimateBeforeCommit && pts === null) {
      showToast(`Estimate ${key} before committing to Sprint 25`);
      return;
    }
    assignTaskSprint(taskId, 'sprint-25');
    showToast(`${key} added to Sprint 25`);
  };

  const handleCycleEstimate = (taskId: string, key: string, current: number | null) => {
    const index = current === null ? -1 : ESTIMATE_CYCLE.indexOf(current);
    const next = ESTIMATE_CYCLE[(index + 1) % ESTIMATE_CYCLE.length];
    updateTask(taskId, { estimatePts: next, signal: 'ready' });
    showToast(`${key} estimated at ${next} pts`);
  };

  const renderRow = (task: (typeof queueItems)[number]) => (
    <div
      key={task.id}
      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-light-surface-container/50 dark:hover:bg-dark-surface-container/50 transition-colors"
    >
      {/* Top / Left: Task Key & Title */}
      <div className="min-w-0 flex items-start sm:items-center gap-2 sm:gap-3 flex-1">
        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 pt-0.5 sm:pt-0">
          {task.key}
        </span>
        <button
          type="button"
          onClick={() => setSelectedTaskId(task.id)}
          className="text-title-sm text-light-on-surface dark:text-dark-on-surface text-start hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded leading-tight line-clamp-2 sm:line-clamp-1 sm:truncate"
        >
          {task.title}
        </button>
      </div>

      {/* Bottom / Right: Badges, Actions, Avatar */}
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        <div className="flex items-center gap-2">
          {task.signal !== 'none' ? (
            <SignalBadge signal={task.signal} />
          ) : (
            <span className="hidden sm:inline text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
              {t.tagNeedsTriage}
            </span>
          )}

          <button
            type="button"
            disabled={!canManage}
            onClick={() => handleCycleEstimate(task.id, task.key, task.estimatePts)}
            className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {task.estimatePts !== null ? `${task.estimatePts} pts` : t.unscoped}
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => handleAddToSprint25(task.id, task.key, task.estimatePts)}
              className="inline-flex h-8 sm:h-9 px-2 sm:px-3 items-center justify-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
              title={t.addToSprint25}
            >
              <span className="hidden sm:inline">{t.addToSprint25}</span>
              <ArrowRight className="h-4 w-4 sm:hidden" aria-hidden="true" />
            </button>
          )}
        </div>
        <Avatar memberId={task.assigneeId} />
      </div>
    </div>
  );

  return (
    <main className="flex-1 p-4 lg:p-6 pb-24 space-y-6">
      
      {/* Responsive Readiness Summary Grid (2 columns on mobile, 4 on desktop) */}
      <section
        aria-label="Readiness summary"
        className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
      >
        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 flex flex-col justify-between gap-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mReady}
          </span>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
            <p className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {readyTasks.length} tasks
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {readyPts} pts
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 flex flex-col justify-between gap-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mEstimate}
          </span>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
            <p className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {unestimatedCount} tasks
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.unscoped.toLowerCase()}
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 flex flex-col justify-between gap-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mUrgent}
          </span>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
            <p className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {urgentCount} tasks
            </p>
            <span className="inline-flex items-center gap-1.5 text-label-md text-light-error dark:text-dark-error shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-light-error dark:bg-dark-error" />
              <span>{t.tagNeedsTriage}</span>
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 flex flex-col justify-between gap-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mTarget}
          </span>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
            <p className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Sprint 25
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {settings.defaultCapacityPts} pts cap
            </span>
          </div>
        </article>
      </section>

      {/* Grooming List */}
      <section
        aria-label="Backlog items"
        className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant/70 overflow-hidden"
      >
        <div className="px-4 py-3 sm:h-11 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <span className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.queueTitle}
          </span>
          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Set points or promote items to Sprint 25
          </span>
        </div>
        
        <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50 bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          {queueItems.length === 0 ? (
            <div className="py-10 text-center text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No backlog items in this view.
            </div>
          ) : (
            queueItems.map(renderRow)
          )}
        </div>
      </section>
    </main>
  );
}