'use client';

import React from 'react';
import type { MemberId } from '@/lib/types';
import { useWorkspace } from './WorkspaceContext';

export function Avatar({
  memberId,
  size = 'sm',
}: {
  memberId: MemberId;
  size?: 'sm' | 'md';
}) {
  const { members } = useWorkspace();
  const member = members.find((m) => m.id === memberId);
  const sizeClass = size === 'md' ? 'w-8 h-8 text-xs' : 'w-7 h-7 text-xs';

  if (!member) {
    return (
      <div
        role="img"
        aria-label="Unassigned"
        className={`${sizeClass} rounded-full flex items-center justify-center shrink-0 font-medium select-none bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant`}
      >
        <span aria-hidden="true">–</span>
      </div>
    );
  }

  const variantClass =
    member.avatarVariant === 'primary'
      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
      : 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';

  return (
    <div
      role="img"
      aria-label={member.name}
      title={member.name}
      className={`${sizeClass} ${variantClass} rounded-full flex items-center justify-center shrink-0 font-medium select-none`}
    >
      <span aria-hidden="true">{member.initials}</span>
    </div>
  );
}