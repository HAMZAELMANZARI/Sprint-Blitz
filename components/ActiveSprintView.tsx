'use client';

import React, { useMemo, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import type { TaskItem, TaskStatus } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

const COLUMNS: {
  id: TaskStatus;
  labelKey: 'colBacklog' | 'colTodo' | 'colProgress' | 'colReview' | 'colDone';
}[] = [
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
    focusMode,
    boardState,
    setBoardState,
    setFilters,
  } = useWorkspace();

  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('in-progress');
  const [focusedColumn, setFocusedColumn] = useState<TaskStatus>('in-progress');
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

  const handleEmptyCreate = () => {
    setBoardState('normal');
    setFilters({ search: '', signal: 'all', assigneeId: 'all' });
    if (canManage) setIsNewTaskOpen(true);
  };

  const renderCard = (task: TaskItem, focused: boolean) => (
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
      aria-label={`${task.key}: ${task.title}`}
      className={`sb-card group rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 cursor-pointer transition-all duration-150 hover:border-light-outline dark:hover:border-dark-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 ${
        draggedTaskId === task.id ? 'opacity-50' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {task.key}
        </span>
        <SignalBadge signal={task.signal} />
      </div>
      <h3
        className={`${
          focused ? 'text-title-md' : 'text-title-sm'
        } text-light-on-surface dark:text-dark-on-surface mb-3`}
      >
        {task.title}
      </h3>
      <div className="flex items-center justify-between gap-2 pt-1">
        {task.commentCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-mono text-mono-sm">{task.commentCount}</span>
          </span>
        ) : (
          <span />
        )}
        <Avatar memberId={task.assigneeId} />
      </div>
    </article>
  );

  const renderSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {COLUMNS.map((col) => (
        <section
          key={col.id}
          className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-3 space-y-2"
        >
          <div className="h-9 flex items-center justify-between px-1">
            <span className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t[col.labelKey]}
            </span>
            <span className="w-5 h-4 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
          </div>
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-3 space-y-2.5"
            >
              <div className="h-3 w-14 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
              <div className="h-4 w-full rounded bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
              <div className="flex justify-end pt-1">
                <div className="w-6 h-6 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high animate-pulse" />
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );

  const renderEmpty = () => (
    <div className="h-full min-h-[480px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col items-center justify-center text-center p-8">
      <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-2">
        {t.emptyTitle}
      </h2>
      <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md mb-5">
        {t.emptyBody}
      </p>
      {canManage && (
        <button
          type="button"
          onClick={handleEmptyCreate}
          className="h-9 px-4 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-container inline-flex items-center gap-1.5 text-label-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.btnNewTask}</span>
        </button>
      )}
    </div>
  );

  if (boardState === 'loading') {
    return <main className="flex-1 p-4 lg:p-6 pb-24">{renderSkeleton()}</main>;
  }

  if (boardState === 'empty' || sprintTasks.length === 0) {
    return <main className="flex-1 p-4 lg:p-6 pb-24">{renderEmpty()}</main>;
  }

  if (viewMode === 'list') {
    return (
      <main className="flex-1 p-4 lg:p-6 pb-24">
        <div className="space-y-4">
          {COLUMNS.map((col) => {
            const colTasks = tasksByCol[col.id];
            if (colTasks.length === 0) return null;
            return (
              <section
                key={col.id}
                aria-label={t[col.labelKey]}
                className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overflow-hidden"
              >
                <div className="h-10 px-4 flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                  <span className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t[col.labelKey]}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {colTasks.length}
                  </span>
                </div>
                <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50 bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
                  {colTasks.map((task) => {
                    const canChangeStatus = canCompleteTask(task.id);
                    const statusOptions = COLUMNS.filter(
                      (option) => canManage || option.id === task.status || option.id === 'done'
                    );
                    return (
                      <div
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
                        className="px-4 py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                            {task.key}
                          </span>
                          <span className="text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {task.title}
                          </span>
                          <SignalBadge signal={task.signal} />
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {task.commentCount > 0 && (
                            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {task.commentCount}
                            </span>
                          )}
                          <select
                            aria-label={`Status for ${task.key}`}
                            value={task.status}
                            disabled={!canChangeStatus}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => moveTaskStatus(task.id, e.target.value as TaskStatus)}
                            className="h-7 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2 text-label-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {statusOptions.map((option) => (
                              <option key={option.id} value={option.id}>
                                {t[option.labelKey]}
                              </option>
                            ))}
                          </select>
                          <Avatar memberId={task.assigneeId} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Mobile Status Column Tabs (< md) */}
      <div className="md:hidden sticky top-16 z-20 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 overflow-x-auto no-scrollbar">
        <div className="flex items-center px-3 min-w-max" role="tablist" aria-label="Sprint columns">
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
                className={`relative shrink-0 min-h-[44px] px-3 inline-flex items-center text-label-lg whitespace-nowrap cursor-pointer transition-colors ${
                  selected
                    ? 'text-light-primary dark:text-dark-primary font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {t[col.labelKey]} ({count})
                {selected && (
                  <span className="absolute bottom-0 start-2 end-2 h-0.5 rounded-full bg-light-primary dark:bg-dark-primary" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Single Active Column */}
      <main className="md:hidden flex-1 px-4 py-4 pb-24">
        <div className="space-y-3">
          {tasksByCol[mobileColumn].length === 0 ? (
            <p className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-6 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.emptyTitle}
            </p>
          ) : (
            tasksByCol[mobileColumn].map((task) => (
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
              aria-label={`${task.key}: ${task.title}`}
              className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {task.key}
                </span>
                <SignalBadge signal={task.signal} />
              </div>
              <h2 className="text-title-sm text-light-on-surface dark:text-dark-on-surface line-clamp-2 mb-3">
                {task.title}
              </h2>
              <div className="flex items-center justify-end gap-3">
                {task.commentCount > 0 && (
                  <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                    {task.commentCount}
                  </span>
                )}
                <Avatar memberId={task.assigneeId} />
              </div>
            </article>
            ))
          )}
        </div>
      </main>

      {canManage && (
        <button
          type="button"
          onClick={() => setIsNewTaskOpen(true)}
          aria-label={t.btnNewTask}
          className="md:hidden fixed bottom-4 end-4 z-30 w-14 h-14 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-container sb-card flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
        >
          <Plus className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      {/* Desktop Board (md+) */}
      <main className="hidden md:block flex-1 p-6 pb-24">
        {focusMode ? (
          <div className="flex gap-4 items-stretch min-h-[760px]">
            {COLUMNS.map((col) => {
              const colTasks = tasksByCol[col.id];
              const isFocused = col.id === focusedColumn;
              if (!isFocused) {
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setFocusedColumn(col.id)}
                    aria-label={`${t[col.labelKey]} (${colTasks.length})`}
                    className="w-10 shrink-0 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant/70 py-4 flex flex-col items-center justify-between hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                  >
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {colTasks.length}
                    </span>
                    <span className="sb-vertical-label text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t[col.labelKey]}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant" />
                  </button>
                );
              }
              return (
                <section
                  key={col.id}
                  aria-label={t[col.labelKey]}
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
                  className={`flex-1 min-w-0 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-4 flex flex-col transition-colors ${
                    dragOverCol === col.id
                      ? 'border-light-primary ring-2 ring-light-primary dark:border-dark-primary dark:ring-dark-primary'
                      : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70'
                  }`}
                >
                  <div className="h-9 flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-label-md uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
                        {t[col.labelKey]}
                      </span>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {colTasks.length}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {colTasks.map((task) => renderCard(task, true))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
            {COLUMNS.map((col) => {
              const colTasks = tasksByCol[col.id];
              const isOver = dragOverCol === col.id;
              return (
                <section
                  key={col.id}
                  aria-label={t[col.labelKey]}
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
                  className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-3 transition-colors ${
                    isOver
                      ? 'border-light-primary ring-2 ring-light-primary dark:border-dark-primary dark:ring-dark-primary'
                      : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60'
                  }`}
                >
                  <div className="h-9 flex items-center justify-between px-0.5 mb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {t[col.labelKey]}
                      </h2>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {colTasks.length}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 min-h-[120px]">
                    {colTasks.map((task) => renderCard(task, false))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
