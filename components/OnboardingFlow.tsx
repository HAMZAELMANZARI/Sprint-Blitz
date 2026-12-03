'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  FileText,
  FlaskConical,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import type { DistributedPlanTask } from '@/lib/plan';
import type { TaskPriority } from '@/lib/types';

const PRIORITIES: TaskPriority[] = ['P0', 'P1', 'P2', 'P3'];

type Path = 'create' | 'join';

const STEP_LABELS = ['Choose path', 'Details', 'Confirm', 'Done'] as const;

function StepIndicator({ active }: { active: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs" aria-label="Onboarding progress">
      {STEP_LABELS.map((label, index) => {
        const state = index < active ? 'done' : index === active ? 'current' : 'todo';
        return (
          <li key={label} className="flex items-center gap-2" aria-current={state === 'current' ? 'step' : undefined}>
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-medium ${
                state === 'done'
                  ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : state === 'current'
                    ? 'border-light-primary text-light-primary dark:border-dark-primary dark:text-dark-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {state === 'done' ? <Check className="w-3.5 h-3.5" /> : index + 1}
            </span>
            <span
              className={
                state === 'current'
                  ? 'font-medium text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }
            >
              {label}
            </span>
            {index < STEP_LABELS.length - 1 && (
              <span aria-hidden="true" className="mx-1 h-px w-4 bg-light-outline-variant dark:bg-dark-outline-variant" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-start justify-center px-4 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
        className={`w-full ${wide ? 'max-w-5xl' : 'max-w-2xl'} flex flex-col gap-6`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-lg font-semibold leading-5">Sprint Blitz</span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              First-time project setup
            </span>
          </div>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-300/60 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
    >
      {message}
    </p>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-6 sm:p-8 flex flex-col gap-5 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

function FieldHint({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-start gap-1 text-[11px] leading-4 text-light-on-surface-variant dark:text-dark-on-surface-variant">
      <Info className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Path selection — the only two doors. No "I am the owner" choice.    */
/* ------------------------------------------------------------------ */
function PathSelection({ onSelect }: { onSelect: (path: Path) => void }) {
  const { authEmail } = useWorkspace();

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-semibold">How do you want to start?</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {authEmail ? `Signed in as ${authEmail}. ` : ''}Pick one path — your permissions come from
          the project, not from a label you choose.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelect('create')}
          className="group text-left rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-3 transition-colors hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
        >
          <span className="w-10 h-10 rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
            <Crown className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-headline text-lg font-semibold">Create a new project</span>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-5">
            Set up a project for your team. You become the <strong>Project Owner</strong> only after
            the project is created. Owners have full administrative privileges.
          </span>
          <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-medium text-light-primary dark:text-dark-primary">
            <ArrowRight className="w-3.5 h-3.5" /> Create project
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelect('join')}
          className="group text-left rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-3 transition-colors hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
        >
          <span className="w-10 h-10 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center">
            <UserPlus className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-headline text-lg font-semibold">Join an existing team</span>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-5">
            Join with the team name and the ID from the owner. You join as a{' '}
            <strong>Team Member</strong>: view the project and complete only tasks assigned to you.
          </span>
          <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-medium text-light-primary dark:text-dark-primary">
            <ArrowRight className="w-3.5 h-3.5" /> Join team
          </span>
        </button>
      </div>

      <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-3">
        <p className="flex items-start gap-2 text-[11px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Ownership is decided on the server from the project itself. Choosing a role or typing a
            job title like &ldquo;Owner&rdquo; never grants owner permissions.
          </span>
        </p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Create project                                                      */
/* ------------------------------------------------------------------ */
function CreateProject({ onBack }: { onBack: () => void }) {
  const { createOwnerWorkspace, onboardingError, isSyncing } = useWorkspace();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [step, setStep] = useState<'details' | 'review'>('details');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const nameError =
    name.trim().length === 0
      ? 'Enter a project name.'
      : name.trim().length < 2
        ? 'Use at least 2 characters.'
        : name.trim().length > 80
          ? 'Use at most 80 characters.'
          : null;

  const goReview = () => {
    setTouched(true);
    if (nameError) return;
    setStep('review');
  };

  const create = async () => {
    if (nameError || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await createOwnerWorkspace(name.trim(), description.trim() || undefined);
    } catch {
      // Context surfaces the error; stay on the review step for retry.
      setStep('review');
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  };

  const busy = submitting || isSyncing;

  if (step === 'review') {
    return (
      <Card>
        <button
          type="button"
          onClick={() => setStep('details')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to details
        </button>
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-semibold">Confirm your new project</h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Review what will happen. Nothing is shared yet.
          </p>
        </div>

        <ErrorBanner message={onboardingError} />

        <dl className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-sm">
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Project name
            </dt>
            <dd className="font-medium">{name.trim()}</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Description
            </dt>
            <dd>{description.trim() || <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">None</span>}</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Your permissions
            </dt>
            <dd className="flex items-start gap-2">
              <Crown className="w-4 h-4 mt-0.5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              <span>
                You will become the <strong>Project Owner</strong> as soon as the project is created:
                full control over tasks, team and settings.
              </span>
            </dd>
          </div>
        </dl>

        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Next you can upload a task file to generate a plan, or add tasks manually.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={create}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4" />}
            Create project &amp; become owner
          </button>
          <button
            type="button"
            onClick={() => setStep('details')}
            disabled={busy}
            className="inline-flex items-center justify-center h-10 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-4 text-sm font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low disabled:opacity-60 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Change path
      </button>
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-semibold">Create your project</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          You become the owner only after this project is created.
        </p>
      </div>

      <ErrorBanner message={touched ? nameError : null} />

      <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Project name
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="Acme Product Team"
          aria-invalid={touched && Boolean(nameError)}
          className="h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
        />
        <FieldHint>Shown to everyone who joins. 2–80 characters.</FieldHint>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Description (optional)
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value.slice(0, 280))}
          rows={2}
          placeholder="What is this project about?"
          className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary resize-none"
        />
        <FieldHint>Helpful context for your team. Up to 280 characters.</FieldHint>
      </label>

      <button
        type="button"
        onClick={goReview}
        className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container cursor-pointer"
      >
        Continue to review <ArrowRight className="w-4 h-4" />
      </button>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Join team                                                           */
/* ------------------------------------------------------------------ */
function JoinTeam({ onBack }: { onBack: () => void }) {
  const { joinWorkspace, onboardingError, isSyncing } = useWorkspace();
  const [teamName, setTeamName] = useState('');
  const [code, setCode] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [step, setStep] = useState<'details' | 'review'>('details');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const teamError = teamName.trim().length === 0 ? 'Enter the team name.' : null;
  const codeError = code.trim().length < 4 ? 'Enter the team ID from your owner.' : null;
  const jobError = jobTitle.trim().length > 80 ? 'Use at most 80 characters.' : null;
  const formValid = !teamError && !codeError && !jobError;

  const goReview = () => {
    setTouched(true);
    if (!formValid) return;
    setStep('review');
  };

  const join = async () => {
    if (!formValid || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await joinWorkspace(teamName.trim(), code.trim(), jobTitle.trim() || undefined);
    } catch {
      setStep('review');
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  };

  const busy = submitting || isSyncing;

  if (step === 'review') {
    return (
      <Card>
        <button
          type="button"
          onClick={() => setStep('details')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to details
        </button>
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-semibold">Confirm you want to join</h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Review what will happen before joining.
          </p>
        </div>

        <ErrorBanner message={onboardingError} />

        <dl className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-sm">
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Team
            </dt>
            <dd className="font-medium">{teamName.trim()}</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Job title
            </dt>
            <dd>{jobTitle.trim() || <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Not set</span>}</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3">
            <dt className="text-[11px] uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Your permissions
            </dt>
            <dd className="flex items-start gap-2">
              <Users className="w-4 h-4 mt-0.5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
              <span>
                You join as a <strong>Team Member</strong>. You can view the project and complete
                only the tasks assigned to you. Your job title is descriptive and does not change
                permissions.
              </span>
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={join}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Confirm &amp; join as member
          </button>
          <button
            type="button"
            onClick={() => setStep('details')}
            disabled={busy}
            className="inline-flex items-center justify-center h-10 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-4 text-sm font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low disabled:opacity-60 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Change path
      </button>
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-semibold">Join your team</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Ask your Project Owner for the team name and team ID.
        </p>
      </div>

      <ErrorBanner
        message={
          touched ? (teamError ?? codeError ?? jobError) : onboardingError
        }
      />

      <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Team name
        <input
          type="text"
          value={teamName}
          onChange={(event) => setTeamName(event.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="Acme Product Team"
          aria-invalid={touched && Boolean(teamError)}
          className="h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
        />
        <FieldHint>The exact name the owner gave the project.</FieldHint>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Team ID
        <input
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          onBlur={() => setTouched(true)}
          placeholder="ABCD1234"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={touched && Boolean(codeError)}
          className="h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 font-mono text-sm tracking-wider text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
        />
        <FieldHint>A private code from the owner. Case-insensitive; never logged.</FieldHint>
      </label>

      <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Job title <span className="font-normal">(optional)</span>
        <input
          type="text"
          value={jobTitle}
          onChange={(event) => setJobTitle(event.target.value.slice(0, 80))}
          onBlur={() => setTouched(true)}
          placeholder="Developer, Designer, Analyst, QA…"
          className="h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant px-3 text-sm font-normal text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
        />
        <FieldHint>
          Descriptive only. Even &ldquo;Owner&rdquo; or &ldquo;Project Manager&rdquo; does not change
          your permissions.
        </FieldHint>
      </label>

      <button
        type="button"
        onClick={goReview}
        className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container cursor-pointer"
      >
        Continue to review <ArrowRight className="w-4 h-4" />
      </button>

      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Team name and ID are verified on the server. Repeated failed attempts are rate limited.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Owner setup (after the project exists)                              */
/* ------------------------------------------------------------------ */
function JoinCodePanel() {
  const { joinCode, regenerateJoinCode, workspaceName } = useWorkspace();
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);

  const copy = async () => {
    if (!joinCode) return;
    try {
      await navigator.clipboard.writeText(joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the code is still visible.
    }
  };

  const rotate = async () => {
    setPending(true);
    try {
      await regenerateJoinCode();
    } catch {
      // The context surfaces the error.
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="font-headline text-base font-semibold">Invite your team</h2>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Share the team name and this ID. Members sign up, choose Join an existing team, and enter
          both.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Team name
        </span>
        <span className="font-medium text-sm">{workspaceName}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Team ID
        </span>
        <code className="font-mono text-sm tracking-[0.2em] px-2.5 py-1 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant">
          {joinCode ?? 'Not generated'}
        </code>
        <button
          type="button"
          onClick={copy}
          disabled={!joinCode}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-lowest disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={rotate}
          disabled={pending}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-lowest disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          Generate new ID
        </button>
      </div>
    </div>
  );
}

function downloadTemplate() {
  const rows = [
    'title,description,assignee,estimate,priority,due_date,status',
    '"Define v2 webhook API specs","Document payload schemas and retries",Sarah Jenkins,5,P1,2025-12-12,todo',
    '"Build audit timeline","Render workspace changes",Alex Kim,3,P2,,todo',
  ];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'sprint-plan-template.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}

function PlanEditor({
  plan,
  tasks,
  onChange,
  onApprove,
  onDiscard,
  approving,
  error,
}: {
  plan: { draftId: string; fileName: string; taskCount: number };
  tasks: DistributedPlanTask[];
  onChange: (tasks: DistributedPlanTask[]) => void;
  onApprove: () => void;
  onDiscard: () => void;
  approving: boolean;
  error: string | null;
}) {
  const { members } = useWorkspace();
  const totalPoints = useMemo(
    () => tasks.reduce((sum, task) => sum + (task.estimatePts ?? 0), 0),
    [tasks]
  );

  const patchTask = (index: number, patch: Partial<DistributedPlanTask>) => {
    onChange(tasks.map((task, i) => (i === index ? { ...task, ...patch } : task)));
  };

  return (
    <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-lg font-semibold">Review the generated plan</h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {plan.taskCount} tasks from {plan.fileName} · {totalPoints} points. Edit before creating
            tasks.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container px-2.5 py-1 text-[11px] font-medium text-light-on-secondary-container dark:text-dark-on-secondary-container">
          <Sparkles className="w-3 h-3" /> Capacity-balanced
        </span>
      </div>

      <ErrorBanner message={error} />

      <div className="max-h-[26rem] overflow-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <tr>
              <th className="px-3 py-2 font-medium">Task</th>
              <th className="px-3 py-2 font-medium">Assignee</th>
              <th className="px-3 py-2 font-medium">Pts</th>
              <th className="px-3 py-2 font-medium">Priority</th>
              <th className="px-3 py-2 font-medium">Due</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task, index) => (
              <tr
                key={`${task.title}-${index}`}
                className="border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 align-top"
              >
                <td className="px-3 py-2 min-w-[16rem]">
                  <input
                    value={task.title}
                    onChange={(event) => patchTask(index, { title: event.target.value })}
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-2 py-1.5 text-xs"
                  />
                  <p className="mt-1 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {task.assignmentReason}
                  </p>
                </td>
                <td className="px-3 py-2 min-w-[10rem]">
                  <select
                    value={task.assigneeMemberId ?? ''}
                    onChange={(event) =>
                      patchTask(index, { assigneeMemberId: event.target.value || null })
                    }
                    className="w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-2 py-1.5 text-xs cursor-pointer"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={task.estimatePts ?? 0}
                    onChange={(event) =>
                      patchTask(index, {
                        estimatePts: event.target.value === '' ? null : Number(event.target.value),
                      })
                    }
                    className="w-16 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-2 py-1.5 text-xs"
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    value={task.priority}
                    onChange={(event) =>
                      patchTask(index, { priority: event.target.value as TaskPriority })
                    }
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-2 py-1.5 text-xs cursor-pointer"
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="date"
                    value={task.dueDate ?? ''}
                    onChange={(event) => patchTask(index, { dueDate: event.target.value || null })}
                    className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-2 py-1.5 text-xs"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onApprove}
          disabled={approving || tasks.length === 0}
          className="inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {approving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Approve &amp; create {tasks.length} tasks
        </button>
        <button
          type="button"
          onClick={onDiscard}
          disabled={approving}
          className="inline-flex items-center justify-center h-10 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-4 text-sm font-medium hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          Discard plan
        </button>
      </div>
    </div>
  );
}

function OwnerPlanSetup() {
  const {
    uploadPlan,
    approvePlan,
    discardPlan,
    finishOwnerSetup,
    onboardingError,
    isSyncing,
    workspaceName,
  } = useWorkspace();
  const [plan, setPlan] = useState<{ draftId: string; fileName: string; taskCount: number } | null>(null);
  const [draftTasks, setDraftTasks] = useState<DistributedPlanTask[]>([]);
  const [uploading, setUploading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setLocalError(null);
    setUploading(true);
    try {
      const result = await uploadPlan(file);
      setPlan({ draftId: result.draftId, fileName: result.fileName, taskCount: result.taskCount });
      setDraftTasks(result.tasks);
    } catch {
      // The context surfaces the error.
    } finally {
      setUploading(false);
    }
  };

  const approve = async () => {
    if (!plan) return;
    setApproving(true);
    setLocalError(null);
    try {
      await approvePlan(plan.draftId, draftTasks);
    } catch {
      // The context surfaces the error.
    } finally {
      setApproving(false);
    }
  };

  const discard = async () => {
    if (!plan) return;
    await discardPlan(plan.draftId);
    setPlan(null);
    setDraftTasks([]);
  };

  const skip = async () => {
    setSkipping(true);
    try {
      await finishOwnerSetup();
    } catch {
      // The context surfaces the error.
    } finally {
      setSkipping(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-green-300/60 dark:border-green-500/40 bg-green-50 dark:bg-green-500/10 px-3 py-2 text-xs text-green-700 dark:text-green-300">
        Project created — you are the Project Owner.
      </div>

      <JoinCodePanel />

      <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-semibold">Set up {workspaceName}</h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Upload a task file to generate a capacity-balanced plan, or add tasks manually. You can
            switch approaches later.
          </p>
        </div>

        <ErrorBanner message={localError ?? onboardingError} />

        {!plan ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void handleFile(event.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl border-2 border-dashed p-5 flex flex-col items-center gap-3 text-center transition-colors ${
                dragging
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/5 dark:bg-dark-primary/10'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <span className="w-11 h-11 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  {uploading ? 'Reading your plan…' : 'Upload a task file'}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  CSV or JSON, up to 2 MB and 500 tasks. We parse it, balance work by capacity, and
                  let you review before creating tasks.
                </p>
              </div>
              <label className="inline-flex items-center justify-center h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 text-sm font-medium transition-colors hover:bg-light-primary-container dark:hover:bg-dark-primary-container cursor-pointer">
                Choose file
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  className="sr-only"
                  disabled={uploading || isSyncing}
                  onChange={(event) => void handleFile(event.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-light-primary dark:text-dark-primary cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> Download CSV template
              </button>
            </div>

            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
              <span className="w-11 h-11 rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">Define tasks manually</p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Finish setup now and add tasks one at a time with the New Task button.
                </p>
              </div>
              <button
                type="button"
                onClick={skip}
                disabled={skipping || uploading}
                className="mt-auto inline-flex items-center justify-center h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-4 text-sm font-medium hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-lowest disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {skipping ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Start manually
              </button>
            </div>
          </div>
        ) : (
          <PlanEditor
            plan={plan}
            tasks={draftTasks}
            onChange={setDraftTasks}
            onApprove={approve}
            onDiscard={discard}
            approving={approving}
            error={localError ?? onboardingError}
          />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Test mode panel (only when ONBOARDING_TEST_MODE is enabled)         */
/* ------------------------------------------------------------------ */
interface TestFixtureInfo {
  enabled: boolean;
  seeded?: boolean;
  workspaceId?: string;
  teamName?: string;
  identifier?: string;
  ownerEmail?: string;
  memberEmail?: string;
  password?: string;
  memberJobTitle?: string;
}

function TestModePanel({ onSeeded }: { onSeeded: () => void }) {
  const [info, setInfo] = useState<TestFixtureInfo | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/onboarding/test-mode')
      .then((response) => response.json())
      .then((payload: TestFixtureInfo) => {
        if (active) setInfo(payload);
      })
      .catch(() => {
        if (active) setInfo({ enabled: false });
      });
    return () => {
      active = false;
    };
  }, []);

  if (!info?.enabled) return null;

  const seed = async () => {
    setSeeding(true);
    setError(null);
    try {
      const response = await fetch('/api/onboarding/test-seed', { method: 'POST' });
      const payload = (await response.json().catch(() => ({}))) as TestFixtureInfo & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not seed test data.');
      setInfo(payload);
      onSeeded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not seed test data.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 sm:p-5 flex flex-col gap-3 text-xs text-amber-900 dark:text-amber-100">
      <div className="flex items-center gap-2 font-medium">
        <FlaskConical className="w-4 h-4" aria-hidden="true" />
        Onboarding test mode is enabled
      </div>
      <p className="leading-5">
        Seed a known team, an owner, and a member whose job title is &ldquo;Owner&rdquo; (to prove the
        title grants nothing). The team ID is only shown in test mode.
      </p>
      {info.teamName && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono">
          <dt className="font-sans text-amber-800/80 dark:text-amber-200/80">Team</dt>
          <dd>{info.teamName}</dd>
          <dt className="font-sans text-amber-800/80 dark:text-amber-200/80">Team ID</dt>
          <dd>{info.identifier}</dd>
          <dt className="font-sans text-amber-800/80 dark:text-amber-200/80">Owner</dt>
          <dd>{info.ownerEmail}</dd>
          <dt className="font-sans text-amber-800/80 dark:text-amber-200/80">Member</dt>
          <dd>
            {info.memberEmail} (job title: {info.memberJobTitle})
          </dd>
          <dt className="font-sans text-amber-800/80 dark:text-amber-200/80">Password</dt>
          <dd>{info.password}</dd>
        </dl>
      )}
      {error && <p className="text-red-700 dark:text-red-300">{error}</p>}
      <button
        type="button"
        onClick={seed}
        disabled={seeding}
        className="inline-flex w-fit items-center gap-1.5 h-8 rounded-lg bg-amber-600 text-white px-3 text-xs font-medium hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FlaskConical className="w-3.5 h-3.5" />}
        {seeding ? 'Seeding…' : info.seeded ? 'Re-seed test data' : 'Seed test data'}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Flow                                                                */
/* ------------------------------------------------------------------ */
export function OnboardingFlow() {
  const { onboardingState, refreshWorkspace } = useWorkspace();
  const [path, setPath] = useState<Path | null>(null);

  if (onboardingState === 'owner-setup') {
    return (
      <Shell wide>
        <StepIndicator active={3} />
        <TestModePanel onSeeded={refreshWorkspace} />
        <OwnerPlanSetup />
      </Shell>
    );
  }

  if (onboardingState === 'loading') {
    return (
      <Shell>
        <div className="flex items-center gap-3 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          Preparing your project…
        </div>
      </Shell>
    );
  }

  const activeStep = path === null ? 0 : 1;

  return (
    <Shell>
      <StepIndicator active={activeStep} />
      <TestModePanel onSeeded={refreshWorkspace} />

      {path === null && <PathSelection onSelect={setPath} />}
      {path === 'create' && <CreateProject onBack={() => setPath(null)} />}
      {path === 'join' && <JoinTeam onBack={() => setPath(null)} />}
    </Shell>
  );
}
