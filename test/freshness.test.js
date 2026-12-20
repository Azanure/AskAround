import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOutdated, shouldAskToConfirm } from '../src/freshness.js';

const now = new Date('2026-12-01T09:00:00Z');
const lastYear = '2025-12-01T09:00:00Z';
const lastMonth = '2026-11-01T09:00:00Z';

function createAnswer(changes = {}) {
  return {
    isDone: true,
    page: { url: 'https://example.com' },
    expert: { accountId: 'alana' },
    closedAt: lastYear,
    freshness: null,
    ...changes,
  };
}

test('an answer is outdated after half a year', () => {
  assert.equal(isOutdated(lastYear, now), true);
  assert.equal(isOutdated(lastMonth, now), false);
});

test('asks the expert to confirm an old answer, but only once', () => {
  assert.equal(shouldAskToConfirm(createAnswer(), now), true);

  const askedBefore = createAnswer({ freshness: { confirmedAt: lastYear, askedAt: lastMonth } });
  assert.equal(shouldAskToConfirm(askedBefore, now), false);
});

test('does not ask when the answer was confirmed recently', () => {
  const answer = createAnswer({ freshness: { confirmedAt: lastMonth } });
  assert.equal(shouldAskToConfirm(answer, now), false);
});

test('does not ask when nobody can confirm or the question is open', () => {
  assert.equal(shouldAskToConfirm(createAnswer({ expert: null }), now), false);
  assert.equal(shouldAskToConfirm(createAnswer({ page: null }), now), false);
  assert.equal(shouldAskToConfirm(createAnswer({ isDone: false }), now), false);
});
