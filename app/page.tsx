'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WorkspaceProvider, useWorkspace } from '@/components/WorkspaceContext';
import { AuthGate } from '@/components/AuthGate';
import { OnboardingGate } from '@/components/OnboardingGate';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { ActiveSprintView } from '@/components/ActiveSprintView';
import { BacklogGroomingView } from '@/components/BacklogGroomingView';
import { SprintPlanningView } from '@/components/SprintPlanningView';
import { TeamView } from '@/components/TeamView';
import { SettingsView } from '@/components/SettingsView';
import { TaskDetailDrawer } from '@/components/TaskDetailDrawer';
import { NewTaskModal } from '@/components/NewTaskModal';

function WorkspaceShell() {
  const { activeView, toastMessage } = useWorkspace();

  const renderActiveView = () => {
    switch (activeView) {
      case 'active-sprint':
        return <ActiveSprintView />;
      case 'backlog':
        return <BacklogGroomingView />;
      case 'roadmap':
        return <SprintPlanningView />;
      case 'team':
        return <TeamView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col"
          >
            {renderActiveView()}
          </motion.div>
        </AnimatePresence>

        <MobileNav />
      </div>

      <TaskDetailDrawer />
      <NewTaskModal />

      {/* Subtle Action Feedback Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-16 lg:bottom-6 end-4 lg:end-6 z-50 bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function HomePage() {
  return (
    <WorkspaceProvider>
      <AuthGate>
        <OnboardingGate>
          <WorkspaceShell />
        </OnboardingGate>
      </AuthGate>
    </WorkspaceProvider>
  );
}
