'use client';

import React, { useMemo } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';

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

  const memberRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return members.filter((member) => {
      if (filters.assigneeId !== 'all' && member.id !== filters.assigneeId) return false;
      if (query && !member.name.toLowerCase().includes(query) && !member.role.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    }).map((member) => {
      const assigned = sprint24Tasks.filter((item) => item.assigneeId === member.id);
      const activeCount = assigned.filter(
        (item) => item.status === 'backlog' || item.status === 'todo' || item.status === 'in-progress'
      ).length;
      const reviewCount = assigned.filter((item) => item.status === 'review').length;
      const doneCount = assigned.filter((item) => item.status === 'done').length;

      const totalPts = assigned.reduce((acc, item) => acc + (item.estimatePts ?? 3), 0);
      const capacityPct = Math.min(
        100,
        Math.round((totalPts / (member.capacityPts || 1)) * 100)
      );

      const focusTask =
        assigned.find((item) => item.status === 'in-progress') ??
        assigned.find((item) => item.status === 'review') ??
        assigned.find((item) => item.status === 'todo') ??
        assigned[0] ??
        null;

      return {
        member,
        activeCount,
        reviewCount,
        doneCount,
        capacityPct,
        focusTask,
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
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      {/* 4-Card Team Summary Strip */}
      <section
        aria-label="Team summary metrics"
        className="grid grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
      >
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mContrib}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {members.length}
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {avgLoad}% avg load
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mProgress}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {inProgressTasks.length} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {inProgressTasks[0]
                ? members.find((m) => m.id === inProgressTasks[0].assigneeId)?.name ?? '—'
                : '—'}
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mReview}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {reviewTasks.length} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {reviewTasks.length > 0
                ? Array.from(
                    new Set(
                      reviewTasks
                        .map((rt) =>
                          members.find((m) => m.id === rt.assigneeId)?.name.split(' ')[0]
                        )
                        .filter(Boolean)
                    )
                  ).join(', ')
                : 'None'}
            </span>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.mDone}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {doneTasks.length} tasks
            </p>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              verified
            </span>
          </div>
        </article>
      </section>

      {/* Team Workload & Delivery Output Table */}
      <section
        aria-labelledby="workload-heading"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2
              id="workload-heading"
              className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              {t.tableTitle}
            </h2>
            <span
              role="status"
              className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
            >
              {memberRows.length}
            </span>
          </div>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sprint 24 · Core Updates
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <th scope="col" className="py-2 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                  Member
                </th>
                <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                  Role
                </th>
                <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                  Active
                </th>
                <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                  In review
                </th>
                <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                  Done
                </th>
                <th scope="col" className="py-2 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                  Capacity
                </th>
                <th scope="col" className="py-2 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                  Current focus
                </th>
                {canManage && (
                  <th scope="col" className="py-2 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {memberRows.map(({ member, activeCount, reviewCount, doneCount, capacityPct, focusTask }) => (
                <tr
                  key={member.id}
                  onClick={() => focusTask && setSelectedTaskId(focusTask.id)}
                  className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <Avatar memberId={member.id} />
                      <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {member.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {member.role}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums text-end">
                    {activeCount}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums text-end">
                    {reviewCount}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-success tabular-nums text-end">
                    {doneCount}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-150"
                          style={{ width: `${capacityPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {capacityPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {focusTask ? (
                      <>
                        <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {focusTask.key}
                        </span>{' '}
                        · {focusTask.title}
                      </>
                    ) : (
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        No active task
                      </span>
                    )}
                  </td>
                  {canManage && (
                    <td
                      className="py-3 px-4 text-end whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {member.id === currentMemberId ? (
                        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          You
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void removeMember(member.id)}
                          className="text-xs font-medium text-light-error dark:text-dark-error hover:underline rounded px-1.5 py-1 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
