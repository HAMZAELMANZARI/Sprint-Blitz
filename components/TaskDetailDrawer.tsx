'use client';

import React, { useEffect, useState } from 'react';
import { X, ArrowLeft, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MemberId, SprintBucket, TaskStatus } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';
import { Avatar } from './Avatar';
import { SignalBadge } from './SignalBadge';

export function TaskDetailDrawer() {
  const {
    tasks,
    members,
    selectedTaskId,
    setSelectedTaskId,
    updateTask,
    toggleChecklistItem,
    addChecklistItem,
    addComment,
    moveTaskStatus,
    t,
    showToast,
    canManage,
    canCompleteTask,
  } = useWorkspace();

  const [commentText, setCommentText] = useState('');
  const [newSubtask, setNewSubtask] = useState('');

  const task = tasks.find((item) => item.id === selectedTaskId) ?? null;
  const canUpdateStatus = task ? canManage || canCompleteTask(task.id) : false;
  const allStatusOptions: { id: TaskStatus; label: string }[] = [
    { id: 'backlog', label: t.colBacklog },
    { id: 'todo', label: t.colTodo },
    { id: 'in-progress', label: t.colProgress },
    { id: 'review', label: t.colReview },
    { id: 'done', label: t.colDone },
  ];
  const statusOptions = task
    ? allStatusOptions.filter(
        (option) => canManage || option.id === task.status || option.id === 'done'
      )
    : [];

  useEffect(() => {
    if (!task) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTaskId(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [task, setSelectedTaskId]);

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !commentText.trim()) return;
    addComment(task.id, commentText);
    setCommentText('');
    showToast('Comment added');
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    addChecklistItem(task.id, newSubtask);
    setNewSubtask('');
  };

  return (
    <AnimatePresence>
      {task && (
        <div className="fixed inset-0 z-40">
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedTaskId(null)}
            className="fixed inset-0 bg-light-on-surface/20 dark:bg-dark-surface/60"
            aria-hidden="true"
          />

          {/* Right-hand Slide-Over Drawer (Full width on mobile, max-w-xl on sm+) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-task-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="fixed inset-y-0 end-0 z-50 w-full sm:max-w-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-s border-light-outline-variant dark:border-dark-outline-variant shadow-xl flex flex-col justify-between"
          >
            {/* Drawer Header */}
            <header className="px-4 sm:px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  aria-label="Back"
                  className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </button>
                <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {task.key}
                </span>
                <SignalBadge signal={task.signal} />
              </div>

              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                aria-label="Close task detail"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
              <div>
                <h1
                  id="drawer-task-title"
                  className="font-headline text-[22px] leading-7 font-semibold text-light-on-surface dark:text-dark-on-surface text-balance"
                >
                  {task.title}
                </h1>
              </div>

              {/* 2-Column Interactive Metadata Grid */}
              <section
                aria-label="Task properties"
                className="grid grid-cols-2 gap-4 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-[10px] p-4"
              >
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="drawer-status"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {t.lblStatus}
                  </label>
                  <select
                    id="drawer-status"
                    value={task.status}
                    disabled={!canUpdateStatus}
                    onChange={(e) => {
                      const nextStatus = e.target.value as TaskStatus;
                      if (canManage) {
                        updateTask(task.id, { status: nextStatus });
                        showToast(`${task.key} status updated`);
                        return;
                      }
                      moveTaskStatus(task.id, nextStatus);
                      if (nextStatus === 'done') showToast(`${task.key} marked done`);
                    }}
                    className="h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {statusOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="drawer-assignee"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {t.lblAssignee}
                  </label>
                  <div className="flex items-center gap-2">
                    <Avatar memberId={task.assigneeId} />
                    <select
                      id="drawer-assignee"
                      value={task.assigneeId}
                      disabled={!canManage}
                      onChange={(e) =>
                        updateTask(task.id, { assigneeId: e.target.value as MemberId })
                      }
                      className="flex-1 min-w-0 h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="unassigned">{t.unassigned}</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="drawer-estimate"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {t.lblEstimate}
                  </label>
                  <select
                    id="drawer-estimate"
                    value={task.estimatePts === null ? 'unscoped' : String(task.estimatePts)}
                    disabled={!canManage}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateTask(task.id, {
                        estimatePts: val === 'unscoped' ? null : parseInt(val, 10),
                      });
                    }}
                    className="h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-2 font-mono text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="unscoped">{t.unscoped}</option>
                    {[1, 2, 3, 5, 8, 12, 13].map((pts) => (
                      <option key={pts} value={pts}>
                        {pts} pts
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="drawer-sprint"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {t.lblSprint}
                  </label>
                  <select
                    id="drawer-sprint"
                    value={task.sprint}
                    disabled={!canManage}
                    onChange={(e) =>
                      updateTask(task.id, { sprint: e.target.value as SprintBucket })
                    }
                    className="h-8 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="sprint-24">Sprint 24: Core Updates</option>
                    <option value="sprint-25">Sprint 25: Upcoming</option>
                    <option value="unscheduled">Unscheduled Backlog</option>
                  </select>
                </div>
              </section>

              {/* Description */}
              <section aria-labelledby="desc-heading" className="flex flex-col gap-2">
                <h2
                  id="desc-heading"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
                >
                  {t.secDesc}
                </h2>
                <p className="text-sm text-light-on-surface dark:text-dark-on-surface max-w-prose text-pretty leading-relaxed">
                  {task.description || 'No description provided yet.'}
                </p>
              </section>

              {/* Checklist */}
              <section aria-labelledby="subtasks-heading" className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2
                    id="subtasks-heading"
                    className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
                  >
                    {t.secChecklist}
                  </h2>
                  <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {task.checklist.filter((c) => c.done).length} / {task.checklist.length} done
                  </span>
                </div>

                {task.checklist.length > 0 && (
                  <div className="border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {task.checklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-3 p-3 cursor-pointer hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          disabled={!canManage}
                          onChange={() => toggleChecklistItem(task.id, item.id)}
                          className="rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <span
                          className={`text-sm ${
                            item.done
                              ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {item.text}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {canManage && (
                  <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      placeholder="Add checklist item..."
                      aria-label="Add checklist item"
                      className="flex-1 h-9 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                    />
                    <button
                      type="submit"
                      aria-label="Add subtask"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              {/* Activity */}
              <section aria-labelledby="activity-heading" className="flex flex-col gap-3">
                <h2
                  id="activity-heading"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider"
                >
                  {t.secActivity}
                </h2>

                {task.comments.length === 0 ? (
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No activity updates yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {task.comments.map((comment) => (
                      <div key={comment.id} className="flex items-start gap-3">
                        <Avatar memberId={comment.authorId} />
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                              {comment.authorName}
                            </span>
                            <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {comment.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty leading-relaxed">
                            {comment.body}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Drawer Footer: Comment Composer */}
            <footer className="px-4 sm:px-6 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
              {canManage ? (
                <form onSubmit={handlePostComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    aria-label="Add a comment"
                    placeholder="Add a concise update..."
                    className="flex-1 h-9 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center h-9 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 rounded-lg text-sm font-medium transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                  >
                    {t.btnPost}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Team members can view activity. Only the project owner can post updates.
                </p>
              )}
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
