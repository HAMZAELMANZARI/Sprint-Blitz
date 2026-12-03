'use client';

/* eslint-disable react-hooks/set-state-in-effect -- hydrate theme/lang/workspace from localStorage and Supabase on mount */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  FilterState,
  Language,
  MemberId,
  NavView,
  OnboardingRole,
  SprintBucket,
  TaskItem,
  TaskSignal,
  TaskStatus,
  TeamMember,
  ViewMode,
  WorkspaceRole,
  WorkspaceSettings,
} from '@/lib/types';
import { INITIAL_SETTINGS, INITIAL_TASKS, TEAM_MEMBERS } from '@/lib/seed-data';
import { TRANSLATIONS, type TranslationDict } from '@/lib/i18n';
import type { Database } from '@/types/database';
import { getSupabaseEnv } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import {
  fetchWorkspaceSnapshot,
  findMembershipForUser,
  insertChecklistRow,
  insertCommentRow,
  insertTaskRow,
  persistChecklistItem,
  persistTaskUpdate,
  persistWorkspaceSettings,
  replaceWorkspaceTasks,
  sprintIdResolver,
  taskPatchToDb,
  type WorkspaceSnapshot,
} from '@/lib/data/workspace-repository';
import type { DistributedPlanTask } from '@/lib/plan';
import { signalToDb, statusToDb, type SprintInfo } from '@/lib/mappers';
import {
  parseStoredSettings,
  parseStoredTasks,
  sanitizeSettings,
} from '@/lib/validation';

interface NewTaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  signal: TaskSignal;
  sprint: SprintBucket;
  assigneeId: MemberId;
  estimatePts: number | null;
}

export type OnboardingState = 'loading' | 'path' | 'owner-setup' | 'member-join' | 'ready';

export interface UploadPlanResult {
  draftId: string;
  fileName: string;
  taskCount: number;
  tasks: DistributedPlanTask[];
}

export interface CreateOwnerResult {
  workspaceId: string;
  workspaceName: string;
  joinCode: string | null;
  resumed?: boolean;
}

type AuthStatus = 'disabled' | 'loading' | 'signed-out' | 'signed-in';
type Backend = 'local' | 'supabase';

