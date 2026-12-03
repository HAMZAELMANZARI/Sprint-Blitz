export type TaskStatusDb = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';
export type TaskSignalDb = 'none' | 'urgent' | 'bug' | 'verified' | 'ready';
export type SprintStatusDb = 'planned' | 'active' | 'completed' | 'archived';
export type MembershipRoleDb = 'owner' | 'admin' | 'member' | 'viewer';
export type MemberStatusDb = 'active' | 'invited' | 'inactive';
export type OnboardingRoleDb = 'owner' | 'member';
export type OnboardingStatusDb = 'pending' | 'role_selected' | 'completed';
export type TaskPriorityDb = 'P0' | 'P1' | 'P2' | 'P3';
export type TaskSourceDb = 'manual' | 'upload' | 'ai';
export type PlanDraftStatusDb = 'draft' | 'approved' | 'discarded';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Timestamps = {
  created_at: string;
  updated_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          initials: string | null;
          avatar_url: string | null;
          onboarding_role: OnboardingRoleDb | null;
          onboarding_status: OnboardingStatusDb;
        } & Timestamps;
        Insert: {
          id: string;
          display_name: string;
          initials?: string | null;
          avatar_url?: string | null;
          onboarding_role?: OnboardingRoleDb | null;
          onboarding_status?: OnboardingStatusDb;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          initials?: string | null;
          avatar_url?: string | null;
          onboarding_role?: OnboardingRoleDb | null;
          onboarding_status?: OnboardingStatusDb;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          owner_id: string | null;
          default_capacity_pts: number;
          sprint_duration_weeks: number;
          require_estimate_before_commit: boolean;
          auto_archive_completed: boolean;
          daily_standup_digest: boolean;
          urgent_blocker_alerts: boolean;
          mute_unassigned_backlog: boolean;
          task_key_counter: number;
          archived_at: string | null;
          created_by: string | null;
          setup_completed: boolean;
          onboarding_completed_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          owner_id?: string | null;
          default_capacity_pts?: number;
          sprint_duration_weeks?: number;
          require_estimate_before_commit?: boolean;
          auto_archive_completed?: boolean;
          daily_standup_digest?: boolean;
          urgent_blocker_alerts?: boolean;
          mute_unassigned_backlog?: boolean;
          task_key_counter?: number;
          archived_at?: string | null;
          created_by?: string | null;
          setup_completed?: boolean;
          onboarding_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          owner_id?: string | null;
          default_capacity_pts?: number;
          sprint_duration_weeks?: number;
          require_estimate_before_commit?: boolean;
          auto_archive_completed?: boolean;
          daily_standup_digest?: boolean;
          urgent_blocker_alerts?: boolean;
          mute_unassigned_backlog?: boolean;
          task_key_counter?: number;
          archived_at?: string | null;
          setup_completed?: boolean;
          onboarding_completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string | null;
          display_name: string;
          initials: string;
          job_title: string | null;
          access_role: MembershipRoleDb;
          capacity_pts: number;
          avatar_url: string | null;
          avatar_variant: string;
          status: MemberStatusDb;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          user_id?: string | null;
          display_name: string;
          initials: string;
          job_title?: string | null;
          access_role?: MembershipRoleDb;
          capacity_pts?: number;
          avatar_url?: string | null;
          avatar_variant?: string;
          status?: MemberStatusDb;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string | null;
          display_name?: string;
          initials?: string;
          job_title?: string | null;
          access_role?: MembershipRoleDb;
          capacity_pts?: number;
          avatar_url?: string | null;
          avatar_variant?: string;
          status?: MemberStatusDb;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_join_codes: {
        Row: {
          workspace_id: string;
          code_hash: string;
          code_display: string;
          created_by: string | null;
        } & Timestamps;
        Insert: {
          workspace_id: string;
          code_hash: string;
          code_display: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          code_hash?: string;
          code_display?: string;
          created_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      sprints: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          sequence: number;
          goal: string | null;
          status: SprintStatusDb;
          starts_on: string | null;
          ends_on: string | null;
          capacity_pts: number | null;
          started_at: string | null;
          completed_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          sequence: number;
          goal?: string | null;
          status?: SprintStatusDb;
          starts_on?: string | null;
          ends_on?: string | null;
          capacity_pts?: number | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          sequence?: number;
          goal?: string | null;
          status?: SprintStatusDb;
          starts_on?: string | null;
          ends_on?: string | null;
          capacity_pts?: number | null;
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          workspace_id: string;
          sprint_id: string | null;
          task_key: string;
          title: string;
          description: string;
          status: TaskStatusDb;
          signal: TaskSignalDb;
          assignee_member_id: string | null;
          estimate_pts: number | null;
          position: number;
          created_by: string | null;
          archived_at: string | null;
          priority: TaskPriorityDb;
          due_date: string | null;
          source: TaskSourceDb;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          sprint_id?: string | null;
          task_key: string;
          title: string;
          description?: string;
          status?: TaskStatusDb;
          signal?: TaskSignalDb;
          assignee_member_id?: string | null;
          estimate_pts?: number | null;
          position?: number;
          created_by?: string | null;
          archived_at?: string | null;
          priority?: TaskPriorityDb;
          due_date?: string | null;
          source?: TaskSourceDb;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          sprint_id?: string | null;
          task_key?: string;
          title?: string;
          description?: string;
          status?: TaskStatusDb;
          signal?: TaskSignalDb;
          assignee_member_id?: string | null;
          estimate_pts?: number | null;
          position?: number;
          archived_at?: string | null;
          priority?: TaskPriorityDb;
          due_date?: string | null;
          source?: TaskSourceDb;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_checklist_items: {
        Row: {
          id: string;
          workspace_id: string;
          task_id: string;
          text: string;
          done: boolean;
          position: number;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          task_id: string;
          text: string;
          done?: boolean;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          text?: string;
          done?: boolean;
          position?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_comments: {
        Row: {
          id: string;
          workspace_id: string;
          task_id: string;
          author_member_id: string | null;
          body: string;
          edited: boolean;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          task_id: string;
          author_member_id?: string | null;
          body: string;
          edited?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          edited?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_activity_log: {
        Row: {
          id: string;
          workspace_id: string;
          task_id: string | null;
          actor_member_id: string | null;
          action: string;
          from_value: unknown;
          to_value: unknown;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          task_id?: string | null;
          actor_member_id?: string | null;
          action: string;
          from_value?: unknown;
          to_value?: unknown;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      task_attachments: {
        Row: {
          id: string;
          workspace_id: string;
          task_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string | null;
          size_bytes: number | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          task_id: string;
          storage_path: string;
          file_name: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Update: {
          storage_path?: string;
          file_name?: string;
          mime_type?: string | null;
          size_bytes?: number | null;
        };
        Relationships: [];
      };
      generated_plan_drafts: {
        Row: {
          id: string;
          workspace_id: string;
          created_by: string | null;
          source_type: 'upload' | 'manual';
          input_summary: Json;
          draft: Json;
          status: PlanDraftStatusDb;
          approved_at: string | null;
          approved_by: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          workspace_id: string;
          created_by?: string | null;
          source_type: 'upload' | 'manual';
          input_summary?: Json;
          draft: Json;
          status?: PlanDraftStatusDb;
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          input_summary?: Json;
          draft?: Json;
          status?: PlanDraftStatusDb;
          approved_at?: string | null;
          approved_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      join_attempts: {
        Row: {
          id: string;
          user_id: string | null;
          ip_hash: string | null;
          workspace_hint: string | null;
          success: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          ip_hash?: string | null;
          workspace_hint?: string | null;
          success?: boolean;
          created_at?: string;
        };
        Update: {
          success?: boolean;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_workspace: {
        Args: { p_name: string; p_slug: string };
        Returns: string;
      };
      create_workspace_for_owner: {
        Args: { p_name: string; p_description?: string | null };
        Returns: Json;
      };
      next_task_key: {
        Args: { p_workspace: string };
        Returns: string;
      };
      is_workspace_member: {
        Args: { p_workspace: string };
        Returns: boolean;
      };
      has_workspace_role: {
        Args: { p_workspace: string; p_roles: MembershipRoleDb[] };
        Returns: boolean;
      };
      current_member_id: {
        Args: { p_workspace: string };
        Returns: string | null;
      };
      is_workspace_owner: {
        Args: { p_workspace: string };
        Returns: boolean;
      };
      is_workspace_owner_or_admin: {
        Args: { p_workspace: string };
        Returns: boolean;
      };
      is_assigned_task: {
        Args: { p_task: string };
        Returns: boolean;
      };
      generate_workspace_join_code: {
        Args: { p_workspace: string };
        Returns: string;
      };
      rotate_workspace_join_code: {
        Args: { p_workspace: string };
        Returns: string;
      };
      get_workspace_join_code: {
        Args: { p_workspace: string };
        Returns: string;
      };
      join_workspace_with_code: {
        Args: { p_workspace_name: string; p_code: string; p_job_title?: string | null };
        Returns: string;
      };
      set_workspace_join_code: {
        Args: { p_workspace: string; p_code: string };
        Returns: string;
      };
      transfer_workspace_ownership: {
        Args: { p_workspace: string; p_member: string };
        Returns: undefined;
      };
      complete_owner_onboarding: {
        Args: { p_workspace: string };
        Returns: undefined;
      };
      approve_plan: {
        Args: { p_draft_id: string; p_tasks: Json };
        Returns: number;
      };
      discard_plan: {
        Args: { p_draft_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      task_status: TaskStatusDb;
      task_signal: TaskSignalDb;
      sprint_status: SprintStatusDb;
      membership_role: MembershipRoleDb;
      member_status: MemberStatusDb;
      onboarding_role: OnboardingRoleDb;
      onboarding_status: OnboardingStatusDb;
      task_priority: TaskPriorityDb;
      task_source: TaskSourceDb;
      plan_draft_status: PlanDraftStatusDb;
    };
  };
}
