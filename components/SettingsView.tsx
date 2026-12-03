'use client';

import React, { useState } from 'react';
import { Zap, RotateCcw } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';

function SwitchToggle({
  checked,
  label,
  onToggle,
  disabled = false,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed ${
        checked
          ? 'bg-light-primary dark:bg-dark-primary'
          : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-5 rtl:-translate-x-5 bg-light-on-primary dark:bg-dark-on-primary'
            : 'translate-x-0 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-xs'
        }`}
      />
    </button>
  );
}

export function SettingsView() {
  const {
    settings,
    updateSettings,
    resetDemoData,
    showToast,
    t,
    canManage,
    joinCode,
    regenerateJoinCode,
    members,
    workspaceName,
    backend,
  } = useWorkspace();
  const [capacityInput, setCapacityInput] = useState(`${settings.defaultCapacityPts} pts`);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const handleSave = () => {
    const parsed = parseInt(capacityInput.replace(/[^\d]/g, ''), 10);
    const nextCap = !Number.isNaN(parsed) && parsed > 0 ? parsed : settings.defaultCapacityPts;
    updateSettings({ defaultCapacityPts: nextCap });
    setCapacityInput(`${nextCap} pts`);
    showToast('Workspace settings saved');
  };

  return (
    <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6 max-w-4xl">
      {/* Workspace Identity Block */}
      <section
        aria-label="Workspace identity"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {workspaceName ?? 'Sprint Blitz'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {members.length} active contributors · {settings.workspaceArchived ? 'Archived' : 'Active'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={!canManage}
          className="inline-flex items-center justify-center h-9 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 rounded-lg text-sm font-medium transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t.btnSave}
        </button>
      </section>

      {canManage && backend === 'supabase' && (
        <section aria-labelledby="access-heading" className="flex flex-col gap-3">
          <h2
            id="access-heading"
            className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            Team access
          </h2>
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Workspace ID
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Share this ID with teammates so they can join {workspaceName ?? 'this workspace'}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <code className="font-mono text-sm tracking-[0.18em] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 py-2 text-light-on-surface dark:text-dark-on-surface">
                {joinCode ?? '—'}
              </code>
              <button
                type="button"
                onClick={() => {
                  void regenerateJoinCode()
                    .then(() => showToast('New workspace ID generated'))
                    .catch((error: unknown) =>
                      showToast(error instanceof Error ? error.message : 'Could not generate ID.')
                    );
                }}
                className="h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
              >
                Regenerate
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Section 1: Sprint Cadence & Estimation */}
      <section aria-labelledby="cadence-heading" className="flex flex-col gap-3">
        <h2
          id="cadence-heading"
          className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
        >
          {t.secCadence}
        </h2>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="sprint-duration"
                className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                {t.lblDuration}
              </label>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Standard iteration length for upcoming sprints.
              </p>
            </div>
            <select
              id="sprint-duration"
              value={settings.sprintDurationWeeks}
              disabled={!canManage}
              onChange={(e) =>
                updateSettings({ sprintDurationWeeks: e.target.value as '1' | '2' | '3' })
              }
              className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="1">1 week</option>
              <option value="2">2 weeks (Mon – Fri)</option>
              <option value="3">3 weeks</option>
            </select>
          </div>

          <div className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="sprint-capacity"
                className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface"
              >
                {t.lblCapacity}
              </label>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target story point ceiling used in Sprint Planning.
              </p>
            </div>
            <input
              id="sprint-capacity"
              type="text"
              value={capacityInput}
              disabled={!canManage}
              onChange={(e) => setCapacityInput(e.target.value)}
              onBlur={handleSave}
              className="w-28 text-end font-mono text-xs bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 py-2 text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.lblRequireEst}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Keep unestimated backlog items out of active sprint scope.
              </p>
            </div>
            <SwitchToggle
              checked={settings.requireEstimateBeforeCommit}
              label={t.lblRequireEst}
              disabled={!canManage}
              onToggle={() =>
                updateSettings({
                  requireEstimateBeforeCommit: !settings.requireEstimateBeforeCommit,
                })
              }
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.lblAutoArchive}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Clear verified Done items when a sprint closes.
              </p>
            </div>
            <SwitchToggle
              checked={settings.autoArchiveCompleted}
              label={t.lblAutoArchive}
              disabled={!canManage}
              onToggle={() =>
                updateSettings({ autoArchiveCompleted: !settings.autoArchiveCompleted })
              }
            />
          </div>
        </div>
      </section>

      {/* Section 2: Notifications & Focus */}
      <section aria-labelledby="focus-heading" className="flex flex-col gap-3">
        <h2
          id="focus-heading"
          className="font-headline text-base font-semibold text-light-on-surface dark:text-dark-on-surface"
        >
          {t.secFocus}
        </h2>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.lblStandup}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Single morning summary of tasks moved to Review or Done.
              </p>
            </div>
            <SwitchToggle
              checked={settings.dailyStandupDigest}
              label={t.lblStandup}
              disabled={!canManage}
              onToggle={() =>
                updateSettings({ dailyStandupDigest: !settings.dailyStandupDigest })
              }
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.lblBlocker}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Notify owners immediately when a task is flagged Urgent or Bug.
              </p>
            </div>
            <SwitchToggle
              checked={settings.urgentBlockerAlerts}
              label={t.lblBlocker}
              disabled={!canManage}
              onToggle={() =>
                updateSettings({ urgentBlockerAlerts: !settings.urgentBlockerAlerts })
              }
            />
          </div>

          <div className="p-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.lblMute}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Suppress comment notifications on unscheduled backlog items.
              </p>
            </div>
            <SwitchToggle
              checked={settings.muteUnassignedBacklog}
              label={t.lblMute}
              disabled={!canManage}
              onToggle={() =>
                updateSettings({ muteUnassignedBacklog: !settings.muteUnassignedBacklog })
              }
            />
          </div>
        </div>
      </section>

      {/* Section 3: Danger Zone */}
      {canManage && (
      <section aria-labelledby="danger-heading" className="flex flex-col gap-3">
        <h2
          id="danger-heading"
          className="font-headline text-base font-semibold text-light-error dark:text-dark-error"
        >
          {t.secDanger}
        </h2>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-error-container dark:border-dark-error-container rounded-[10px] p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {t.btnArchive}
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Lock Sprint 24 and move all boards to read-only archive.
              </p>
            </div>

            {!confirmArchive ? (
              <button
                type="button"
                onClick={() => {
                  if (settings.workspaceArchived) {
                    updateSettings({ workspaceArchived: false });
                    showToast('Workspace restored to active status');
                  } else {
                    setConfirmArchive(true);
                  }
                }}
                className="inline-flex items-center justify-center h-9 bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 rounded-lg text-sm font-medium transition-colors duration-150 hover:bg-light-error hover:text-light-on-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error cursor-pointer"
              >
                {settings.workspaceArchived ? 'Unarchive workspace' : t.btnArchive}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmArchive(false)}
                  className="h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
                >
                  {t.btnCancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ workspaceArchived: true });
                    setConfirmArchive(false);
                    showToast('Workspace archived as read-only');
                  }}
                  className="h-9 px-4 rounded-lg bg-light-error text-light-on-error text-xs font-medium cursor-pointer"
                >
                  Confirm archive
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Reset sample sprint data
              </span>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Restore initial Sprint 24 tasks, Sprint 25 commitments, and workspace defaults.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setCapacityInput('40 pts');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset data</span>
            </button>
          </div>
        </div>
      </section>
      )}
    </main>
  );
}
