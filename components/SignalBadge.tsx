'use client';

import React from 'react';
import type { TaskSignal } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';

export function SignalBadge({ signal }: { signal: TaskSignal }) {
  const { t } = useWorkspace();

  if (signal === 'none') return null;

  const label =
    signal === 'urgent'
      ? t.tagUrgent
      : signal === 'bug'
        ? t.tagBug
        : signal === 'verified'
          ? t.tagVerified
          : t.tagReady;

  const isDanger = signal === 'urgent' || signal === 'bug';

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-label-md whitespace-nowrap shrink-0 ${
        isDanger
          ? 'bg-light-error-container/60 text-light-on-error-container dark:bg-dark-error-container/50 dark:text-dark-on-error-container'
          : 'bg-success-container/70 text-on-success-container dark:bg-success/20 dark:text-success-container'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isDanger ? 'bg-light-error dark:bg-dark-error' : 'bg-success dark:bg-success-container'
        }`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
