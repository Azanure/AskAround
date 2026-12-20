// What happens after an answer is published: the people who asked say whether it
// helped, and the expert keeps it up to date. Used by the answer panel.

import { attempt } from './attempt.js';
import { toText } from './inputs.js';
import {
  FEEDBACK_PROPERTY,
  FRESHNESS_PROPERTY,
  REMINDERS_PROPERTY,
} from './question-properties.js';
import {
  closeQuestion,
  notifyMissing,
  notifyUpdated,
  reopenQuestion,
  saveProperty,
  thankExpert,
} from './question-updates.js';
import { getQuestion, getWaitingPeople, isExpert } from './question.js';
import { createProgress } from './reminder-schedule.js';

const MAX_MISSING_LENGTH = 1000;

function findFeedbackProblem(question, accountId) {
  if (!question.isAskAroundQuestion || question.page === null) {
    return 'This question has no answer yet.';
  }

  if (!getWaitingPeople(question).includes(accountId)) {
    return 'Only the people who asked this question can say whether it helped.';
  }

  if (question.feedback.missing !== null) {
    return 'Someone already said what is missing. The expert is working on it.';
  }

  return null;
}

export async function markSolved(request) {
  const { accountId, extension } = request.context;
  const question = await getQuestion(extension.issue.key);
  const problem = findFeedbackProblem(question, accountId);

  if (problem !== null) {
    return { saved: false, reason: problem };
  }

  const { issueKey, expert, feedback } = question;

  if (feedback.solvedFor.includes(accountId)) {
    return { saved: true, warnings: [] };
  }

  await saveProperty(issueKey, FEEDBACK_PROPERTY, {
    ...feedback,
    solvedFor: [...feedback.solvedFor, accountId],
  });

  const warnings = [];

  if (expert !== null && expert.accountId !== accountId) {
    await attempt(
      () => thankExpert(issueKey, expert.accountId),
      'The expert could not be thanked.',
      warnings,
    );
  }

  return { saved: true, warnings };
}

// Reopens the question, so the expert can complete the page.
export async function reportMissing(request) {
  const { accountId, extension } = request.context;
  const text = toText(request.payload.missing).slice(0, MAX_MISSING_LENGTH);

  if (text === '') {
    return { saved: false, reason: 'Please write what is missing.' };
  }

  const question = await getQuestion(extension.issue.key);
  const problem = findFeedbackProblem(question, accountId);

  if (problem !== null) {
    return { saved: false, reason: problem };
  }

  const { issueKey, expert, feedback } = question;

  await saveProperty(issueKey, FEEDBACK_PROPERTY, {
    solvedFor: feedback.solvedFor.filter((id) => id !== accountId),
    missing: { accountId, text },
  });

  const warnings = [];

  await attempt(
    () => reopenQuestion(issueKey),
    'This work item could not be reopened.',
    warnings,
  );

  if (expert !== null) {
    await attempt(
      () =>
        saveProperty(
          issueKey,
          REMINDERS_PROPERTY,
          createProgress(expert.accountId, new Date()),
        ),
      'The reminders could not be restarted.',
      warnings,
    );
  }

  await attempt(
    () => notifyMissing(issueKey, expert?.accountId ?? null, text),
    'The expert could not be notified.',
    warnings,
  );

  return { saved: true, warnings };
}

// The expert says that the page is right, after updating it if it was needed.
export async function confirmAnswer(request) {
  const { accountId, extension } = request.context;
  const question = await getQuestion(extension.issue.key);

  if (!question.isAskAroundQuestion || question.page === null) {
    return { saved: false, reason: 'This question has no answer yet.' };
  }

  if (!isExpert(question, accountId)) {
    return { saved: false, reason: 'Only the person assigned to this question can confirm it.' };
  }

  const { issueKey, feedback, page } = question;
  const warnings = [];

  await saveProperty(issueKey, FRESHNESS_PROPERTY, { confirmedAt: new Date().toISOString() });

  if (feedback.missing !== null) {
    await saveProperty(issueKey, FEEDBACK_PROPERTY, { ...feedback, missing: null });

    await attempt(
      () => notifyUpdated(issueKey, feedback.missing.accountId, page),
      'The person who asked for more could not be notified.',
      warnings,
    );

    await attempt(
      () => closeQuestion(issueKey),
      'This work item could not be closed.',
      warnings,
    );
  }

  return { saved: true, warnings };
}
