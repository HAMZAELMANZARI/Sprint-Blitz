'use client';

import React, { useState } from 'react';
import { Zap } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { backend, authStatus, authError, signIn, signUp } = useWorkspace();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (backend === 'local' || authStatus === 'disabled') {
    return <>{children}</>;
  }

  if (authStatus === 'signed-in') {
    return <>{children}</>;
  }

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface">
        <div className="flex items-center gap-3 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          Connecting to your workspace…
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setIsSubmitting(true);
    try {
      if (mode === 'sign-in') {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-lg font-semibold leading-5">Sprint Blitz</span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to sync your workspace
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
        >
          {(['sign-in', 'sign-up'] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={mode === option}
              onClick={() => setMode(option)}
              className={`h-8 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                mode === option
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {option === 'sign-in' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Password
            <input
              type="password"
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-9 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          {authError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-medium transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting
              ? 'Working…'
              : mode === 'sign-in'
              ? 'Sign in'
              : 'Create account'}
          </button>
        </form>

        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Your sprint data is stored securely in Supabase and synced across devices.
        </p>
      </div>
    </div>
  );
}
