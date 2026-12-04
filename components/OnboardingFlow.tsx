'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Crown,
  FileText,
  FlaskConical,
  Info,
  Loader2,
  Sparkles,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';
import type { DistributedPlanTask } from '@/lib/plan';
import type { TaskPriority } from '@/lib/types';

const PRIORITIES: TaskPriority[] = ['P0', 'P1', 'P2', 'P3'];

type Path = 'create' | 'join';
type OwnerStage = 'fallback' | 'creating' | 'plan' | 'permissions';
type JoinStage = 'details' | 'permissions';

interface OwnerDetailsInput {
  name: string;
  description: string;
  method: 'upload' | 'manual';
  file: File | null;
}

interface JoinDetailsInput {
  teamName: string;
  code: string;
  jobTitle: string;
}

interface PlanDraft {
  draftId: string;
  fileName: string;
  taskCount: number;
}

const STEP_LABELS = ['Choose path', 'Details', 'Review', 'Done'] as const;

const OB_INPUT =
  'w-full h-11 px-3 rounded-ob-input border border-ob-border bg-ob-surface text-ob-body text-ob-ink placeholder:text-ob-ink-subtle transition-colors duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-ob-accent focus:ring-offset-2 focus:border-ob-accent';

const OB_PRIMARY =
  'inline-flex items-center justify-center h-11 px-6 rounded-ob-input bg-ob-accent text-ob-on-accent text-ob-body-lg transition-colors duration-200 ease-out hover:bg-ob-accent-hover disabled:bg-ob-surface-muted disabled:text-ob-ink-muted disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent focus-visible:ring-offset-2 cursor-pointer';

const OB_BACK =
  'inline-flex items-center justify-center h-11 px-4 rounded-ob-input text-ob-body-lg text-ob-ink-muted transition-colors duration-200 ease-out hover:text-ob-ink hover:bg-ob-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent focus-visible:ring-offset-2 cursor-pointer';

