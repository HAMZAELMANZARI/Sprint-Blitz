import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSprintProgress } from './sprint-progress.ts';
import { INITIAL_TASKS } from './seed-data.ts';
import type { TaskItem } from './types.ts';

function makeTask(overrides: Partial<TaskItem>): TaskItem {
  return {
    id: 't-1',
    key: 'SB-900',
    title: 'Sample task',
    description: '',
    status: 'todo',
    signal: 'none',
    sprint: 'sprint-24',
    assigneeId: 'sj',
    estimatePts: 3,
    checklist: [],
    comments: [],
    commentCount: 0,
    ...overrides,
  };
}

test('computes points-based and task-based completion for seeded sprint-24', () => {
  const ptsSummary = computeSprintProgress(INITIAL_TASKS, 'sprint-24', 'points');
  assert.equal(ptsSummary.totalTasks, 13);
  assert.equal(ptsSummary.completedTasks, 2);
  assert.equal(ptsSummary.totalPoints, 51);
  assert.equal(ptsSummary.completedPoints, 7);
  assert.equal(ptsSummary.pointsPercent, 14);
  assert.equal(ptsSummary.tasksPercent, 15);
  assert.equal(ptsSummary.effectiveBasis, 'points');
  assert.equal(ptsSummary.percent, 14);

  const tasksSummary = computeSprintProgress(INITIAL_TASKS, 'sprint-24', 'tasks');
  assert.equal(tasksSummary.effectiveBasis, 'tasks');
  assert.equal(tasksSummary.percent, 15);
});

test('ignores tasks outside the active sprint bucket', () => {
  const tasks = [
    makeTask({ id: '1', sprint: 'sprint-24', status: 'done', estimatePts: 5 }),
    makeTask({ id: '2', sprint: 'sprint-24', status: 'in-progress', estimatePts: 5 }),
    makeTask({ id: '3', sprint: 'sprint-25', status: 'done', estimatePts: 13 }),
    makeTask({ id: '4', sprint: 'unscheduled', status: 'done', estimatePts: 8 }),
  ];

  const summary = computeSprintProgress(tasks, 'sprint-24', 'points');
  assert.equal(summary.totalTasks, 2);
  assert.equal(summary.completedTasks, 1);
  assert.equal(summary.totalPoints, 10);
  assert.equal(summary.completedPoints, 5);
  assert.equal(summary.percent, 50);
});

test('handles empty sprint safely with zero percentages', () => {
  const summary = computeSprintProgress([], 'sprint-24', 'points');
  assert.equal(summary.totalTasks, 0);
  assert.equal(summary.completedTasks, 0);
  assert.equal(summary.totalPoints, 0);
  assert.equal(summary.completedPoints, 0);
  assert.equal(summary.percent, 0);
});

test('falls back to tasks basis when all tasks in sprint are unscoped', () => {
  const tasks = [
    makeTask({ id: '1', status: 'done', estimatePts: null }),
    makeTask({ id: '2', status: 'todo', estimatePts: null }),
    makeTask({ id: '3', status: 'review', estimatePts: null }),
  ];

  const summary = computeSprintProgress(tasks, 'sprint-24', 'points');
  assert.equal(summary.totalPoints, 0);
  assert.equal(summary.effectiveBasis, 'tasks');
  assert.equal(summary.percent, 33);
});

test('caps at 100% when all tasks in active sprint are done', () => {
  const tasks = [
    makeTask({ id: '1', status: 'done', estimatePts: 5 }),
    makeTask({ id: '2', status: 'done', estimatePts: 3 }),
  ];

  const summary = computeSprintProgress(tasks, 'sprint-24', 'points');
  assert.equal(summary.percent, 100);
  assert.equal(summary.tasksPercent, 100);
});
