'use client';

import React from 'react';
import { useWorkspace } from './WorkspaceContext';
import { OnboardingFlow } from './OnboardingFlow';

export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { backend, onboardingState, onboardingSuccess } = useWorkspace();

  if (onboardingSuccess) {
    return <OnboardingFlow />;
  }

  if (backend === 'local' || onboardingState === 'ready') {
    return <>{children}</>;
  }

  if (onboardingState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface">
        <div className="flex items-center gap-3 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          Preparing your workspace…
        </div>
      </div>
    );
  }

  return <OnboardingFlow />;
}
