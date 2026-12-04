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
            className="fixed inset-0 bg-light-on-surface/25 dark:bg-black/55"
            aria-hidden="true"
          />

          {/* End-Aligned Task Detail Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-task-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="fixed inset-y-0 end-0 z-50 w-full max-w-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-s border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between"
          >
            {/* Drawer Header (64px) */}
            <header className="h-16 px-4 sm:px-6 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  aria-label="Back"
                  className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                </button>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {task.key}
                </span>
                <SignalBadge signal={task.signal} />
              </div>

              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                aria-label="Close task detail"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              <div className="space-y-2">
                <h1
                  id="drawer-task-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
                >
                  {task.title}
                </h1>
                <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {task.description || 'No description provided yet.'}
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 p-4">
                <label className="space-y-1">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblStatus}
                  </span>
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
                    className="w-full h-9 px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {statusOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblAssignee}
                  </span>
                  <select
                    id="drawer-assignee"
                    value={task.assigneeId}
                    disabled={!canManage}
                    onChange={(e) =>
                      updateTask(task.id, { assigneeId: e.target.value as MemberId })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="unassigned">{t.unassigned}</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblEstimate}
                  </span>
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
                    className="w-full h-9 px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="unscoped">{t.unscoped}</option>
                    {[1, 2, 3, 5, 8, 12, 13].map((pts) => (
                      <option key={pts} value={pts}>
                        {pts} pts
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblSprint}
                  </span>
                  <select
                    id="drawer-sprint"
                    value={task.sprint}
                    disabled={!canManage}
                    onChange={(e) =>
                      updateTask(task.id, { sprint: e.target.value as SprintBucket })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="sprint-24">Sprint 24: Core Updates</option>
                    <option value="sprint-25">Sprint 25: Upcoming</option>
                    <option value="unscheduled">Unscheduled Backlog</option>
                  </select>
                </label>
              </div>

              {/* Subtasks */}
              <section aria-labelledby="subtasks-heading" className="space-y-2.5">
                <h2
                  id="subtasks-heading"
                  className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {t.secChecklist} ({task.checklist.filter((c) => c.done).length} /{' '}
                  {task.checklist.length})
                </h2>

                <div className="space-y-2">
                  {task.checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.done}
                        disabled={!canManage}
                        onChange={() => toggleChecklistItem(task.id, item.id)}
                        className="w-4 h-4 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <span
                        className={`text-body-md ${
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

                {canManage && (
                  <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      placeholder="Add checklist item..."
                      aria-label="Add checklist item"
                      className="flex-1 h-9 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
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
              <section aria-labelledby="activity-heading" className="space-y-3">
                <h2
                  id="activity-heading"
                  className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {t.secActivity}
                </h2>

                {task.comments.length === 0 ? (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No activity updates yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {task.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                            {comment.authorName}
                          </span>
                          <span className="font-mono text-mono-sm">{comment.timestamp}</span>
                        </div>
                        <p className="text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                          {comment.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {canManage ? (
                  <form onSubmit={handlePostComment} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      aria-label="Add a comment"
                      placeholder="Add a concise update..."
                      className="flex-1 h-9 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center h-9 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 rounded-lg text-label-lg font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                    >
                      {t.btnPost}
                    </button>
                  </form>
                ) : (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Team members can view activity. Only the project owner can post updates.
                  </p>
                )}
              </section>
            </div>

            {/* Drawer Footer */}
            <footer className="h-16 px-4 sm:px-6 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                className="h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedTaskId(null);
                  showToast('Changes saved');
                }}
                className="h-9 px-4 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-container inline-flex items-center text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
              >
                {t.btnSave}
              </button>
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
