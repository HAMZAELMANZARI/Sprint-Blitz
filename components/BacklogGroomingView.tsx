'use client';

import React, { useMemo, useState } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

type BacklogFilterTab = 'all' | 'unestimated' | 'ready';

export function BacklogGroomingView() {
  const {
    tasks,
    members,
    settings,
    filters,
    t,
    setSelectedTaskId,
    assignTaskSprint,
    updateTask,
    showToast,
    canManage,
  } = useWorkspace();

  const [tab, setTab] = useState<BacklogFilterTab>('all');
  const [estimatingId, setEstimatingId] = useState<string | null>(null);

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
    if (tab === 'unestimated') return unscheduledAll.filter((i) => i.estimatePts === null);
    if (tab === 'ready') return unscheduledAll.filter((i) => i.estimatePts !== null);
    return unscheduledAll;
  }, [unscheduledAll, tab]);

  const sprint25Items = useMemo(
    () => tasks.filter((item) => item.sprint === 'sprint-25'),
    [tasks]
  );

  const readyTasks = unscheduledAll.filter((i) => i.estimatePts !== null);
  const readyPts = readyTasks.reduce((acc, i) => acc + (i.estimatePts ?? 0), 0);
  const unestimatedCount = unscheduledAll.filter((i) => i.estimatePts === null).length;
  const unassignedCount = unscheduledAll.filter((i) => i.assigneeId === 'unassigned').length;
  const committedPts = sprint25Items.reduce((acc, i) => acc + (i.estimatePts ?? 0), 0);
  const capacityPct = Math.min(
    100,
    Math.round((committedPts / Math.max(1, settings.defaultCapacityPts)) * 100)
  );

  const handleAddToSprint25 = (taskId: string, key: string, pts: number | null) => {
    if (settings.requireEstimateBeforeCommit && pts === null) {
      setEstimatingId(taskId);
      showToast(`Estimate ${key} before committing to Sprint 25`);
      return;
    }
    assignTaskSprint(taskId, 'sprint-25');
    showToast(`${key} added to Sprint 25`);
  };

  const handleSetEstimate = (taskId: string, key: string, pts: number) => {
    updateTask(taskId, {
      estimatePts: pts,
      signal: 'ready',
    });
    setEstimatingId(null);
    showToast(`${key} estimated at ${pts} pts`);
  };

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      {/* 4-Card Readiness Summary Strip */}
      <section
        aria-label="Backlog readiness metrics"
        className="grid grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
      >
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mReady}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {readyTasks.length} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {readyPts} pts
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mEstimate}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {unestimatedCount} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {t.unscoped.toLowerCase()}
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mCapacity}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {capacityPct}%
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {committedPts} / {settings.defaultCapacityPts} pts
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mUnassigned}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {unassignedCount} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              of {unscheduledAll.length}
            </span>
          </div>
        </article>
      </section>

      {/* Split Grooming Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Prioritized Backlog Queue */}
        <section
          aria-labelledby="queue-heading"
          className="xl:col-span-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2
                id="queue-heading"
                className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                {t.queueTitle}
              </h2>
              <span
                role="status"
                className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
              >
                {queueItems.length}
              </span>
            </div>

            <div className="flex items-center gap-1" role="tablist" aria-label="Backlog filter">
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'all'}
                onClick={() => setTab('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'all'
                    ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                }`}
              >
                {t.tabAll} ({unscheduledAll.length})
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'unestimated'}
                onClick={() => setTab('unestimated')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'unestimated'
                    ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                }`}
              >
                {t.tabUnestimated}
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={tab === 'ready'}
                onClick={() => setTab('ready')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'ready'
                    ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                }`}
              >
                {t.tabReady}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <th scope="col" className="py-2 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Key
                  </th>
                  <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Task
                  </th>
                  <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Signal
                  </th>
                  <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                    Estimate
                  </th>
                  <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Owner
                  </th>
                  <th scope="col" className="py-2 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {queueItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      No backlog items in this view.
                    </td>
                  </tr>
                ) : (
                  queueItems.map((task) => {
                    const owner = members.find((m) => m.id === task.assigneeId);
                    const isEstimating = estimatingId === task.id;
                    return (
                      <tr
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                          {task.key}
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {task.title}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {task.signal !== 'none' ? (
                            <SignalBadge signal={task.signal} />
                          ) : (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {t.tagNeedsTriage}
                            </span>
                          )}
                        </td>
                        <td
                          className="py-3 px-3 font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isEstimating && canManage ? (
                            <div className="inline-flex items-center gap-1">
                              {[2, 3, 5, 8, 12].map((pts) => (
                                <button
                                  key={pts}
                                  type="button"
                                  onClick={() => handleSetEstimate(task.id, task.key, pts)}
                                  className="px-1.5 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary text-xs font-mono cursor-pointer"
                                >
                                  {pts}
                                </button>
                              ))}
                            </div>
                          ) : task.estimatePts !== null ? (
                            `${task.estimatePts} pts`
                          ) : (
                            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              —
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {owner ? (
                            <Avatar memberId={owner.id} />
                          ) : (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {t.unassigned}
                            </span>
                          )}
                        </td>
                        <td
                          className="py-3 px-4 text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!canManage ? (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              View only
                            </span>
                          ) : task.estimatePts === null ? (
                            <button
                              type="button"
                              onClick={() =>
                                setEstimatingId(isEstimating ? null : task.id)
                              }
                              className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline rounded px-1.5 py-1 cursor-pointer"
                            >
                              {isEstimating ? t.btnCancel : t.estimateAction}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleAddToSprint25(task.id, task.key, task.estimatePts)
                              }
                              className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline rounded px-1.5 py-1 cursor-pointer"
                            >
                              {t.addToSprint25}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Upcoming Sprint Bucket */}
        <section
          aria-labelledby="next-sprint-heading"
          className="bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg p-3 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between px-1">
            <h2
              id="next-sprint-heading"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
            >
              {t.upcomingTitle}
            </h2>
            <span
              role="status"
              className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
            >
              {sprint25Items.length}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.committedLoad}
              </span>
              <span className="font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {committedPts} / {settings.defaultCapacityPts} pts
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
              role="progressbar"
              aria-valuenow={committedPts}
              aria-valuemin={0}
              aria-valuemax={settings.defaultCapacityPts}
              aria-label="Sprint 25 capacity"
            >
              <div
                className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-150"
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {sprint25Items.map((task) => (
              <article
                key={task.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedTaskId(task.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTaskId(task.id);
                  }
                }}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-3 flex flex-col gap-2 shadow-xs hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {task.key}
                  </span>
                  <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {task.estimatePts ? `${task.estimatePts} pts` : '—'}
                  </span>
                </div>
                <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface text-balance">
                  {task.title}
                </p>
                <div className="flex items-center justify-between pt-1">
                  {canManage ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        assignTaskSprint(task.id, 'unscheduled');
                        showToast(`${task.key} returned to backlog`);
                      }}
                      className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:underline cursor-pointer"
                    >
                      {t.removeAction}
                    </button>
                  ) : (
                    <span />
                  )}
                  <Avatar memberId={task.assigneeId} />
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
