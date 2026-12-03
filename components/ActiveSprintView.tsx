'use client';

import React, { useMemo, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import type { TaskItem, TaskStatus } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

const COLUMNS: { id: TaskStatus; labelKey: 'colBacklog' | 'colTodo' | 'colProgress' | 'colReview' | 'colDone' }[] = [
  { id: 'backlog', labelKey: 'colBacklog' },
  { id: 'todo', labelKey: 'colTodo' },
  { id: 'in-progress', labelKey: 'colProgress' },
  { id: 'review', labelKey: 'colReview' },
  { id: 'done', labelKey: 'colDone' },
];

export function ActiveSprintView() {
  const {
    tasks,
    members,
    viewMode,
    filters,
    t,
    setSelectedTaskId,
    moveTaskStatus,
    setIsNewTaskOpen,
    showToast,
    canManage,
    canCompleteTask,
  } = useWorkspace();

  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('in-progress');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const sprintTasks = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return tasks.filter((item) => {
      if (item.sprint !== 'sprint-24') return false;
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

  const tasksByCol = useMemo(() => {
    const map: Record<TaskStatus, TaskItem[]> = {
      backlog: [],
      todo: [],
      'in-progress': [],
      review: [],
      done: [],
    };
    for (const item of sprintTasks) {
      map[item.status].push(item);
    }
    return map;
  }, [sprintTasks]);

  const handleDrop = (targetStatus: TaskStatus) => {
    if (!draggedTaskId) return;
    const dragged = tasks.find((item) => item.id === draggedTaskId);
    if (dragged && dragged.status !== targetStatus) {
      moveTaskStatus(draggedTaskId, targetStatus);
      const colLabel = t[COLUMNS.find((c) => c.id === targetStatus)!.labelKey];
      showToast(`${dragged.key} moved to ${colLabel}`);
    }
    setDraggedTaskId(null);
    setDragOverCol(null);
  };

  if (viewMode === 'list') {
    return (
      <main className="flex-1 p-4 lg:p-6">
        <section
          aria-label="Sprint 24 task list"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                Sprint 24 tasks
              </h2>
              <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums">
                {sprintTasks.length}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <th scope="col" className="py-2.5 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Key
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Task
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Status
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Signal
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-end">
                    Estimate
                  </th>
                  <th scope="col" className="py-2.5 px-4 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant text-start">
                    Owner
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {sprintTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      No tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  sprintTasks.map((task) => {
                    const owner = members.find((m) => m.id === task.assigneeId);
                    const canChangeStatus = canCompleteTask(task.id);
                    const statusOptions = COLUMNS.filter(
                      (col) => canManage || col.id === task.status || col.id === 'done'
                    );
                    return (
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
                        <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Status for ${task.key}`}
                            value={task.status}
                            disabled={!canChangeStatus}
                            onChange={(e) => moveTaskStatus(task.id, e.target.value as TaskStatus)}
                            className="h-7 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {statusOptions.map((col) => (
                              <option key={col.id} value={col.id}>
                                {t[col.labelKey]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <SignalBadge signal={task.signal} />
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums text-end whitespace-nowrap">
                          {task.estimatePts ? `${task.estimatePts} pts` : '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {owner ? (
                            <div className="flex items-center gap-2">
                              <Avatar memberId={owner.id} />
                              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {owner.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {t.unassigned}
                            </span>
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
      </main>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Mobile Status Column Tabs (< md) */}
      <div className="md:hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 overflow-x-auto">
        <div className="flex items-center gap-1" role="tablist" aria-label="Sprint status columns">
          {COLUMNS.map((col) => {
            const count = tasksByCol[col.id].length;
            const selected = mobileColumn === col.id;
            return (
              <button
                key={col.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setMobileColumn(col.id)}
                className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selected
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                {t[col.labelKey]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Single Active Column */}
      <main className="md:hidden flex-1 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            {t[COLUMNS.find((c) => c.id === mobileColumn)!.labelKey]}
          </h2>
          <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums">
            {tasksByCol[mobileColumn].length}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {tasksByCol[mobileColumn].length === 0 ? (
            <div className="border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 text-center flex flex-col items-center gap-2">
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No tasks in this column.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setIsNewTaskOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.btnNewTask}</span>
                </button>
              )}
            </div>
          ) : (
            tasksByCol[mobileColumn].map((task) => {
              const owner = members.find((m) => m.id === task.assigneeId);
              return (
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
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-4 flex flex-col gap-2 shadow-xs transition-colors hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {task.key}
                    </span>
                    <SignalBadge signal={task.signal} />
                  </div>
                  <p className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface text-balance">
                    {task.title}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    {task.commentCount > 0 ? (
                      <div className="flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <MessageSquare className="w-4 h-4" aria-hidden="true" />
                        <span className="font-mono text-xs tabular-nums">{task.commentCount}</span>
                      </div>
                    ) : (
                      <span />
                    )}
                    {owner && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {owner.name}
                        </span>
                        <Avatar memberId={owner.id} />
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* Desktop 5-Column Kanban Board (md+) */}
      <main className="hidden md:block flex-1 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colTasks = tasksByCol[col.id];
            const isOver = dragOverCol === col.id;
            return (
              <section
                key={col.id}
                aria-labelledby={`col-${col.id}`}
                onDragOver={(e) => {
                  if (!canManage) return;
                  e.preventDefault();
                  if (dragOverCol !== col.id) setDragOverCol(col.id);
                }}
                onDragLeave={() => {
                  if (!canManage) return;
                  if (dragOverCol === col.id) setDragOverCol(null);
                }}
                onDrop={(e) => {
                  if (!canManage) return;
                  e.preventDefault();
                  handleDrop(col.id);
                }}
                className={`rounded-lg p-3 flex flex-col gap-3 transition-colors duration-150 ${
                  isOver
                    ? 'bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 ring-2 ring-light-primary dark:ring-dark-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <h2
                    id={`col-${col.id}`}
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
                  >
                    {t[col.labelKey]}
                  </h2>
                  <span
                    role="status"
                    className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-xs tabular-nums"
                  >
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2 min-h-[120px]">
                  {colTasks.length === 0 ? (
                    <div className="border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-4 text-center">
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {canManage ? 'Drop tasks here' : 'No tasks in this column'}
                      </p>
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <article
                        key={task.id}
                        role="button"
                        tabIndex={0}
                        draggable={canManage}
                        onDragStart={() => {
                          if (canManage) setDraggedTaskId(task.id);
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => setSelectedTaskId(task.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTaskId(task.id);
                          }
                        }}
                        className={`bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-3 flex flex-col gap-2 shadow-xs transition-colors duration-150 hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer ${
                          draggedTaskId === task.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {task.key}
                          </span>
                          <SignalBadge signal={task.signal} />
                        </div>

                        <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface text-balance leading-5">
                          {task.title}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          {task.commentCount > 0 ? (
                            <div className="flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <MessageSquare className="w-4 h-4" aria-hidden="true" />
                              <span className="font-mono text-xs tabular-nums">
                                {task.commentCount}
                              </span>
                            </div>
                          ) : (
                            <span />
                          )}
                          <Avatar memberId={task.assigneeId} />
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