function StepIndicator({ active }: { active: number }) {
  return (
    <nav aria-label="Onboarding progress" className="flex items-center justify-between gap-1.5 sm:gap-2 font-ob">
      {STEP_LABELS.map((label, index) => {
        const state = index < active ? 'done' : index === active ? 'current' : 'todo';
        const connectorDone = index < active;
        return (
          <React.Fragment key={label}>
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className={`w-6 h-6 rounded-ob-pill text-ob-caption-med flex items-center justify-center shrink-0 ${
                  state === 'done'
                    ? 'bg-ob-accent-tint text-ob-accent'
                    : state === 'current'
                      ? 'bg-ob-accent text-ob-on-accent tabular-nums'
                      : 'bg-ob-surface-muted text-ob-ink-muted tabular-nums'
                }`}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                {state === 'done' ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span
                className={`truncate ${
                  state === 'current'
                    ? 'text-ob-caption-med text-ob-ink'
                    : 'text-ob-caption text-ob-ink-muted'
                }`}
              >
                {index === 0 ? (
                  <>
                    <span className="sm:hidden">Path</span>
                    <span className="hidden sm:inline">Choose path</span>
                  </>
                ) : (
                  label
                )}
              </span>
            </div>
            {index < STEP_LABELS.length - 1 && (
              <span
                aria-hidden="true"
                className={`flex-1 h-px ${connectorDone ? 'bg-ob-accent/40' : 'bg-ob-border'}`}
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

function Shell({
  children,
  wide = false,
  centered = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
  centered?: boolean;
}) {
  return (
    <div className="min-h-screen bg-ob-bg text-ob-ink font-ob flex flex-col items-center justify-center px-4 sm:px-6 py-10 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        className={`w-full ${wide ? 'max-w-3xl' : 'max-w-[560px]'} flex flex-col ${
          centered ? 'items-center text-center gap-6' : 'gap-6 sm:gap-8'
        }`}
      >
        {children}
      </motion.div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-ob-input bg-ob-error-bg border border-ob-error-border px-4 py-3 flex items-start gap-3"
    >
      <Info className="w-4 h-4 text-ob-error shrink-0 mt-0.5" aria-hidden="true" />
      <p className="text-ob-caption text-ob-error">{message}</p>
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`bg-ob-surface border border-ob-border rounded-ob-card shadow-ob-soft ${className}`}
    >
      {children}
    </div>
  );
}

function FieldHint({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-start gap-2 text-ob-caption text-ob-ink-muted">
      <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

function PathSelection({ onSelect }: { onSelect: (path: Path) => void }) {
  const [selected, setSelected] = useState<Path | null>(null);

  const cardClass = (path: Path) =>
    `relative h-full text-start rounded-ob-card p-6 flex flex-col justify-between gap-4 transition-colors duration-200 ease-out min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent focus-visible:ring-offset-2 ${
      selected === path
        ? 'border-2 border-ob-accent bg-ob-accent-tint'
        : 'border border-ob-border bg-ob-surface shadow-ob-soft hover:border-ob-border-strong'
    }`;

  return (
    <>
      <header className="flex flex-col gap-2">
        <span className="text-ob-caption text-ob-ink-muted">Welcome</span>
        <h1 className="text-ob-display text-ob-ink text-balance">
          How would you like to begin?
        </h1>
        <p className="text-ob-body text-ob-ink-muted">You can change or expand this later.</p>
      </header>

      <section
        aria-label="Choose onboarding path"
        className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
      >
        <button
          type="button"
          onClick={() => setSelected('create')}
          aria-pressed={selected === 'create'}
          className={cardClass('create')}
        >
          {selected === 'create' && (
            <span className="absolute top-4 end-4 w-6 h-6 rounded-ob-pill bg-ob-accent text-ob-on-accent flex items-center justify-center">
              <Check className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          <div className="flex flex-col gap-4">
            <div className="w-10 h-10 rounded-ob-input bg-ob-surface-muted text-ob-ink flex items-center justify-center">
              <Crown className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-ob-body-lg text-ob-ink">Create a new project</h2>
              <p className="text-ob-caption text-ob-ink-muted text-pretty">
                You become the owner of this project. Upload a task file or define tasks manually.
              </p>
            </div>
          </div>
          <span className="text-ob-caption-med text-ob-ink-muted pt-2 border-t border-ob-border">
            Full administrative control.
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelected('join')}
          aria-pressed={selected === 'join'}
          className={cardClass('join')}
        >
          {selected === 'join' && (
            <span className="absolute top-4 end-4 w-6 h-6 rounded-ob-pill bg-ob-accent text-ob-on-accent flex items-center justify-center">
              <Check className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
          <div className="flex flex-col gap-4">
            <div className="w-10 h-10 rounded-ob-input bg-ob-surface-muted text-ob-ink flex items-center justify-center">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-ob-body-lg text-ob-ink">Join an existing team</h2>
              <p className="text-ob-caption text-ob-ink-muted text-pretty">
                Enter the team name and the ID from your project owner. You will see tasks and
                complete the ones assigned to you.
              </p>
            </div>
          </div>
          <span className="text-ob-caption-med text-ob-ink-muted pt-2 border-t border-ob-border">
            View-only access + assigned tasks.
          </span>
        </button>
      </section>

      <div className="flex flex-col items-end gap-2">
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && onSelect(selected)}
          className={OB_PRIMARY}
        >
          Continue
        </button>
        <p className="text-ob-caption text-ob-ink-muted text-right">
          Your role in the project is chosen by the owner, not here.
        </p>
      </div>
    </>
  );
}

function OwnerDetails({
  initial,
  submitting,
  error,
  onBack,
  onSubmit,
}: {
  initial: OwnerDetailsInput | null;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: (input: OwnerDetailsInput) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [method, setMethod] = useState<'upload' | 'manual'>(initial?.method ?? 'upload');
  const [file, setFile] = useState<File | null>(initial?.file ?? null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canContinue =
    name.trim().length > 0 && (method === 'manual' || file !== null) && !submitting;

  const pickFile = (next: File | null | undefined) => {
    if (!next) return;
    setFile(next);
  };

  return (
    <>
      <StepIndicator active={1} />
      <header className="flex flex-col gap-2">
        <h1 className="text-ob-display text-ob-ink text-balance">Name your project.</h1>
        <p className="text-ob-body text-ob-ink-muted">This is how your team will find it.</p>
      </header>

      <ErrorBanner message={error} />

      <Card className="overflow-hidden flex flex-col">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canContinue) onSubmit({ name: name.trim(), description: description.trim(), method, file });
          }}
          className="p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="project-name" className="text-ob-caption-med text-ob-ink">
              Project name
            </label>
            <input
              id="project-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Q1 Marketing Site"
              className={OB_INPUT}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="project-desc" className="text-ob-caption-med text-ob-ink">
              Description
            </label>
            <textarea
              id="project-desc"
              rows={3}
              maxLength={280}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Launch the refreshed marketing pages and analytics tracking."
              className={`${OB_INPUT} h-auto py-3 resize-none`}
            />
            <span className="text-ob-caption text-ob-ink-muted">
              Optional. One or two sentences about the goal.
            </span>
          </div>

          <hr className="border-ob-border" />

          <fieldset className="flex flex-col gap-3">
            <legend className="text-ob-caption-med text-ob-ink mb-2">
              How would you like to add tasks?
            </legend>

            <label
              className={`flex items-start gap-3 p-3 rounded-ob-input border cursor-pointer transition-colors duration-200 ease-out min-h-[44px] ${
                method === 'upload'
                  ? 'border-ob-accent bg-ob-accent-tint/50'
                  : 'border-ob-border bg-ob-surface hover:border-ob-border-strong'
              }`}
            >
              <input
                type="radio"
                name="task-method"
                value="upload"
                checked={method === 'upload'}
                onChange={() => setMethod('upload')}
                className="mt-1 accent-ob-accent"
              />
              <span className="flex flex-col">
                <span className="text-ob-body-lg text-ob-ink">Upload a file</span>
                <span className="text-ob-caption text-ob-ink-muted">
                  We&apos;ll generate a plan and distribute tasks intelligently.
                </span>
              </span>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-ob-input border cursor-pointer transition-colors duration-200 ease-out min-h-[44px] ${
                method === 'manual'
                  ? 'border-ob-accent bg-ob-accent-tint/50'
                  : 'border-ob-border bg-ob-surface hover:border-ob-border-strong'
              }`}
            >
              <input
                type="radio"
                name="task-method"
                value="manual"
                checked={method === 'manual'}
                onChange={() => setMethod('manual')}
                className="mt-1 accent-ob-accent"
              />
              <span className="flex flex-col">
                <span className="text-ob-body-lg text-ob-ink">Add tasks manually</span>
                <span className="text-ob-caption text-ob-ink-muted">
                  You&apos;ll define and organize tasks yourself.
                </span>
              </span>
            </label>
          </fieldset>

          {method === 'upload' && (
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                pickFile(event.dataTransfer.files?.[0]);
              }}
              className="flex flex-col gap-2"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full min-h-[120px] px-6 py-4 rounded-ob-card border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent focus-visible:ring-offset-2 cursor-pointer ${
                  dragging
                    ? 'border-ob-accent bg-ob-accent-tint/30'
                    : 'border-ob-border-strong bg-ob-bg hover:border-ob-accent hover:bg-ob-accent-tint/30'
                }`}
              >
                <Upload className="w-6 h-6 text-ob-ink-muted" aria-hidden="true" />
                <span className="text-ob-caption-med text-ob-ink">
                  {file ? `Selected: ${file.name}` : 'Drop a CSV or JSON file, or click to browse.'}
                </span>
                <span className="text-ob-caption text-ob-ink-muted">
                  Max 5 MB. We&apos;ll show you a preview before saving anything.
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="sr-only"
                onChange={(event) => pickFile(event.target.files?.[0])}
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="inline-flex items-center gap-1.5 text-ob-caption-med text-ob-accent cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Download CSV template
                </button>
                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-ob-caption text-ob-ink-muted hover:text-ob-ink cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}
        </form>

        <footer className="sticky bottom-0 px-6 py-4 bg-ob-surface border-t border-ob-border flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className={OB_BACK} disabled={submitting}>
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              if (canContinue) onSubmit({ name: name.trim(), description: description.trim(), method, file });
            }}
            disabled={!canContinue}
            className={OB_PRIMARY}
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
            Continue
          </button>
        </footer>
      </Card>
    </>
  );
}

function JoinDetails({
  initial,
  onBack,
  onContinue,
}: {
  initial: JoinDetailsInput | null;
  onBack: () => void;
  onContinue: (input: JoinDetailsInput) => void;
}) {
  const [teamName, setTeamName] = useState(initial?.teamName ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [jobTitle, setJobTitle] = useState(initial?.jobTitle ?? '');
  const [touched, setTouched] = useState(false);

  const teamError = teamName.trim().length === 0 ? 'Please enter a team name.' : null;
  const codeError = code.trim().length === 0 ? 'Please enter the team ID.' : null;
  const valid = !teamError && !codeError;

  const pasteId = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setCode(text.trim().toUpperCase());
    } catch {
      // Clipboard may be blocked; the field stays editable.
    }
  };

  return (
    <>
      <StepIndicator active={1} />
      <header className="flex flex-col gap-2">
        <h1 className="text-ob-display text-ob-ink text-balance">Join your team.</h1>
        <p className="text-ob-body text-ob-ink-muted">Ask your project owner for the team name and ID.</p>
      </header>

      <Card className="overflow-hidden flex flex-col">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setTouched(true);
            if (valid) onContinue({ teamName: teamName.trim(), code: code.trim(), jobTitle: jobTitle.trim() });
          }}
          noValidate
          className="p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="team-name" className="text-ob-caption-med text-ob-ink">
              Team name
            </label>
            <input
              id="team-name"
              type="text"
              required
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="e.g. Atlas Redesign"
              aria-invalid={touched && Boolean(teamError)}
              className={OB_INPUT}
            />
            {touched && teamError && (
              <span className="text-ob-caption text-ob-error">{teamError}</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="team-id" className="text-ob-caption-med text-ob-ink">
              Team ID
            </label>
            <div className="relative flex items-center">
              <input
                id="team-id"
                type="text"
                required
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                onBlur={() => setTouched(true)}
                placeholder="Paste the ID from your owner"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={touched && Boolean(codeError)}
                className={`${OB_INPUT} pe-11 font-mono tracking-wider`}
              />
              <button
                type="button"
                onClick={() => void pasteId()}
                aria-label="Paste team ID"
                className="absolute end-1.5 inline-flex items-center justify-center w-8 h-8 rounded-ob-input text-ob-ink-muted hover:text-ob-ink hover:bg-ob-surface-muted transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent cursor-pointer"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {touched && codeError && (
              <span className="text-ob-caption text-ob-error">{codeError}</span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="member-role" className="text-ob-caption-med text-ob-ink">
              Your role in the project
            </label>
            <input
              id="member-role"
              type="text"
              maxLength={80}
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              placeholder="e.g. Designer, Developer, QA"
              className={OB_INPUT}
            />
            <FieldHint>
              This is a label, not a permission. Your access is set by the project owner.
            </FieldHint>
          </div>
        </form>

        <footer className="sticky bottom-0 px-6 py-4 bg-ob-surface border-t border-ob-border flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className={OB_BACK}>
            Back
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => {
              setTouched(true);
              if (valid) onContinue({ teamName: teamName.trim(), code: code.trim(), jobTitle: jobTitle.trim() });
            }}
            className={OB_PRIMARY}
          >
            Join team
          </button>
        </footer>
      </Card>
    </>
  );
}

function PermissionsReview({
  role,
  busy,
  error,
  onBack,
  onConfirm,
}: {
  role: 'owner' | 'member';
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const isOwner = role === 'owner';
  return (
    <>
      <StepIndicator active={2} />
      <header className="flex flex-col gap-2">
        <h1 className="text-ob-display text-ob-ink text-balance">Here&apos;s what you&apos;ll be able to do.</h1>
        <p className="text-ob-body text-ob-ink-muted">You can revisit this anytime in settings.</p>
      </header>

      <ErrorBanner message={error} />

      <Card className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ob-caption-med text-ob-ink">What you can do</span>
          <span className="px-2.5 py-1 rounded-ob-pill bg-ob-accent-tint text-ob-accent text-ob-caption-med">
            {isOwner ? 'Project owner' : 'Team member'}
          </span>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(isOwner
            ? [
                'Create and manage the project',
                'Add, edit, and assign tasks',
                'Invite and remove members',
                'Transfer ownership',
              ]
            : [
                'View the project and all tasks',
                'Complete tasks assigned to you',
                'Create or edit tasks',
                'Manage the team',
              ]
          ).map((permission, index) => {
            const denied = !isOwner && index >= 2;
            return (
              <li key={permission} className="flex items-start gap-2.5">
                {denied ? (
                  <X className="w-[18px] h-[18px] text-ob-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Check className="w-[18px] h-[18px] text-ob-accent shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className={`text-ob-body ${denied ? 'text-ob-ink-muted' : 'text-ob-ink'}`}>
                  {permission}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onBack} disabled={busy} className={OB_BACK}>
          Back
        </button>
        <button type="button" onClick={onConfirm} disabled={busy} className={OB_PRIMARY}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
          Looks good
        </button>
      </div>
    </>
  );
}

function PlanPreview({
  plan,
  tasks,
  onChange,
  onApprove,
  onDiscard,
  approving,
  error,
}: {
  plan: PlanDraft;
  tasks: DistributedPlanTask[];
  onChange: (tasks: DistributedPlanTask[]) => void;
  onApprove: () => void;
  onDiscard: () => void;
  approving: boolean;
  error: string | null;
}) {
  const { members } = useWorkspace();
  const [editing, setEditing] = useState<number | null>(null);
  const totalPoints = useMemo(
    () => tasks.reduce((sum, task) => sum + (task.estimatePts ?? 0), 0),
    [tasks]
  );

  const patchTask = (index: number, patch: Partial<DistributedPlanTask>) => {
    onChange(tasks.map((task, i) => (i === index ? { ...task, ...patch } : task)));
  };

  const cellInput =
    'w-full rounded-ob-input border border-ob-border bg-ob-surface px-2 py-1.5 text-ob-caption text-ob-ink focus:outline-none focus:ring-2 focus:ring-ob-accent';

  return (
    <>
      <StepIndicator active={1} />
      <header className="flex flex-col gap-2">
        <h1 className="text-ob-display text-ob-ink text-balance">Here&apos;s the plan we generated.</h1>
        <p className="text-ob-body text-ob-ink-muted">Review and edit before anything is saved.</p>
      </header>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-ob-caption text-ob-ink-muted tabular-nums">
            {tasks.length} tasks · {members.length} members · {totalPoints} pts
          </span>
          <span className="text-ob-caption text-ob-ink-muted truncate max-w-[45%]">{plan.fileName}</span>
        </div>

        <ErrorBanner message={error} />

        <Card className="overflow-hidden flex flex-col">
          <div className="divide-y divide-ob-border max-h-[26rem] overflow-auto">
            {tasks.map((task, index) => {
              const unassigned = task.assigneeMemberId === null;
              const dotClass = unassigned
                ? 'bg-ob-warning-ink'
                : task.priority === 'P0' || task.priority === 'P1'
                  ? 'bg-ob-accent'
                  : 'bg-ob-ink-subtle';
              return (
                <div
                  key={`${task.title}-${index}`}
                  className="group px-5 py-3.5 flex flex-col gap-2 hover:bg-ob-bg/60 transition-colors duration-200 ease-out"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`w-2 h-2 rounded-ob-pill shrink-0 ${dotClass}`}
                        aria-hidden="true"
                      />
                      <input
                        value={task.title}
                        onChange={(event) => patchTask(index, { title: event.target.value })}
                        aria-label={`Task title row ${index + 1}`}
                        className="w-full min-w-0 bg-transparent text-ob-body text-ob-ink truncate focus:outline-none focus:ring-2 focus:ring-ob-accent rounded-[4px]"
                      />
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditing(editing === index ? null : index)}
                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 h-8 px-2.5 rounded-ob-input text-ob-caption-med text-ob-ink-muted hover:text-ob-ink hover:bg-ob-surface-muted transition-opacity duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent cursor-pointer"
                      >
                        Edit
                      </button>
                      <select
                        value={task.assigneeMemberId ?? ''}
                        onChange={(event) =>
                          patchTask(index, { assigneeMemberId: event.target.value || null })
                        }
                        aria-label={`Assignee row ${index + 1}`}
                        className={`px-2.5 py-1 rounded-ob-pill text-ob-caption-med cursor-pointer focus:outline-none focus:ring-2 focus:ring-ob-accent ${
                          unassigned
                            ? 'bg-ob-warning-bg text-ob-warning-ink'
                            : 'bg-ob-surface-muted text-ob-ink-muted'
                        }`}
                      >
                        <option value="">Unassigned</option>
                        {members.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {editing === index && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 ps-5">
                      <label className="flex flex-col gap-1">
                        <span className="text-ob-caption text-ob-ink-muted">Priority</span>
                        <select
                          value={task.priority}
                          onChange={(event) =>
                            patchTask(index, { priority: event.target.value as TaskPriority })
                          }
                          className={cellInput}
                        >
                          {PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                              {priority}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-ob-caption text-ob-ink-muted">Points</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={task.estimatePts ?? 0}
                          onChange={(event) =>
                            patchTask(index, {
                              estimatePts:
                                event.target.value === '' ? null : Number(event.target.value),
                            })
                          }
                          className={cellInput}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-ob-caption text-ob-ink-muted">Due date</span>
                        <input
                          type="date"
                          value={task.dueDate ?? ''}
                          onChange={(event) =>
                            patchTask(index, { dueDate: event.target.value || null })
                          }
                          className={cellInput}
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <footer className="px-6 py-4 bg-ob-surface border-t border-ob-border flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onDiscard}
              disabled={approving}
              className={OB_BACK}
            >
              Discard
            </button>
            <button
              type="button"
              onClick={onApprove}
              disabled={approving || tasks.length === 0}
              className={OB_PRIMARY}
            >
              {approving ? <Loader2 className="w-4 h-4 animate-spin me-2" /> : null}
              Approve plan
            </button>
          </footer>
        </Card>

        <p className="text-ob-caption text-ob-ink-muted text-center">
          Nothing is saved until you approve.
        </p>
      </div>
    </>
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
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-ob-body-lg text-ob-ink">Invite your team</h2>
        <p className="text-ob-caption text-ob-ink-muted">
          Share the team name and this ID. Members sign up, choose Join an existing team, and enter
          both.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-ob-caption text-ob-ink-muted">Team name</span>
        <span className="text-ob-body text-ob-ink">{workspaceName}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-ob-caption text-ob-ink-muted">Team ID</span>
        <code className="font-mono text-ob-caption tracking-[0.2em] px-2.5 py-1 rounded-ob-input bg-ob-surface-muted border border-ob-border text-ob-ink">
          {joinCode ?? 'Not generated'}
        </code>
        <button
          type="button"
          onClick={copy}
          disabled={!joinCode}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-ob-input border border-ob-border text-ob-caption-med text-ob-ink hover:bg-ob-surface-muted disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={rotate}
          disabled={pending}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-ob-input border border-ob-border text-ob-caption-med text-ob-ink hover:bg-ob-surface-muted disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          Generate new ID
        </button>
      </div>
    </Card>
  );
}

function ResumeSetup({ onPlan, onManual }: { onPlan: (draft: PlanDraft, tasks: DistributedPlanTask[]) => void; onManual: () => void }) {
  const { uploadPlan, onboardingError, isSyncing } = useWorkspace();
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setLocalError(null);
    setUploading(true);
    try {
      const result = await uploadPlan(file);
      onPlan(
        { draftId: result.draftId, fileName: result.fileName, taskCount: result.taskCount },
        result.tasks
      );
    } catch {
      // The context surfaces the error.
    } finally {
      setUploading(false);
    }
  };

  const busy = uploading || isSyncing;

  return (
    <>
      <StepIndicator active={1} />
      <JoinCodePanel />

      <header className="flex flex-col gap-2">
        <h1 className="text-ob-display text-ob-ink text-balance">Add your first tasks.</h1>
        <p className="text-ob-body text-ob-ink-muted">
          Upload a task file to generate a capacity-balanced plan, or start with a blank board and
          add tasks manually.
        </p>
      </header>

      <ErrorBanner message={localError ?? onboardingError} />

      <Card className="p-6 flex flex-col gap-5">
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
          className={`rounded-ob-card border-2 border-dashed p-6 flex flex-col items-center gap-3 text-center transition-colors duration-200 ease-out ${
            dragging ? 'border-ob-accent bg-ob-accent-tint/40' : 'border-ob-border-strong bg-ob-bg'
          }`}
        >
          <span className="w-11 h-11 rounded-ob-input bg-ob-surface-muted text-ob-ink flex items-center justify-center">
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-ob-body-lg text-ob-ink">
              {busy ? 'Reading your plan…' : 'Upload a task file'}
            </p>
            <p className="text-ob-caption text-ob-ink-muted">
              CSV or JSON, up to 2 MB and 500 tasks. We parse it, balance work by capacity, and let
              you review before creating tasks.
            </p>
          </div>
          <label className={`${OB_PRIMARY} cursor-pointer`}>
            Choose file
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="sr-only"
              disabled={busy}
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 text-ob-caption-med text-ob-accent cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Download CSV template
          </button>
        </div>

        <div className="flex items-center gap-3 text-ob-caption text-ob-ink-muted">
          <span className="flex-1 h-px bg-ob-border" aria-hidden="true" />
          or
          <span className="flex-1 h-px bg-ob-border" aria-hidden="true" />
        </div>

        <div className="rounded-ob-input border border-ob-border bg-ob-surface p-4 flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-ob-input bg-ob-accent-tint text-ob-accent flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-ob-body-lg text-ob-ink">Add tasks manually</p>
              <p className="text-ob-caption text-ob-ink-muted">
                Finish setup now and add tasks one at a time with the New Task button.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onManual}
            disabled={busy}
            className="self-start inline-flex items-center justify-center h-10 px-4 rounded-ob-input border border-ob-border text-ob-body-lg text-ob-ink-muted transition-colors duration-200 ease-out hover:text-ob-ink hover:bg-ob-surface-muted disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            Start manually
          </button>
        </div>
      </Card>
    </>
  );
}

function SuccessStep() {
  const {
    workspaceName,
    onboardingRole,
    dismissOnboardingSuccess,
    setActiveView,
  } = useWorkspace();
  const isOwner = onboardingRole !== 'member';

  const leave = (view: 'active-sprint' | 'team') => {
    dismissOnboardingSuccess();
    setActiveView(view);
  };

  return (
    <>
      <div className="w-16 h-16 rounded-ob-pill border-2 border-ob-accent bg-ob-accent-tint text-ob-accent flex items-center justify-center">
        <Check className="w-8 h-8" aria-hidden="true" />
      </div>

      <header className="flex flex-col gap-2 items-center">
        <h1 className="text-ob-display text-ob-ink text-balance">You&apos;re in.</h1>
        <p className="text-ob-body text-ob-ink-muted max-w-md text-pretty">
          {isOwner
            ? `Your project '${workspaceName ?? 'Sprint Blitz'}' is ready. Invite your team whenever you're ready.`
            : `You've joined '${workspaceName ?? 'the team'}'. Your assigned tasks are waiting.`}
        </p>
      </header>

      <div className="flex w-full flex-col items-stretch justify-center gap-3 pt-2 sm:w-auto sm:flex-row sm:items-center">
        <button type="button" onClick={() => leave('active-sprint')} className={OB_PRIMARY}>
          Open project
        </button>
        <button
          type="button"
          onClick={() => leave('team')}
          className="inline-flex items-center justify-center h-11 px-5 rounded-ob-input text-ob-body-lg text-ob-ink-muted transition-colors duration-200 ease-out hover:text-ob-ink hover:bg-ob-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ob-accent focus-visible:ring-offset-2 cursor-pointer"
        >
          {isOwner ? 'Invite teammates' : 'View team'}
        </button>
      </div>
    </>
  );
}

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
      const payload = (await response.json().catch(() => ({}))) as TestFixtureInfo & {
        error?: string;
      };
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
    <div className="rounded-ob-card border border-ob-border-strong bg-ob-surface-muted shadow-ob-soft p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2 text-ob-caption-med text-ob-ink">
        <FlaskConical className="w-4 h-4" aria-hidden="true" />
        Onboarding test mode is enabled
      </div>
      <p className="text-ob-caption text-ob-ink-muted leading-5">
        Seed a known team, an owner, and a member whose job title is &ldquo;Owner&rdquo; (to prove the
        title grants nothing). The team ID is only shown in test mode.
      </p>
      {info.teamName && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-ob-caption text-ob-ink">
          <dt className="font-sans text-ob-ink-muted">Team</dt>
          <dd>{info.teamName}</dd>
          <dt className="font-sans text-ob-ink-muted">Team ID</dt>
          <dd>{info.identifier}</dd>
          <dt className="font-sans text-ob-ink-muted">Owner</dt>
          <dd>{info.ownerEmail}</dd>
          <dt className="font-sans text-ob-ink-muted">Member</dt>
          <dd>
            {info.memberEmail} (job title: {info.memberJobTitle})
          </dd>
          <dt className="font-sans text-ob-ink-muted">Password</dt>
          <dd>{info.password}</dd>
        </dl>
      )}
      {error && <p className="text-ob-caption text-ob-error">{error}</p>}
      <button
        type="button"
        onClick={seed}
        disabled={seeding}
        className="inline-flex w-fit items-center gap-1.5 h-9 rounded-ob-input bg-ob-accent text-ob-on-accent px-3 text-ob-caption-med hover:bg-ob-accent-hover disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {seeding ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FlaskConical className="w-3.5 h-3.5" />
        )}
        {seeding ? 'Seeding…' : info.seeded ? 'Re-seed test data' : 'Seed test data'}
      </button>
    </div>
  );
}

export function OnboardingFlow() {
  const {
    onboardingState,
    onboardingSuccess,
    onboardingError,
    refreshWorkspace,
    createOwnerWorkspace,
    uploadPlan,
    approvePlan,
    discardPlan,
    finishOwnerSetup,
    joinWorkspace,
    beginOnboardingSuccess,
    dismissOnboardingSuccess,
  } = useWorkspace();

  const [path, setPath] = useState<Path | null>(null);
  const [ownerStage, setOwnerStage] = useState<OwnerStage>('fallback');
  const [ownerDetails, setOwnerDetails] = useState<OwnerDetailsInput | null>(null);
  const [plan, setPlan] = useState<PlanDraft | null>(null);
  const [draftTasks, setDraftTasks] = useState<DistributedPlanTask[]>([]);
  const [approving, setApproving] = useState(false);
  const [ownerConfirming, setOwnerConfirming] = useState(false);
  const [joinStage, setJoinStage] = useState<JoinStage>('details');
  const [joinDetails, setJoinDetails] = useState<JoinDetailsInput | null>(null);
  const [joinConfirming, setJoinConfirming] = useState(false);

  const handleOwnerSubmit = async (input: OwnerDetailsInput) => {
    setOwnerDetails(input);
    setOwnerStage('creating');
    try {
      await createOwnerWorkspace(input.name, input.description || undefined);
      if (input.method === 'upload' && input.file) {
        const result = await uploadPlan(input.file);
        setPlan({
          draftId: result.draftId,
          fileName: result.fileName,
          taskCount: result.taskCount,
        });
        setDraftTasks(result.tasks);
        setOwnerStage('plan');
      } else {
        setOwnerStage('permissions');
      }
    } catch {
      setOwnerStage('fallback');
    }
  };

  const handleApprovePlan = async () => {
    if (!plan) return;
    setApproving(true);
    try {
      await approvePlan(plan.draftId, draftTasks);
      setPlan(null);
      setDraftTasks([]);
      setOwnerStage('permissions');
    } catch {
      // The context surfaces the error.
    } finally {
      setApproving(false);
    }
  };

  const handleDiscardPlan = async () => {
    if (!plan) return;
    await discardPlan(plan.draftId);
    setPlan(null);
    setDraftTasks([]);
    setOwnerStage('fallback');
  };

  const handleOwnerConfirm = async () => {
    setOwnerConfirming(true);
    beginOnboardingSuccess();
    try {
      await finishOwnerSetup();
    } catch {
      dismissOnboardingSuccess();
    } finally {
      setOwnerConfirming(false);
    }
  };

  const handleJoinConfirm = async () => {
    if (!joinDetails) return;
    setJoinConfirming(true);
    beginOnboardingSuccess();
    try {
      await joinWorkspace(joinDetails.teamName, joinDetails.code, joinDetails.jobTitle || undefined);
    } catch {
      dismissOnboardingSuccess();
    } finally {
      setJoinConfirming(false);
    }
  };

  if (onboardingSuccess) {
    if (ownerConfirming || joinConfirming) {
      return (
        <Shell>
          <div className="flex items-center gap-3 text-ob-body text-ob-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            Finishing up…
          </div>
        </Shell>
      );
    }
    return (
      <Shell centered>
        <SuccessStep />
      </Shell>
    );
  }

  if (onboardingState === 'owner-setup') {
    if (ownerStage === 'creating') {
      return (
        <Shell>
          <StepIndicator active={1} />
          <div className="flex items-center gap-3 text-ob-body text-ob-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            Preparing your workspace and plan…
          </div>
        </Shell>
      );
    }

    if (ownerStage === 'plan' && plan) {
      return (
        <Shell>
          <PlanPreview
            plan={plan}
            tasks={draftTasks}
            onChange={setDraftTasks}
            onApprove={handleApprovePlan}
            onDiscard={handleDiscardPlan}
            approving={approving}
            error={onboardingError}
          />
        </Shell>
      );
    }

    if (ownerStage === 'permissions') {
      return (
        <Shell>
          <PermissionsReview
            role="owner"
            busy={ownerConfirming}
            error={onboardingError}
            onBack={() => setOwnerStage('fallback')}
            onConfirm={handleOwnerConfirm}
          />
        </Shell>
      );
    }

    return (
      <Shell>
        <TestModePanel onSeeded={refreshWorkspace} />
        <ResumeSetup
          onPlan={(nextPlan, tasks) => {
            setPlan(nextPlan);
            setDraftTasks(tasks);
            setOwnerStage('plan');
          }}
          onManual={() => setOwnerStage('permissions')}
        />
      </Shell>
    );
  }

  if (onboardingState === 'loading') {
    return (
      <Shell>
        <div className="flex items-center gap-3 text-ob-body text-ob-ink-muted">
          <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          Preparing your project…
        </div>
      </Shell>
    );
  }

  if (path === 'join') {
    if (joinStage === 'permissions' && joinDetails) {
      return (
        <Shell>
          <PermissionsReview
            role="member"
            busy={joinConfirming}
            error={onboardingError}
            onBack={() => setJoinStage('details')}
            onConfirm={handleJoinConfirm}
          />
        </Shell>
      );
    }

    return (
      <Shell>
        <JoinDetails
          initial={joinDetails}
          onBack={() => setPath(null)}
          onContinue={(input) => {
            setJoinDetails(input);
            setJoinStage('permissions');
          }}
        />
      </Shell>
    );
  }

  if (path === 'create') {
    return (
      <Shell>
        <OwnerDetails
          initial={ownerDetails}
          submitting={ownerStage === 'creating'}
          error={onboardingError}
          onBack={() => setPath(null)}
          onSubmit={(input) => void handleOwnerSubmit(input)}
        />
      </Shell>
    );
  }

  return (
    <Shell>
      <StepIndicator active={0} />
      <TestModePanel onSeeded={refreshWorkspace} />
      <PathSelection onSelect={setPath} />
    </Shell>
  );
}