interface WorkspaceContextValue {
  tasks: TaskItem[];
  members: TeamMember[];
  settings: WorkspaceSettings;
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationDict;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  filterOpen: boolean;
  setFilterOpen: React.Dispatch<React.SetStateAction<boolean>>;
  focusMode: boolean;
  toggleFocusMode: () => void;
  boardState: 'normal' | 'loading' | 'empty';
  setBoardState: (state: 'normal' | 'loading' | 'empty') => void;
  backlogTab: 'all' | 'ready' | 'unestimated';
  setBacklogTab: (tab: 'all' | 'ready' | 'unestimated') => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  isNewTaskOpen: boolean;
  setIsNewTaskOpen: (open: boolean) => void;
  nextTaskKey: string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  moveTaskStatus: (taskId: string, status: TaskStatus) => void;
  assignTaskSprint: (taskId: string, sprint: SprintBucket) => void;
  updateTask: (taskId: string, patch: Partial<TaskItem>) => void;
  createTask: (input: NewTaskInput) => Promise<TaskItem>;
  toggleChecklistItem: (taskId: string, itemId: string) => void;
  addChecklistItem: (taskId: string, text: string) => void;
  addComment: (taskId: string, body: string) => void;
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  resetDemoData: () => void;
  backend: Backend;
  authStatus: AuthStatus;
  authEmail: string | null;
  authError: string | null;
  isSyncing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  onboardingState: OnboardingState;
  onboardingRole: OnboardingRole | null;
  onboardingSuccess: boolean;
  beginOnboardingSuccess: () => void;
  dismissOnboardingSuccess: () => void;
  onboardingError: string | null;
  workspaceName: string | null;
  setupCompleted: boolean;
  joinCode: string | null;
  currentRole: WorkspaceRole | null;
  currentMemberId: string | null;
  canManage: boolean;
  canCompleteTask: (taskId: string) => boolean;
  createOwnerWorkspace: (teamName: string, description?: string) => Promise<CreateOwnerResult>;
  joinWorkspace: (teamName: string, code: string, jobTitle?: string) => Promise<void>;
  finishOwnerSetup: () => Promise<void>;
  uploadPlan: (file: File) => Promise<UploadPlanResult>;
  approvePlan: (draftId: string, tasks: DistributedPlanTask[]) => Promise<void>;
  discardPlan: (draftId: string) => Promise<void>;
  regenerateJoinCode: () => Promise<string>;
  removeMember: (memberId: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_TASKS_KEY = 'sb_tasks_v1';
const STORAGE_SETTINGS_KEY = 'sb_settings_v1';
const STORAGE_THEME_KEY = 'sb_theme';
const STORAGE_LANG_KEY = 'sb_lang';
const STORAGE_SIDEBAR_KEY = 'sb_collapsed';
const STORAGE_FOCUS_KEY = 'sb_focus';

const LOCAL_SPRINTS: SprintInfo[] = [
  { id: 'sprint-24', sequence: 24, name: 'Sprint 24: Core Updates', status: 'active', goal: null },
  { id: 'sprint-25', sequence: 25, name: 'Sprint 25: Upcoming', status: 'planned', goal: null },
];

function buildSeedSource() {
  const storedTasks = parseStoredTasks(localStorage.getItem(STORAGE_TASKS_KEY));
  const storedSettings = parseStoredSettings(localStorage.getItem(STORAGE_SETTINGS_KEY));
  return {
    tasks: storedTasks.length > 0 ? storedTasks : INITIAL_TASKS,
    settings: { ...INITIAL_SETTINGS, ...storedSettings },
    seedMembers: TEAM_MEMBERS,
    imported: storedTasks.length > 0 || Object.keys(storedSettings).length > 0,
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [backend] = useState<Backend>(() => (getSupabaseEnv().configured ? 'supabase' : 'local'));
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [members, setMembers] = useState<TeamMember[]>(TEAM_MEMBERS);
  const [sprints, setSprints] = useState<SprintInfo[]>(LOCAL_SPRINTS);
  const [settings, setSettings] = useState<WorkspaceSettings>(INITIAL_SETTINGS);
  const [activeView, setActiveView] = useState<NavView>('active-sprint');
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      return 'dark';
    }
    return 'light';
  });
  const [lang, setLangState] = useState<Language>('en');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => typeof window !== 'undefined' && localStorage.getItem(STORAGE_SIDEBAR_KEY) === '1');
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    signal: 'all',
    assigneeId: 'all',
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(() => typeof window !== 'undefined' && localStorage.getItem(STORAGE_FOCUS_KEY) === '1');
  const toggleFocusMode = useCallback(() => setFocusMode((prev) => {
    const next = !prev;
    try { localStorage.setItem(STORAGE_FOCUS_KEY, next ? '1' : '0'); } catch {}
    return next;
  }), []);
  const [boardState, setBoardState] = useState<'normal' | 'loading' | 'empty'>('normal');
  const [backlogTab, setBacklogTab] = useState<'all' | 'ready' | 'unestimated'>('all');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatus>(
    backend === 'supabase' ? 'loading' : 'disabled'
  );
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [onboardingState, setOnboardingState] = useState<OnboardingState>(
    backend === 'supabase' ? 'loading' : 'ready'
  );
  const [onboardingRole, setOnboardingRole] = useState<OnboardingRole | null>(
    backend === 'local' ? 'owner' : null
  );
  const [onboardingSuccess, setOnboardingSuccess] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState<string | null>(
    backend === 'local' ? 'Sprint Blitz' : null
  );
  const [setupCompleted, setSetupCompleted] = useState(backend === 'local');
  const [taskKeyCounter, setTaskKeyCounter] = useState(131);
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<WorkspaceRole | null>(
    backend === 'local' ? 'owner' : null
  );
  const [currentMemberId, setCurrentMemberId] = useState<string | null>(
    backend === 'local' ? 'sj' : null
  );

  const supabaseRef = useRef<SupabaseClient<Database> | null>(null);
  const workspaceIdRef = useRef<string | null>(null);
  const currentMemberIdRef = useRef<string | null>(null);
  const tasksRef = useRef(tasks);
  const membersRef = useRef(members);
  const sprintsRef = useRef(sprints);
  const settingsRef = useRef(settings);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);
  useEffect(() => {
    membersRef.current = members;
  }, [members]);
  useEffect(() => {
    sprintsRef.current = sprints;
  }, [sprints]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const canManage = currentRole === 'owner' || currentRole === 'admin';

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const applySnapshot = useCallback((snapshot: WorkspaceSnapshot) => {
    setTasks(snapshot.tasks);
    setMembers(snapshot.members.length > 0 ? snapshot.members : TEAM_MEMBERS);
    setSprints(snapshot.sprints.length > 0 ? snapshot.sprints : LOCAL_SPRINTS);
    setSettings(snapshot.settings);
    setWorkspaceName(snapshot.workspaceName);
    setSetupCompleted(snapshot.setupCompleted);
    setTaskKeyCounter(snapshot.taskKeyCounter);
  }, []);

  const refreshCloud = useCallback(async () => {
    const supabase = supabaseRef.current;
    const workspaceId = workspaceIdRef.current;
    if (!supabase || !workspaceId) return;
    try {
      applySnapshot(await fetchWorkspaceSnapshot(supabase, workspaceId));
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to refresh workspace.');
    }
  }, [applySnapshot, showToast]);

  const loadCloudWorkspace = useCallback(
    async (supabase: SupabaseClient<Database>, userId: string) => {
      setIsSyncing(true);
      setOnboardingError(null);
      try {
        const membership = await findMembershipForUser(supabase, userId);

        if (!membership) {
          // No project yet → the user must choose create or join. This is NOT a
          // role selection: nothing is persisted and no permissions are granted.
          workspaceIdRef.current = null;
          currentMemberIdRef.current = null;
          setCurrentMemberId(null);
          setCurrentRole(null);
          setOnboardingRole(null);
          setJoinCode(null);
          setWorkspaceName(null);
          setSetupCompleted(false);
          setOnboardingState('path');
          setAuthStatus('signed-in');
          setAuthError(null);
          return;
        }

        workspaceIdRef.current = membership.workspaceId;
        currentMemberIdRef.current = membership.memberId;
        setCurrentMemberId(membership.memberId);

        // Permissions are derived server-side from workspaces.owner_id.
        const derivedRole: OnboardingRole = membership.isOwner ? 'owner' : 'member';
        setCurrentRole(derivedRole);
        setOnboardingRole(derivedRole);

        const snapshot = await fetchWorkspaceSnapshot(supabase, membership.workspaceId);
        applySnapshot(snapshot);
        setSetupCompleted(snapshot.setupCompleted);

        if (membership.isOwner && !snapshot.setupCompleted) {
          const { data: code } = await supabase.rpc('get_workspace_join_code', {
            p_workspace: membership.workspaceId,
          });
          if (code) setJoinCode(code);
          setOnboardingState('owner-setup');
        } else {
          setOnboardingState('ready');
        }

        setAuthStatus('signed-in');
        setAuthError(null);
      } catch (error) {
        setOnboardingError(error instanceof Error ? error.message : 'Failed to load workspace.');
        throw error;
      } finally {
        setIsSyncing(false);
        setHydrated(true);
      }
    },
    [applySnapshot]
  );

  // Theme, language, and (local mode) task/settings hydration.
  useEffect(() => {
    let active = true;

    try {
      const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
      if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        setTheme('dark');
        document.documentElement.classList.add('dark');
      } else {
        setTheme('light');
        document.documentElement.classList.remove('dark');
      }

      const savedLang = localStorage.getItem(STORAGE_LANG_KEY) as Language | null;
      if (savedLang && TRANSLATIONS[savedLang]) {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
        document.documentElement.dir = TRANSLATIONS[savedLang].dir;
      }
    } catch {
      // Ignore storage errors
    }

    if (backend === 'local') {
      try {
        const savedTasks = localStorage.getItem(STORAGE_TASKS_KEY);
        const validTasks = parseStoredTasks(savedTasks);
        if (validTasks.length > 0) setTasks(validTasks);

        const parsedSettings = sanitizeSettings(
          JSON.parse(localStorage.getItem(STORAGE_SETTINGS_KEY) ?? 'null')
        );
        if (Object.keys(parsedSettings).length > 0) {
          setSettings((prev) => ({ ...prev, ...parsedSettings }));
        }
      } catch {
        // Ignore storage errors
      }
      setHydrated(true);
      return () => {
        active = false;
      };
    }

    const supabase = createClient();
    supabaseRef.current = supabase;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (!data.user) {
          setAuthStatus('signed-out');
          setHydrated(true);
          return;
        }
        setAuthEmail(data.user.email ?? data.user.id);
        return loadCloudWorkspace(supabase, data.user.id);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(error instanceof Error ? error.message : 'Failed to load workspace.');
        setAuthStatus('signed-out');
        setHydrated(true);
      });

    return () => {
      active = false;
    };
  }, [backend, loadCloudWorkspace]);

  // Local mode persistence only; Supabase is the source of truth in cloud mode.
  useEffect(() => {
    if (!hydrated || backend !== 'local') return;
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage errors
    }
  }, [tasks, hydrated, backend]);

  useEffect(() => {
    if (!hydrated || backend !== 'local') return;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings, hydrated, backend]);

  // Realtime: refetch the workspace snapshot on any relevant change.
  useEffect(() => {
    const supabase = supabaseRef.current;
    const workspaceId = workspaceIdRef.current;
    if (authStatus !== 'signed-in' || !supabase || !workspaceId) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void refreshCloud();
      }, 250);
    };

    const channel = supabase
      .channel(`workspace:${workspaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `workspace_id=eq.${workspaceId}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_checklist_items',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'task_comments',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [authStatus, refreshCloud]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem(STORAGE_THEME_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    const dict = TRANSLATIONS[nextLang] || TRANSLATIONS.en;
    document.documentElement.lang = nextLang;
    document.documentElement.dir = dict.dir;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(STORAGE_SIDEBAR_KEY, next ? '1' : '0'); } catch {}
      return next;
    });
  }, []);

  const nextTaskKey = useMemo(() => {
    let maxNum = taskKeyCounter;
    for (const task of tasks) {
      const match = task.key.match(/SB-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!Number.isNaN(num) && num > maxNum) maxNum = num;
      }
    }
    return `SB-${maxNum + 1}`;
  }, [tasks, taskKeyCounter]);

  const handlePersistError = useCallback(
    (error: unknown) => {
      showToast(error instanceof Error ? error.message : 'Could not save change.');
      void refreshCloud();
    },
    [refreshCloud, showToast]
  );

  const moveTaskStatus = useCallback(
    (taskId: string, status: TaskStatus) => {
      const current = tasksRef.current.find((task) => task.id === taskId);
      if (!current) return;

      if (!canManage) {
        if (current.assigneeId !== currentMemberIdRef.current) {
          showToast('Team members can only update tasks assigned to them.');
          return;
        }
        if (status !== 'done') {
          showToast('Team members can only mark assigned tasks as done.');
          return;
        }
      }

      const nextSignal: TaskSignal =
        canManage && status === 'done' && current.signal === 'none'
          ? 'verified'
          : current.signal;

      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, status, signal: nextSignal } : task))
      );

      const supabase = supabaseRef.current;
      if (!supabase) return;
      persistTaskUpdate(supabase, taskId, {
        status: statusToDb(status),
        ...(canManage && nextSignal !== current.signal ? { signal: signalToDb(nextSignal) } : {}),
      }).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const assignTaskSprint = useCallback(
    (taskId: string, sprint: SprintBucket) => {
      if (!canManage) {
        showToast('Only the project owner can move tasks between sprints.');
        return;
      }
      const resolve = sprintIdResolver(sprintsRef.current);
      const nextSprintId = sprint === 'unscheduled' ? null : resolve(sprint);
      const nextStatus: TaskStatus = sprint === 'unscheduled' ? 'backlog' : 'todo';

      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId) return task;
          if (sprint === 'sprint-25' && settingsRef.current.requireEstimateBeforeCommit && task.estimatePts === null) {
            return task;
          }
          return { ...task, sprint, status: nextStatus };
        })
      );

      const task = tasksRef.current.find((item) => item.id === taskId);
      if (task && sprint === 'sprint-25' && settingsRef.current.requireEstimateBeforeCommit && task.estimatePts === null) {
        return;
      }

      const supabase = supabaseRef.current;
      if (!supabase) return;
      persistTaskUpdate(supabase, taskId, {
        sprint_id: nextSprintId,
        status: statusToDb(nextStatus),
      }).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<TaskItem>) => {
      if (!canManage) {
        showToast('Only the project owner can edit task details.');
        return;
      }
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, ...patch } : task))
      );

      const supabase = supabaseRef.current;
      if (!supabase) return;
      const dbPatch = taskPatchToDb(patch, sprintIdResolver(sprintsRef.current));
      persistTaskUpdate(supabase, taskId, dbPatch).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const createTask = useCallback(
    async (input: NewTaskInput): Promise<TaskItem> => {
      if (!canManage) {
        throw new Error('Only the project owner can create tasks.');
      }

      const supabase = supabaseRef.current;
      const workspaceId = workspaceIdRef.current;
      let newKey = nextTaskKey;

      if (supabase && workspaceId) {
        const { data, error } = await supabase.rpc('next_task_key', { p_workspace: workspaceId });
        if (error || !data) {
          const failure = new Error('Could not allocate a task key. Please try again.');
          handlePersistError(error ?? failure);
          throw failure;
        }
        newKey = data;
        const numeric = Number.parseInt(data.replace('SB-', ''), 10);
        if (Number.isFinite(numeric)) setTaskKeyCounter(numeric);
      }

      const isCloud = Boolean(supabase);
      const newTask: TaskItem = {
        id: isCloud ? crypto.randomUUID() : newKey.toLowerCase(),
        key: newKey,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        signal: input.signal,
        sprint: input.sprint,
        assigneeId: input.assigneeId,
        estimatePts: input.estimatePts,
        priority: 'P2',
        dueDate: null,
        source: 'manual',
        checklist: [],
        comments: [],
        commentCount: 0,
      };
      setTasks((prev) => [newTask, ...prev]);

      if (supabase && workspaceId) {
        insertTaskRow(supabase, {
          id: newTask.id,
          workspace_id: workspaceId,
          task_key: newTask.key,
          title: newTask.title,
          description: newTask.description,
          status: statusToDb(newTask.status),
          signal: signalToDb(newTask.signal),
          sprint_id: newTask.sprint === 'unscheduled' ? null : sprintIdResolver(sprintsRef.current)(newTask.sprint),
          assignee_member_id: newTask.assigneeId === 'unassigned' ? null : newTask.assigneeId,
          estimate_pts: newTask.estimatePts,
        }).catch((error: unknown) => {
          setTasks((prev) => prev.filter((task) => task.id !== newTask.id));
          handlePersistError(error);
        });
      }

      return newTask;
    },
    [canManage, handlePersistError, nextTaskKey]
  );

  const toggleChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      if (!canManage) {
        showToast('Team members have view-only access to checklists.');
        return;
      }
      const task = tasksRef.current.find((item) => item.id === taskId);
      const item = task?.checklist.find((entry) => entry.id === itemId);
      const nextDone = !item?.done;

      setTasks((prev) =>
        prev.map((entry) => {
          if (entry.id !== taskId) return entry;
          return {
            ...entry,
            checklist: entry.checklist.map((listItem) =>
              listItem.id === itemId ? { ...listItem, done: nextDone } : listItem
            ),
          };
        })
      );

      const supabase = supabaseRef.current;
      if (!supabase) return;
      persistChecklistItem(supabase, itemId, { done: nextDone }).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const addChecklistItem = useCallback(
    (taskId: string, text: string) => {
      if (!canManage) {
        showToast('Team members have view-only access to checklists.');
        return;
      }
      const trimmed = text.trim();
      if (!trimmed) return;
      const itemId = crypto.randomUUID();
      const task = tasksRef.current.find((entry) => entry.id === taskId);
      const position = task?.checklist.length ?? 0;

      setTasks((prev) =>
        prev.map((entry) => {
          if (entry.id !== taskId) return entry;
          return {
            ...entry,
            checklist: [...entry.checklist, { id: itemId, text: trimmed, done: false }],
          };
        })
      );

      const supabase = supabaseRef.current;
      const workspaceId = workspaceIdRef.current;
      if (!supabase || !workspaceId) return;
      insertChecklistRow(supabase, {
        id: itemId,
        workspace_id: workspaceId,
        task_id: taskId,
        text: trimmed,
        done: false,
        position,
      }).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const addComment = useCallback(
    (taskId: string, body: string) => {
      if (!canManage) {
        showToast('Team members have view-only access to comments.');
        return;
      }
      const trimmed = body.trim();
      if (!trimmed) return;

      const currentMember =
        membersRef.current.find((member) => member.id === currentMemberIdRef.current) ??
        membersRef.current[0];
      if (!currentMember) return;

      const commentId = crypto.randomUUID();
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId) return task;
          return {
            ...task,
            comments: [
              ...task.comments,
              {
                id: commentId,
                authorId: currentMember.id,
                authorName: currentMember.name,
                authorInitials: currentMember.initials,
                timestamp: 'Just now',
                body: trimmed,
              },
            ],
            commentCount: task.commentCount + 1,
          };
        })
      );

      const supabase = supabaseRef.current;
      const workspaceId = workspaceIdRef.current;
      if (!supabase || !workspaceId) return;
      insertCommentRow(supabase, {
        id: commentId,
        workspace_id: workspaceId,
        task_id: taskId,
        author_member_id: currentMember.id === 'unassigned' ? null : currentMember.id,
        body: trimmed,
      }).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      if (!canManage) {
        showToast('Only the project owner can change workspace settings.');
        return;
      }
      setSettings((prev) => ({ ...prev, ...patch }));

      const supabase = supabaseRef.current;
      const workspaceId = workspaceIdRef.current;
      if (!supabase || !workspaceId) return;

      const tasksToRun: Promise<void>[] = [];

      if (patch.sprint25Goal !== undefined || patch.sprint25Started !== undefined) {
        const sprintsForUpdate = sprintsRef.current;
        const sprint25 = sprintsForUpdate.find((sprint) => sprint.sequence === 25);
        if (sprint25) {
          const sprintPatch: Database['public']['Tables']['sprints']['Update'] = {};
          if (patch.sprint25Goal !== undefined) sprintPatch.goal = patch.sprint25Goal;
          if (patch.sprint25Started !== undefined) {
            sprintPatch.status = patch.sprint25Started ? 'active' : 'planned';
            sprintPatch.started_at = patch.sprint25Started ? new Date().toISOString() : null;
          }
          tasksToRun.push(
            (async () => {
              const { error } = await supabase
                .from('sprints')
                .update(sprintPatch)
                .eq('id', sprint25.id);
              if (error) throw new Error(`update sprint: ${error.message}`);
            })()
          );
        }
      }

      tasksToRun.push(persistWorkspaceSettings(supabase, workspaceId, patch));

      Promise.all(tasksToRun).catch(handlePersistError);
    },
    [canManage, handlePersistError, showToast]
  );

  const resetDemoData = useCallback(() => {
    if (!canManage) {
      showToast('Only the project owner can reset workspace data.');
      return;
    }
    setSettings(INITIAL_SETTINGS);

    const supabase = supabaseRef.current;
    const workspaceId = workspaceIdRef.current;
    if (supabase && workspaceId) {
      setIsSyncing(true);
      replaceWorkspaceTasks(supabase, workspaceId, {
        tasks: INITIAL_TASKS,
        settings: INITIAL_SETTINGS,
        seedMembers: TEAM_MEMBERS,
      })
        .then(() => refreshCloud())
        .catch(handlePersistError)
        .finally(() => setIsSyncing(false));
      showToast('Workspace reset to default Sprint 24 & Sprint 25 data.');
      return;
    }

    setTasks(INITIAL_TASKS);
    try {
      localStorage.removeItem(STORAGE_TASKS_KEY);
      localStorage.removeItem(STORAGE_SETTINGS_KEY);
    } catch {
      // Ignore
    }
    showToast('Workspace reset to default Sprint 24 & Sprint 25 data.');
  }, [canManage, handlePersistError, refreshCloud, showToast]);

  const createOwnerWorkspace = useCallback(
    async (teamName: string, description?: string): Promise<CreateOwnerResult> => {
      setOnboardingError(null);
      setIsSyncing(true);
      try {
        const response = await fetch('/api/onboarding/owner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teamName, description }),
        });
        const payload = (await response.json().catch(() => ({}))) as Partial<CreateOwnerResult> & {
          error?: string;
        };
        if (!response.ok || !payload.workspaceId) {
          throw new Error(payload.error ?? 'Could not create your workspace.');
        }

        setJoinCode(payload.joinCode ?? null);
        if (payload.workspaceName) setWorkspaceName(payload.workspaceName);
        setSetupCompleted(false);
        setCurrentRole('owner');
        setOnboardingRole('owner');

        const supabase = supabaseRef.current;
        if (!supabase) throw new Error('Supabase is not configured.');
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Please sign in again.');

        // Ownership is recorded server-side by create_workspace_for_owner; reload
        // the authoritative snapshot rather than trusting the response.
        await loadCloudWorkspace(supabase, userData.user.id);

        return {
          workspaceId: payload.workspaceId,
          workspaceName: payload.workspaceName ?? teamName,
          joinCode: payload.joinCode ?? null,
          resumed: payload.resumed,
        };
      } catch (error) {
        setOnboardingError(error instanceof Error ? error.message : 'Could not create your workspace.');
        throw error;
      } finally {
        setIsSyncing(false);
      }
    },
    [loadCloudWorkspace]
  );

  const joinWorkspace = useCallback(
    async (teamName: string, code: string, jobTitle?: string) => {
      setOnboardingError(null);
      setIsSyncing(true);
      try {
        const response = await fetch('/api/onboarding/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // jobTitle is descriptive only; no role/access fields are sent.
          body: JSON.stringify({ teamName, code, jobTitle }),
        });
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) throw new Error(payload.error ?? 'Could not join the team.');

        const supabase = supabaseRef.current;
        if (!supabase) throw new Error('Supabase is not configured.');
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Please sign in again.');
        await loadCloudWorkspace(supabase, userData.user.id);
      } catch (error) {
        setOnboardingError(error instanceof Error ? error.message : 'Could not join the team.');
        throw error;
      } finally {
        setIsSyncing(false);
      }
    },
    [loadCloudWorkspace]
  );

  const finishOwnerSetup = useCallback(async () => {
    const workspaceId = workspaceIdRef.current;
    if (!workspaceId) throw new Error('Create your team first.');
    setOnboardingError(null);
    setIsSyncing(true);
    try {
      const response = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not finish setup.');

      const supabase = supabaseRef.current;
      if (supabase) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) await loadCloudWorkspace(supabase, userData.user.id);
      }
    } catch (error) {
      setOnboardingError(error instanceof Error ? error.message : 'Could not finish setup.');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  }, [loadCloudWorkspace]);

  const uploadPlan = useCallback(async (file: File): Promise<UploadPlanResult> => {
    const workspaceId = workspaceIdRef.current;
    if (!workspaceId) throw new Error('Create your team before uploading tasks.');
    setOnboardingError(null);
    setIsSyncing(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch(`/api/workspaces/${workspaceId}/tasks/upload`, {
        method: 'POST',
        body: form,
      });
      const payload = (await response.json().catch(() => ({}))) as UploadPlanResult & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not read the plan.');
      return payload;
    } catch (error) {
      setOnboardingError(error instanceof Error ? error.message : 'Could not read the plan.');
      throw error;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const approvePlan = useCallback(
    async (draftId: string, tasks: DistributedPlanTask[]) => {
      const workspaceId = workspaceIdRef.current;
      if (!workspaceId) throw new Error('Create your team before approving a plan.');
      setOnboardingError(null);
      setIsSyncing(true);
      try {
        const payloadTasks = tasks.map((task) => ({
          title: task.title,
          description: task.description,
          assignee_member_id: task.assigneeMemberId,
          estimate_pts: task.estimatePts,
          priority: task.priority,
          due_date: task.dueDate,
          status: statusToDb(task.status),
          signal: 'none',
        }));
        const response = await fetch(`/api/workspaces/${workspaceId}/plans/${draftId}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tasks: payloadTasks }),
        });
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) throw new Error(payload.error ?? 'Could not create tasks from the plan.');

        const supabase = supabaseRef.current;
        if (supabase) {
          const { data: userData } = await supabase.auth.getUser();
          if (userData.user) await loadCloudWorkspace(supabase, userData.user.id);
        }
      } catch (error) {
        setOnboardingError(
          error instanceof Error ? error.message : 'Could not create tasks from the plan.'
        );
        throw error;
      } finally {
        setIsSyncing(false);
      }
    },
    [loadCloudWorkspace]
  );

  const discardPlan = useCallback(async (draftId: string) => {
    const workspaceId = workspaceIdRef.current;
    if (!workspaceId) return;
    try {
      await fetch(`/api/workspaces/${workspaceId}/plans/${draftId}/discard`, { method: 'POST' });
    } catch {
      // Discarding is best-effort; the owner can retry from the setup screen.
    }
  }, []);

  const regenerateJoinCode = useCallback(async (): Promise<string> => {
    const workspaceId = workspaceIdRef.current;
    if (!workspaceId) throw new Error('No workspace is loaded.');
    const response = await fetch(`/api/workspaces/${workspaceId}/join-code`, { method: 'POST' });
    const payload = (await response.json().catch(() => ({}))) as { code?: string; error?: string };
    if (!response.ok || !payload.code) {
      throw new Error(payload.error ?? 'Could not generate a new team ID.');
    }
    setJoinCode(payload.code);
    return payload.code;
  }, []);

  const removeMember = useCallback(
    async (memberId: string) => {
      if (!canManage) {
        showToast('Only the project owner can remove members.');
        return;
      }
      if (memberId === currentMemberIdRef.current) {
        showToast('You cannot remove yourself from the workspace.');
        return;
      }
      const supabase = supabaseRef.current;
      if (!supabase) return;
      const { error } = await supabase.from('workspace_members').delete().eq('id', memberId);
      if (error) {
        handlePersistError(error);
        return;
      }
      showToast('Member removed.');
      await refreshCloud();
    },
    [canManage, handlePersistError, refreshCloud, showToast]
  );

  const refreshWorkspace = useCallback(async () => {
    const supabase = supabaseRef.current;
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      await loadCloudWorkspace(supabase, userData.user.id);
    }
  }, [loadCloudWorkspace]);

  const canCompleteTask = useCallback(
    (taskId: string): boolean => {
      if (canManage) return true;
      if (currentRole !== 'member') return false;
      const task = tasksRef.current.find((entry) => entry.id === taskId);
      return Boolean(task && task.assigneeId === currentMemberIdRef.current);
    },
    [canManage, currentRole]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      const supabase = supabaseRef.current ?? createClient();
      supabaseRef.current = supabase;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setAuthError(error.message);
        return;
      }
      if (data.user) {
        setAuthEmail(data.user.email ?? data.user.id);
        try {
          await loadCloudWorkspace(supabase, data.user.id);
        } catch (loadError) {
          setAuthStatus('signed-out');
          setAuthError(
            loadError instanceof Error ? loadError.message : 'Failed to load your workspace.'
          );
        }
      }
    },
    [loadCloudWorkspace]
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      const supabase = supabaseRef.current ?? createClient();
      supabaseRef.current = supabase;
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setAuthError(error.message);
        return;
      }
      if (data.session && data.user) {
        setAuthEmail(data.user.email ?? data.user.id);
        try {
          await loadCloudWorkspace(supabase, data.user.id);
        } catch (loadError) {
          setAuthStatus('signed-out');
          setAuthError(
            loadError instanceof Error ? loadError.message : 'Failed to create your workspace.'
          );
        }
      } else {
        setAuthError('Check your email to confirm your account, then sign in.');
      }
    },
    [loadCloudWorkspace]
  );

  const signOut = useCallback(async () => {
    const supabase = supabaseRef.current;
    if (supabase) await supabase.auth.signOut();
    workspaceIdRef.current = null;
    currentMemberIdRef.current = null;
    setAuthStatus('signed-out');
    setAuthEmail(null);
    setTasks(INITIAL_TASKS);
    setMembers(TEAM_MEMBERS);
    setSprints(LOCAL_SPRINTS);
    setSettings(INITIAL_SETTINGS);
    setOnboardingState('path');
    setOnboardingRole(null);
    setOnboardingError(null);
    setWorkspaceName(null);
    setSetupCompleted(false);
    setTaskKeyCounter(131);
    setJoinCode(null);
    setCurrentRole(null);
    setCurrentMemberId(null);
    setOnboardingSuccess(false);
  }, []);

  const beginOnboardingSuccess = useCallback(() => {
    setOnboardingSuccess(true);
  }, []);

  const dismissOnboardingSuccess = useCallback(() => {
    setOnboardingSuccess(false);
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      tasks,
      members,
      settings,
      activeView,
      setActiveView,
      viewMode,
      setViewMode,
      theme,
      toggleTheme,
      lang,
      setLang,
      t: TRANSLATIONS[lang],
      sidebarCollapsed,
      toggleSidebar,
      filters,
      setFilters,
      filterOpen,
      setFilterOpen,
      focusMode,
      toggleFocusMode,
      boardState,
      setBoardState,
      backlogTab,
      setBacklogTab,
      selectedTaskId,
      setSelectedTaskId,
      isNewTaskOpen,
      setIsNewTaskOpen,
      nextTaskKey,
      toastMessage,
      showToast,
      moveTaskStatus,
      assignTaskSprint,
      updateTask,
      createTask,
      toggleChecklistItem,
      addChecklistItem,
      addComment,
      updateSettings,
      resetDemoData,
      backend,
      authStatus,
      authEmail,
      authError,
      isSyncing,
      signIn,
      signUp,
      signOut,
      onboardingState,
      onboardingRole,
      onboardingSuccess,
      beginOnboardingSuccess,
      dismissOnboardingSuccess,
      onboardingError,
      workspaceName,
      setupCompleted,
      joinCode,
      currentRole,
      currentMemberId,
      canManage,
      canCompleteTask,
      createOwnerWorkspace,
      joinWorkspace,
      finishOwnerSetup,
      uploadPlan,
      approvePlan,
      discardPlan,
      regenerateJoinCode,
      removeMember,
      refreshWorkspace,
    }),
    [
      tasks,
      members,
      settings,
      activeView,
      viewMode,
      theme,
      toggleTheme,
      lang,
      setLang,
      sidebarCollapsed,
      toggleSidebar,
      filters,
      filterOpen,
      focusMode,
      toggleFocusMode,
      boardState,
      backlogTab,
      selectedTaskId,
      isNewTaskOpen,
      nextTaskKey,
      toastMessage,
      showToast,
      moveTaskStatus,
      assignTaskSprint,
      updateTask,
      createTask,
      toggleChecklistItem,
      addChecklistItem,
      addComment,
      updateSettings,
      resetDemoData,
      backend,
      authStatus,
      authEmail,
      authError,
      isSyncing,
      signIn,
      signUp,
      signOut,
      onboardingState,
      onboardingRole,
      onboardingSuccess,
      beginOnboardingSuccess,
      dismissOnboardingSuccess,
      onboardingError,
      workspaceName,
      setupCompleted,
      joinCode,
      currentRole,
      currentMemberId,
      canManage,
      canCompleteTask,
      createOwnerWorkspace,
      joinWorkspace,
      finishOwnerSetup,
      uploadPlan,
      approvePlan,
      discardPlan,
      regenerateJoinCode,
      removeMember,
      refreshWorkspace,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
