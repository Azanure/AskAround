// Decides when an expert is reminded of a question. Kept apart from the calls
// to Jira, so the rules can be tested.

import { needsAnswer } from './question.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DAYS_BETWEEN_STEPS = 2;
const MAX_REMINDERS = 2;

export const REMIND_EXPERT = 'remind-expert';
export const TELL_WAITING_PEOPLE = 'tell-waiting-people';
export const START_COUNTING = 'start-counting';

// The progress is stored on the work item. It belongs to one expert, so the
// next one starts from zero.
export function createProgress(expertId, now, step = 0) {
  return { expertId, step, since: now.toISOString() };
}

// Returns what to do now and the progress to store, or null if it is too early
// or if everything has been done already.
//
// The expert is reminded twice. After that, the people waiting are told to try
// someone else, and nobody is contacted again.
export function planNextStep(question, now) {
  if (question.expert === null || !needsAnswer(question)) {
    return null;
  }

  const expertId = question.expert.accountId;
  const progress = question.reminders ?? { expertId, step: 0, since: question.createdAt };

  if (progress.expertId !== expertId) {
    return { action: START_COUNTING, progress: createProgress(expertId, now) };
  }

  const daysWaited = (now - new Date(progress.since)) / DAY_IN_MS;

  if (progress.step > MAX_REMINDERS || daysWaited < DAYS_BETWEEN_STEPS) {
    return null;
  }

  return {
    action: progress.step < MAX_REMINDERS ? REMIND_EXPERT : TELL_WAITING_PEOPLE,
    progress: createProgress(expertId, now, progress.step + 1),
  };
}
