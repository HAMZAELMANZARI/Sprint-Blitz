import type { SprintBucket, TaskItem } from './types';

export type ProgressBasis = 'points' | 'tasks';

export interface SprintProgressSummary {
  totalTasks: number;
  completedTasks: number;
  totalPoints: number;
  completedPoints: number;
  pointsPercent: number;
  tasksPercent: number;
  effectiveBasis: ProgressBasis;
  percent: number;
}

export function computeSprintProgress(
  tasks: TaskItem[],
  sprint: SprintBucket = 'sprint-24',
  preferredBasis: ProgressBasis = 'points'
): SprintProgressSummary {
  const sprintTasks = tasks.filter((item) => item.sprint === sprint);
  const completedList = sprintTasks.filter((item) => item.status === 'done');

  const totalTasks = sprintTasks.length;
  const completedTasks = completedList.length;

  const totalPoints = sprintTasks.reduce(
    (sum, item) => sum + (item.estimatePts ?? 0),
    0
  );
  const completedPoints = completedList.reduce(
    (sum, item) => sum + (item.estimatePts ?? 0),
    0
  );

  const pointsPercent =
    totalPoints > 0
      ? Math.min(100, Math.round((completedPoints / totalPoints) * 100))
      : 0;
  const tasksPercent =
    totalTasks > 0
      ? Math.min(100, Math.round((completedTasks / totalTasks) * 100))
      : 0;

  const effectiveBasis: ProgressBasis =
    preferredBasis === 'points' && totalPoints === 0 && totalTasks > 0
      ? 'tasks'
      : preferredBasis;

  const percent = effectiveBasis === 'points' ? pointsPercent : tasksPercent;

  return {
    totalTasks,
    completedTasks,
    totalPoints,
    completedPoints,
    pointsPercent,
    tasksPercent,
    effectiveBasis,
    percent,
  };
}
