import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDashboard, formatDuration } from '../src/dashboard-data.js';
import { findTopics } from '../src/topics.js';

const now = new Date('2026-03-10T12:00:00Z');

function createQuestion(issueKey, changes = {}) {
  return {
    issueKey,
    question: `Question ${issueKey}`,
    createdAt: '2026-03-08T12:00:00Z',
    closedAt: '2026-03-08T15:00:00Z',
    isDone: false,
    expert: { accountId: 'alana', name: 'Alana' },
    asker: { accountId: 'ion', name: 'Ion' },
    page: null,
    followers: [],
    feedback: { solvedFor: [], missing: null },
    freshness: null,
    ...changes,
  };
}

test('lists the gaps that block the most people first, then the oldest', () => {
  const dashboard = buildDashboard(
    [
      createQuestion('ASK-1', { createdAt: '2026-03-09T12:00:00Z' }),
      createQuestion('ASK-2'),
      createQuestion('ASK-3', { createdAt: '2026-03-10T10:00:00Z', followers: ['ada'] }),
    ],
    now,
  );

  assert.deepEqual(
    dashboard.gaps.map((gap) => [gap.issueKey, gap.peopleWaiting, gap.openFor]),
    [
      ['ASK-3', 2, '2 hours'],
      ['ASK-2', 1, '2 days'],
      ['ASK-1', 1, '1 day'],
    ],
  );
});

test('only counts questions with a page as documented', () => {
  const page = { title: 'VPN', url: 'https://example.com/vpn' };
  const dashboard = buildDashboard(
    [
      createQuestion('ASK-1', { isDone: true, page }),
      createQuestion('ASK-2', { isDone: true }),
    ],
    now,
  );

  assert.equal(dashboard.answeredCount, 1);
  assert.equal(dashboard.openCount, 0);
  assert.equal(dashboard.typicalAnswerTime, '3 hours');
  assert.equal(dashboard.recentAnswers[0].page, page);
});

test('credits the people who answered, and counts each person helped once', () => {
  const page = { title: 'VPN', url: 'https://example.com/vpn' };
  const feedback = { solvedFor: ['ion'], missing: null };
  const dashboard = buildDashboard(
    [
      createQuestion('ASK-1', { isDone: true, page, followers: ['ada', 'alana'], feedback }),
      createQuestion('ASK-2', { isDone: true, page }),
    ],
    now,
  );

  assert.deepEqual(dashboard.helpers, [
    { accountId: 'alana', name: 'Alana', answers: 2, peopleHelped: 2, solvedCount: 1 },
  ]);
});

test('lists the answers that nobody confirmed for a long time', () => {
  const page = { title: 'VPN', url: 'https://example.com/vpn' };
  const freshness = { confirmedAt: '2025-03-10T12:00:00Z' };
  const dashboard = buildDashboard(
    [
      createQuestion('ASK-1', { isDone: true, page, freshness }),
      createQuestion('ASK-2', { isDone: true, page }),
    ],
    now,
  );

  assert.deepEqual(
    dashboard.outdatedAnswers.map((answer) => [answer.issueKey, answer.confirmedAgo]),
    [['ASK-1', '365 days']],
  );
});

test('works without any question', () => {
  const dashboard = buildDashboard([], now);

  assert.equal(dashboard.typicalAnswerTime, null);
  assert.deepEqual(dashboard.gaps, []);
  assert.deepEqual(dashboard.topics, []);
});

test('writes durations in the largest fitting unit', () => {
  assert.equal(formatDuration(0), '1 minute');
  assert.equal(formatDuration(59.8 * 60 * 1000), '59 minutes');
  assert.equal(formatDuration(90 * 60 * 1000), '1 hour');
  assert.equal(formatDuration(49 * 60 * 60 * 1000), '2 days');
});

test('finds the topics that several questions share', () => {
  const topics = findTopics([
    'How do I recover a VPN certificate?',
    'How do we install the VPN on Linux?',
    'Who can give me access to the drive? The drive is locked.',
  ]);

  assert.deepEqual(topics, [{ topic: 'vpn', questions: 2 }]);
});
