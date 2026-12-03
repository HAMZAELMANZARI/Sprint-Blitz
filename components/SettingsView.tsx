'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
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

  const fieldClass =
    'w-full h-10 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary disabled:opacity-50 disabled:cursor-not-allowed';

  const rowClass = 'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6';
  const rowTitleClass = 'text-title-sm text-light-on-surface dark:text-dark-on-surface';
  const rowDescClass = 'text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 sm:mt-0';

  return (
    <main className="flex-1 p-4 lg:p-6 pb-24 max-w-4xl space-y-6">
      
      {/* Workspace Identity */}
      <section className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center font-headline font-bold text-base shrink-0">
            SB
          </span>
          <div className="min-w-0">
            <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {workspaceName ?? 'Sprint Blitz'}
            </h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
              {settings.workspaceArchived ? 'Archived' : 'Active'} · {members.length} contributors
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={!canManage}
          className="inline-flex items-center justify-center h-10 sm:h-9 w-full sm:w-auto bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 rounded-lg text-label-lg font-medium transition-colors duration-150 hover:bg-light-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
        >
          {t.btnSave}
        </button>
      </section>

      {canManage && backend === 'supabase' && (
        <section className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          <div className="p-4">
            <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
              Team access
            </h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Share this ID with teammates so they can join {workspaceName ?? 'this workspace'}.
            </p>
          </div>
          <div className={rowClass}>
            <div>
              <p className={rowTitleClass}>Workspace ID</p>
              <p className={rowDescClass}>Regenerate to revoke the previous join code.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <code className="font-mono text-body-md tracking-[0.18em] bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3 py-2 text-center sm:text-left text-light-on-surface dark:text-dark-on-surface overflow-x-auto">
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
                className="h-10 sm:h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer shrink-0"
              >
                Regenerate
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Sprint Cadence & Estimation */}
      <section className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        <div className="p-4">
          <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.secCadence}
          </h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Defaults applied to every new sprint cycle.
          </p>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.lblDuration}
            </span>
            <select
              id="sprint-duration"
              value={settings.sprintDurationWeeks}
              disabled={!canManage}
              onChange={(e) =>
                updateSettings({ sprintDurationWeeks: e.target.value as '1' | '2' | '3' })
              }
              className={fieldClass}
            >
              <option value="1">1 week</option>
              <option value="2">2 weeks (10 working days)</option>
              <option value="3">3 weeks (15 working days)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.lblCapacity}
            </span>
            <input
              id="sprint-capacity"
              type="text"
              value={capacityInput}
              disabled={!canManage}
              onChange={(e) => setCapacityInput(e.target.value)}
              onBlur={handleSave}
              className={`${fieldClass} font-mono text-mono-sm tabular-nums`}
            />
          </label>
        </div>

        <div className={rowClass}>
          <div className="flex-1">
            <p className={rowTitleClass}>{t.lblRequireEst}</p>
            <p className={rowDescClass}>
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

        <div className={rowClass}>
          <div className="flex-1">
            <p className={rowTitleClass}>{t.lblAutoArchive}</p>
            <p className={rowDescClass}>Clear verified Done items when a sprint closes.</p>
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
      </section>

      {/* Board & Focus Preferences */}
      <section className="sb-card rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/80 dark:border-dark-outline-variant/80 divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
        <div className="p-4">
          <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.secFocus}
          </h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Control standup summaries and blocker notifications.
          </p>
        </div>

        <div className={rowClass}>
          <div className="flex-1">
            <p className={rowTitleClass}>{t.lblStandup}</p>
            <p className={rowDescClass}>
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

        <div className={rowClass}>
          <div className="flex-1">
            <p className={rowTitleClass}>{t.lblBlocker}</p>
            <p className={rowDescClass}>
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

        <div className={rowClass}>
          <div className="flex-1">
            <p className={rowTitleClass}>{t.lblMute}</p>
            <p className={rowDescClass}>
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
      </section>

      {/* Danger Zone */}
      {canManage && (
        <section className="flex flex-col gap-3">
          <h2 className="text-title-md text-light-error dark:text-dark-error">
            {t.secDanger}
          </h2>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-error-container dark:border-dark-error-container rounded-xl p-4 flex flex-col gap-4">
            <div className={rowClass}>
              <div className="flex-1">
                <p className={rowTitleClass}>{t.btnArchive}</p>
                <p className={rowDescClass}>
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
                  className="inline-flex items-center justify-center h-10 sm:h-9 w-full sm:w-auto bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 rounded-lg text-label-lg font-medium transition-colors duration-150 hover:bg-light-error hover:text-light-on-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error cursor-pointer shrink-0"
                >
                  {settings.workspaceArchived ? 'Unarchive workspace' : t.btnArchive}
                </button>
              ) : (
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmArchive(false)}
                    className="h-10 sm:h-9 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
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
                    className="h-10 sm:h-9 px-4 rounded-lg bg-light-error text-light-on-error text-label-md cursor-pointer"
                  >
                    Confirm archive
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1">
                <p className={rowTitleClass}>Reset sample sprint data</p>
                <p className={rowDescClass}>
                  Restore initial Sprint 24 tasks, Sprint 25 commitments, and workspace defaults.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setCapacityInput('40 pts');
                }}
                className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-3 w-full sm:w-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer shrink-0"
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