'use client';

import React from 'react';
import type { TaskSignal } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';

export function SignalBadge({ signal }: { signal: TaskSignal }) {
  const { t } = useWorkspace();

  if (signal === 'none') return null;

  if (signal === 'urgent') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 rounded bg-warning-container text-on-warning-container text-xs font-medium whitespace-nowrap shrink-0"
      >
        {t.tagUrgent}
      </span>
    );
  }

  if (signal === 'bug') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-xs font-medium whitespace-nowrap shrink-0"
      >
        {t.tagBug}
      </span>
    );
  }

  if (signal === 'verified') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 rounded bg-success-container text-on-success-container text-xs font-medium whitespace-nowrap shrink-0"
      >
        {t.tagVerified}
      </span>
    );
  }

  if (signal === 'ready') {
    return (
      <span
        role="status"
        className="inline-flex items-center px-2 py-0.5 rounded bg-success-container text-on-success-container text-xs font-medium whitespace-nowrap shrink-0"
      >
        {t.tagReady}
      </span>
    );
  }

  return null;
}
