import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createProgress,
  planNextStep,
  REMIND_EXPERT,
  START_COUNTING,
  TELL_WAITING_PEOPLE,
} from '../src/reminder-schedule.js';

const now = new Date('2026-03-10T09:00:00Z');
const threeDaysAgo = new Date('2026-03-07T09:00:00Z');
const yesterday = new Date('2026-03-09T09:00:00Z');

function createQuestion(changes = {}) {
  return {
    expert: { accountId: 'alana', name: 'Alana' },
    isDone: false,
    page: null,
    feedback: { solvedFor: [], missing: null },
    createdAt: threeDaysAgo.toISOString(),
    reminders: null,
    ...changes,
  };
}

test('reminds the expert when a question has waited long enough', () => {
  const nextStep = planNextStep(createQuestion(), now);

  assert.equal(nextStep.action, REMIND_EXPERT);
  assert.deepEqual(nextStep.progress, createProgress('alana', now, 1));
});

test('leaves the expert alone when the question is recent', () => {
  const question = createQuestion({ createdAt: yesterday.toISOString() });
  assert.equal(planNextStep(question, now), null);
});

test('does not remind again the day after a reminder', () => {
  const question = createQuestion({ reminders: createProgress('alana', yesterday, 1) });
  assert.equal(planNextStep(question, now), null);
});

test('tells the people waiting after two reminders, then stops', () => {
  const remindedTwice = createQuestion({ reminders: createProgress('alana', threeDaysAgo, 2) });
  const nextStep = planNextStep(remindedTwice, now);
  assert.equal(nextStep.action, TELL_WAITING_PEOPLE);

  const finished = createQuestion({ reminders: createProgress('alana', threeDaysAgo, 3) });
  assert.equal(planNextStep(finished, now), null);
});

test('starts from zero when someone else is assigned', () => {
  const question = createQuestion({ reminders: createProgress('ada', threeDaysAgo, 2) });
  const nextStep = planNextStep(question, now);

  assert.equal(nextStep.action, START_COUNTING);
  assert.deepEqual(nextStep.progress, createProgress('alana', now, 0));
});

test('reminds the expert again when something is missing on the page', () => {
  const question = createQuestion({
    page: { url: 'https://x' },
    feedback: { solvedFor: [], missing: { accountId: 'ion', text: 'The last step' } },
  });

  assert.equal(planNextStep(question, now).action, REMIND_EXPERT);
});

test('skips questions without an expert or with an answer', () => {
  assert.equal(planNextStep(createQuestion({ expert: null }), now), null);
  assert.equal(planNextStep(createQuestion({ page: { url: 'https://x' } }), now), null);
});
