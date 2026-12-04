'use client';

import React, { useMemo } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import type { TaskStatus } from '@/lib/types';

export function TeamView() {
  const {
    tasks,
    members,
    filters,
    t,
    setSelectedTaskId,
    canManage,
    currentMemberId,
    removeMember,
  } = useWorkspace();

  const sprint24Tasks = useMemo(
    () => tasks.filter((item) => item.sprint === 'sprint-24'),
    [tasks]
  );

  const inProgressTasks = sprint24Tasks.filter((item) => item.status === 'in-progress');
  const reviewTasks = sprint24Tasks.filter((item) => item.status === 'review');
  const doneTasks = sprint24Tasks.filter((item) => item.status === 'done');

  const statusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'backlog':
        return t.colBacklog;
      case 'todo':
        return t.colTodo;
      case 'in-progress':
        return t.colProgress;
      case 'review':
        return t.colReview;
      case 'done':
        return t.colDone;
      default:
        return status;
    }
  };

  const memberRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return members
      .filter((member) => {
        if (filters.assigneeId !== 'all' && member.id !== filters.assigneeId) return false;
        if (
          query &&
          !member.name.toLowerCase().includes(query) &&
          !member.role.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .map((member) => {
        const assigned = sprint24Tasks.filter((item) => item.assigneeId === member.id);
        const totalPts = assigned.reduce((acc, item) => acc + (item.estimatePts ?? 3), 0);
        const capacityPct = Math.min(
          100,
          Math.round((totalPts / (member.capacityPts || 1)) * 100)
        );

        return {
          member,
          assigned,
          totalPts,
          capacityPct,
        };
      });
  }, [sprint24Tasks, members, filters]);

  const avgLoad = useMemo(() => {
    if (memberRows.length === 0) return 0;
    return Math.round(
      memberRows.reduce((acc, r) => acc + r.capacityPct, 0) / memberRows.length
    );
  }, [memberRows]);

  return (
    <main className="flex-1 p-4 lg:p-6 pb-24 space-y-6">
      {/* 4-Card Summary Strip */}
      <section aria-label="Team summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 space-y-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mContrib}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {members.length}
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {avgLoad}% avg
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 space-y-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mProgress}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {inProgressTasks.length} tasks
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {inProgressTasks.length > 0
                ? Array.from(
                    new Set(
                      inProgressTasks
                        .map(
                          (task) =>
                            members.find((m) => m.id === task.assigneeId)?.name.split(' ')[0]
                        )
                        .filter(Boolean)
                    )
                  ).join(', ')
                : 'None'}
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 space-y-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mReview}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {reviewTasks.length} tasks
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {reviewTasks.length > 0
                ? Array.from(
                    new Set(
                      reviewTasks
                        .map(
                          (task) =>
                            members.find((m) => m.id === task.assigneeId)?.name.split(' ')[0]
                        )
                        .filter(Boolean)
                    )
                  ).join(', ')
                : 'None'}
            </span>
          </div>
        </article>

        <article className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 sm:p-4 space-y-2">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mDone}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {doneTasks.length} tasks
            </p>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {doneTasks.reduce((acc, item) => acc + (item.estimatePts ?? 0), 0)} pts
            </span>
          </div>
        </article>
      </section>

      {/* Contributor Capacity Grid */}
      <section aria-label="Contributors" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {memberRows.length === 0 ? (
          <p className="col-span-full py-10 text-center text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.filterAll}
          </p>
        ) : (
          memberRows.map(({ member, assigned, totalPts, capacityPct }) => (
            <article
              key={member.id}
              className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:items-center">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar memberId={member.id} />
                  <div className="min-w-0">
                    <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {member.name}
                    </h2>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {member.role}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {totalPts} / {member.capacityPts} pts
                  </span>
                  {canManage && member.id !== currentMemberId && (
                    <button
                      type="button"
                      onClick={() => void removeMember(member.id)}
                      className="text-label-md text-light-error dark:text-dark-error hover:underline rounded px-1 py-0.5 cursor-pointer"
                    >
                      {t.removeAction}
                    </button>
                  )}
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    capacityPct >= 100
                      ? 'bg-light-error dark:bg-dark-error'
                      : 'bg-light-primary dark:bg-dark-primary'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>

              <div className="space-y-2">
                {assigned.length === 0 ? (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No active task
                  </p>
                ) : (
                  assigned.slice(0, 4).map((task) => {
                    const isAlert = task.signal === 'urgent' || task.signal === 'bug';
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 hover:border-light-outline dark:hover:border-dark-outline transition-colors text-start cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                            {task.key}
                          </span>
                          <span className="text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {task.title}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-label-md shrink-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isAlert ? 'bg-light-error dark:bg-dark-error' : 'bg-success'
                            }`}
                          />
                          <span>{statusLabel(task.status)}</span>
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
