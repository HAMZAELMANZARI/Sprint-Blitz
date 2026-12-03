import test from 'node:test';
import assert from 'node:assert/strict';
import { distributePlan, parsePlanContent, parseCsvRows } from './plan.ts';

test('parses CSV with quoted commas and optional metadata', () => {
  const csv = [
    'Title,Description,Assignee,Estimate,Priority,Due Date,Status',
    '"Fix auth, refresh token","Handles commas, and quotes ""safely""",Marcus Lin,5,high,2025-12-10,In Progress',
    'Write docs,,AK,2,low,,todo',
  ].join('\n');

  const tasks = parsePlanContent('plan.csv', csv);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].title, 'Fix auth, refresh token');
  assert.equal(tasks[0].description, 'Handles commas, and quotes "safely"');
  assert.equal(tasks[0].assigneeHint, 'Marcus Lin');
  assert.equal(tasks[0].estimatePts, 5);
  assert.equal(tasks[0].priority, 'P1');
  assert.equal(tasks[0].dueDate, '2025-12-10');
  assert.equal(tasks[0].status, 'in-progress');
  assert.equal(tasks[1].priority, 'P3');
  assert.equal(tasks[1].status, 'todo');
});

test('parses JSON arrays and task wrappers with snake_case keys', () => {
  const json = JSON.stringify({
    tasks: [
      {
        title: 'Ship billing retries',
        description: 'Add idempotency keys',
        assignee_name: 'Tessa Roy',
        estimate_pts: 8,
        severity: 'urgent',
        due_date: '2025-12-20',
        status: 'in_progress',
      },
    ],
  });

  const [task] = parsePlanContent('plan.json', json);
  assert.equal(task.title, 'Ship billing retries');
  assert.equal(task.assigneeHint, 'Tessa Roy');
  assert.equal(task.estimatePts, 8);
  assert.equal(task.priority, 'P0');
  assert.equal(task.dueDate, '2025-12-20');
  assert.equal(task.status, 'in-progress');
});

test('rejects unsupported files, missing titles, and invalid estimates', () => {
  assert.throws(() => parsePlanContent('plan.xlsx', 'x'), /CSV or JSON/);
  assert.throws(() => parsePlanContent('plan.csv', 'Title\n'), /at least one task/);
  assert.throws(() => parsePlanContent('plan.csv', 'Owner\nSam\n'), /title/);
  assert.throws(
    () => parsePlanContent('plan.csv', 'Title,Estimate\nA,nope\n'),
    /estimate must be a number/
  );
});

test('parses escaped quotes in CSV rows', () => {
  const rows = parseCsvRows('"A ""quoted"" value",B\n');
  assert.deepEqual(rows, [['A "quoted" value', 'B']]);
});

test('matches assignee hints by name, initials, and first name', () => {
  const members = [
    { id: 'm1', name: 'Marcus Lin', initials: 'ML', capacityPts: 10 },
    { id: 'm2', name: 'Tessa Roy', initials: 'TR', capacityPts: 10 },
  ];
  const tasks = [
    {
      title: 'A',
      description: '',
      assigneeHint: 'Marcus Lin',
      estimatePts: 5,
      priority: 'P2' as const,
      dueDate: null,
      status: 'todo' as const,
    },
    {
      title: 'B',
      description: '',
      assigneeHint: 'tr',
      estimatePts: 2,
      priority: 'P2' as const,
      dueDate: null,
      status: 'todo' as const,
    },
    {
      title: 'C',
      description: '',
      assigneeHint: 'Tessa',
      estimatePts: 1,
      priority: 'P2' as const,
      dueDate: null,
      status: 'todo' as const,
    },
  ];

  const distributed = distributePlan(tasks, members);
  assert.equal(distributed[0].assigneeMemberId, 'm1');
  assert.equal(distributed[1].assigneeMemberId, 'm2');
  assert.equal(distributed[2].assigneeMemberId, 'm2');
  assert.match(distributed[0].assignmentReason, /Matched assignee/);
});

test('balances unassigned tasks by capacity and points', () => {
  const members = [
    { id: 'm1', name: 'Marcus Lin', initials: 'ML', capacityPts: 10 },
    { id: 'm2', name: 'Tessa Roy', initials: 'TR', capacityPts: 5 },
  ];
  const tasks = Array.from({ length: 6 }, (_, index) => ({
    title: `Task ${index}`,
    description: '',
    assigneeHint: '',
    estimatePts: 5,
    priority: 'P2' as const,
    dueDate: null,
    status: 'todo' as const,
  }));

  const distributed = distributePlan(tasks, members);
  const counts = distributed.reduce<Record<string, number>>((acc, task) => {
    const key = task.assigneeMemberId ?? 'unassigned';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  assert.ok((counts.m1 ?? 0) >= (counts.m2 ?? 0));
  assert.equal(counts.m1 + counts.m2, 6);
  assert.ok(distributed.every((task) => task.assignmentReason));
});

test('keeps tasks unassigned when the workspace has no members', () => {
  const [task] = distributePlan(
    [
      {
        title: 'Solo',
        description: '',
        assigneeHint: '',
        estimatePts: null,
        priority: 'P2',
        dueDate: null,
        status: 'todo',
      },
    ],
    []
  );
  assert.equal(task.assigneeMemberId, null);
  assert.equal(task.estimatePts, 3);
});
