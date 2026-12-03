'use client';

import React, { useMemo } from 'react';
import { Check } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

export function SprintPlanningView() {
  const {
    tasks,
    members,
    settings,
    filters,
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

  const availableReadyPts = readyCandidates.reduce(
    (acc, item) => acc + (item.estimatePts ?? 0),
    0
  );

  const memberLoads = useMemo(() => {
    return members.map((member) => {
      const assignedPts = tasks
        .filter((item) => item.sprint === 'sprint-25' && item.assigneeId === member.id)
        .reduce((acc, item) => acc + (item.estimatePts ?? 0), 0);
      const capacity = member.capacityPts || 1;
      const pct = Math.min(100, Math.round((assignedPts / capacity) * 100));
      return { member, assignedPts, pct };
    });
  }, [members, tasks]);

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
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
      {/* Sprint Goal & Commitment Banner */}
      <section
        aria-label="Sprint 25 goal"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1 max-w-prose">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            {t.goalLabel}
          </span>
          <p className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface text-pretty">
            {settings.sprint25Goal}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.capacityLabel}
            </span>
            <span className="font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {totalCommittedPts} / {settings.defaultCapacityPts} pts
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleStartSprint}
            disabled={!canManage}
            title={canManage ? undefined : 'Only the project owner can change sprint status.'}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
              settings.sprint25Started
                ? 'bg-success text-on-success'
                : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container'
            }`}
          >
            {settings.sprint25Started && <Check className="w-4 h-4" aria-hidden="true" />}
            <span>{settings.sprint25Started ? t.sprintStarted : t.startSprint}</span>
          </button>
        </div>
      </section>

      {/* Two-Column Planning Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 flex flex-col gap-6">
          {/* Committed to Sprint 25 */}
          <section
            aria-labelledby="committed-heading"
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2
                  id="committed-heading"
                  className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  {t.committedTitle}
                </h2>
                <span
                  role="status"
                  className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
                >
                  {committedTasks.length}
                </span>
              </div>
              <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {totalCommittedPts} pts total
              </span>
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
                  {committedTasks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      >
                        No tasks committed to Sprint 25 yet.
                      </td>
                    </tr>
                  ) : (
                    committedTasks.map((task) => (
                      <tr
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                          {task.key}
                        </td>
                        <td className="py-3 px-3 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {task.title}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums text-end whitespace-nowrap">
                          {task.estimatePts ? `${task.estimatePts} pts` : '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Avatar memberId={task.assigneeId} />
                        </td>
                        <td
                          className="py-3 px-4 text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => {
                                assignTaskSprint(task.id, 'unscheduled');
                                showToast(`${task.key} removed from Sprint 25`);
                              }}
                              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline rounded px-1.5 py-1 cursor-pointer"
                            >
                              {t.removeAction}
                            </button>
                          ) : (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              View only
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Ready Candidates */}
          <section
            aria-labelledby="candidates-heading"
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2
                  id="candidates-heading"
                  className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  {t.candidatesTitle}
                </h2>
                <span
                  role="status"
                  className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
                >
                  {readyCandidates.length}
                </span>
              </div>
              <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {availableReadyPts} pts available
              </span>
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
                  {readyCandidates.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                      >
                        No estimated backlog candidates remaining.
                      </td>
                    </tr>
                  ) : (
                    readyCandidates.map((task) => (
                      <tr
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                          {task.key}
                        </td>
                        <td className="py-3 px-3 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {task.title}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <SignalBadge signal={task.signal} />
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums text-end whitespace-nowrap">
                          {task.estimatePts} pts
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Avatar memberId={task.assigneeId} />
                        </td>
                        <td
                          className="py-3 px-4 text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => {
                                assignTaskSprint(task.id, 'sprint-25');
                                showToast(`${task.key} committed to Sprint 25`);
                              }}
                              className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline rounded px-1.5 py-1 cursor-pointer"
                            >
                              {t.commitAction}
                            </button>
                          ) : (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              View only
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column: Team Capacity Breakdown */}
        <section
          aria-labelledby="capacity-heading"
          className="bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg p-3 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between px-1">
            <h2
              id="capacity-heading"
              className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
            >
              {t.teamCapTitle}
            </h2>
            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {settings.defaultCapacityPts} pts max
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {memberLoads.map(({ member, assignedPts, pct }) => (
              <div
                key={member.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar memberId={member.id} />
                    <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {member.name}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                    {assignedPts} / {member.capacityPts} pts
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      assignedPts > member.capacityPts
                        ? 'bg-light-error dark:bg-dark-error'
                        : 'bg-light-primary dark:bg-dark-primary'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
