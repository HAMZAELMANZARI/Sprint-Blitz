'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MemberId, SprintBucket, TaskSignal, TaskStatus } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';

export function NewTaskModal() {
  const {
    isNewTaskOpen,
    setIsNewTaskOpen,
    nextTaskKey,
    activeView,
    members,
    createTask,
    canManage,
    t,
    showToast,
  } = useWorkspace();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [signal, setSignal] = useState<TaskSignal>('none');
  const [assigneeId, setAssigneeId] = useState<MemberId | null>(null);
  const [estimate, setEstimate] = useState<string>('3');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isNewTaskOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNewTaskOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isNewTaskOpen, setIsNewTaskOpen]);

  const resolvedAssigneeId: MemberId = useMemo(() => {
    if (assigneeId && (assigneeId === 'unassigned' || members.some((m) => m.id === assigneeId))) {
      return assigneeId;
    }
    return members[0]?.id ?? 'unassigned';
  }, [assigneeId, members]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (!canManage) {
      setError('Only the project owner can create tasks.');
      return;
    }

    const sprint: SprintBucket =
      activeView === 'backlog'
        ? 'unscheduled'
        : activeView === 'roadmap'
        ? 'sprint-25'
        : 'sprint-24';

    setIsSubmitting(true);
    try {
      const created = await createTask({
        title,
        description,
        status: sprint === 'unscheduled' ? 'backlog' : status,
        signal,
        sprint,
        assigneeId: resolvedAssigneeId,
        estimatePts: estimate === 'unscoped' ? null : parseInt(estimate, 10),
      });

      setTitle('');
      setDescription('');
      setStatus('todo');
      setSignal('none');
      setAssigneeId(null);
      setEstimate('3');
      setError(null);
      setIsNewTaskOpen(false);
      showToast(`Created ${created.key}: ${created.title}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not create the task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass =
    'w-full h-10 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary';

  return (
    <AnimatePresence>
      {isNewTaskOpen && (
        <div className="fixed inset-0 z-40">
          {/* Scrim Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setIsNewTaskOpen(false)}
            className="fixed inset-0 bg-light-on-surface/25 dark:bg-black/55"
            aria-hidden="true"
          />

          {/* Centered Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="pointer-events-auto w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl"
            >
              {/* Modal Header */}
              <header className="h-16 px-4 sm:px-6 shrink-0 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h1
                    id="modal-title"
                    className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    {t.modalTitle}
                  </h1>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {nextTaskKey}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsNewTaskOpen(false)}
                  aria-label="Close modal"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant transition-colors hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </header>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                <label className="block space-y-1.5">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblTitle}
                  </span>
                  <input
                    id="task-title"
                    type="text"
                    autoFocus
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. Add rate limiting to webhook endpoints"
                    className={fieldClass}
                  />
                  {error && (
                    <p className="text-body-sm text-light-error dark:text-dark-error">{error}</p>
                  )}
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.lblDesc}
                  </span>
                  <textarea
                    id="task-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Context, acceptance criteria, or links..."
                    className={`${fieldClass} h-auto py-2.5 resize-none`}
                  />
                </label>

                {/* 2x2 Property Selectors */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <label className="block space-y-1.5">
                    <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t.lblStatus}
                    </span>
                    <select
                      id="task-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as TaskStatus)}
                      className={fieldClass}
                    >
                      <option value="backlog">{t.colBacklog}</option>
                      <option value="todo">{t.colTodo}</option>
                      <option value="in-progress">{t.colProgress}</option>
                      <option value="review">{t.colReview}</option>
                      <option value="done">{t.colDone}</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t.lblSignal}
                    </span>
                    <select
                      id="task-signal"
                      value={signal}
                      onChange={(e) => setSignal(e.target.value as TaskSignal)}
                      className={fieldClass}
                    >
                      <option value="none">{t.tagStandard}</option>
                      <option value="urgent">{t.tagUrgent}</option>
                      <option value="bug">{t.tagBug}</option>
                      <option value="ready">{t.tagReady}</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t.lblAssignee}
                    </span>
                    <select
                      id="task-owner"
                      value={resolvedAssigneeId}
                      onChange={(e) => setAssigneeId(e.target.value as MemberId)}
                      className={fieldClass}
                    >
                      <option value="unassigned">{t.unassigned}</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t.lblEstimate}
                    </span>
                    <select
                      id="task-estimate"
                      value={estimate}
                      onChange={(e) => setEstimate(e.target.value)}
                      className={`${fieldClass} font-mono text-mono-sm`}
                    >
                      <option value="unscoped">{t.unscoped}</option>
                      <option value="1">1 pt</option>
                      <option value="2">2 pts</option>
                      <option value="3">3 pts</option>
                      <option value="5">5 pts</option>
                      <option value="8">8 pts</option>
                      <option value="12">12 pts</option>
                    </select>
                  </label>
                </div>

                {/* Modal Footer */}
                <footer className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsNewTaskOpen(false)}
                    className="inline-flex items-center justify-center h-9 px-3.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-lg text-label-lg transition-colors hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer"
                  >
                    {t.btnCancel}
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center h-9 px-4 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-lg text-label-lg transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting ? 'Creating…' : t.btnCreate}
                  </button>
                </footer>
              </form>
            </motion.section>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
