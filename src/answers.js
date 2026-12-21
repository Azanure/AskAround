import Resolver from '@forge/resolver';
import { buildAnswerPage } from './answer-page.js';
import { createPage } from './answer-space.js';
import { attempt } from './attempt.js';
import { suggestColleagues } from './colleagues.js';
import { findExistingPage } from './existing-page.js';
import { confirmAnswer, markSolved, reportMissing } from './feedback.js';
import { getConfirmedAt, isOutdated } from './freshness.js';
import { toText } from './inputs.js';
import { DRAFT_PROPERTY, PAGE_PROPERTY, REMINDERS_PROPERTY } from './question-properties.js';
import {
  assignQuestion,
  closeQuestion,
  deleteProperty,
  linkPage,
  notifyAnswered,
  notifyDeclined,
  notifyPassedOn,
  saveProperty,
} from './question-updates.js';
import {
  findAccessProblem,
  findAnswerProblem,
  getQuestion,
  getWaitingPeople,
  isExpert,
  storeDraft,
} from './question.js';
import { createProgress } from './reminder-schedule.js';

async function loadAnswer(request) {
  const { accountId, extension } = request.context;
  const question = await getQuestion(extension.issue.key);
  const canAnswer = isExpert(question, accountId);
  const confirmedAt = getConfirmedAt(question);

  return {
    issueKey: question.issueKey,
    question: question.question,
    expertName: question.expert?.name ?? null,
    canAnswer,
    draft: canAnswer ? question.draft : null,
    page: question.page,
    followerCount: question.followers.length,
    confirmedAt,
    isOutdated: isOutdated(confirmedAt, new Date()),
    canGiveFeedback: getWaitingPeople(question).includes(accountId),
    hasSolved: question.feedback.solvedFor.includes(accountId),
    missing: question.feedback.missing?.text ?? null,
  };
}

async function saveDraft(request) {
  const { accountId, extension } = request.context;
  const { title, answer } = request.payload;

  const question = await getQuestion(extension.issue.key);
  return storeDraft(question, accountId, { title, answer });
}

async function publishAnswer(request) {
  const { accountId, extension } = request.context;
  const { title, answer } = request.payload;
  const issueKey = extension.issue.key;

  const question = await getQuestion(issueKey);
  const problem = findAnswerProblem(question, accountId, title, answer);

  if (problem !== null) {
    return { published: false, reason: problem };
  }

  const content = buildAnswerPage({
    question: question.question,
    answer,
    expertName: question.expert.name,
    issueKey,
  });

  let page;

  try {
    page = await createPage(title.trim(), content);
  } catch (error) {
    console.error('Publishing the answer failed:', error);
    return { published: false, reason: error.message };
  }

  const warnings = await finishQuestion(question, page);
  return { published: true, page, warnings };
}

// Answers the question with a page that already exists.
async function answerWithExistingPage(request) {
  const { accountId, extension } = request.context;

  const question = await getQuestion(extension.issue.key);
  const problem = findAccessProblem(question, accountId);

  if (problem !== null) {
    return { published: false, reason: problem };
  }

  let page;

  try {
    page = await findExistingPage(toText(request.payload.address));
  } catch (error) {
    console.error('Linking the page failed:', error);
    return { published: false, reason: error.message };
  }

  const warnings = await finishQuestion(question, page);
  return { published: true, page, warnings };
}

// The page already exists at this point, so a step that fails is reported as a
// warning and doesn't stop the other steps.
async function finishQuestion(question, page) {
  const { issueKey } = question;
  const waitingPeople = getWaitingPeople(question);
  const warnings = [];

  // Saved first, because it prevents the answer from being published twice.
  await attempt(
    () => saveProperty(issueKey, PAGE_PROPERTY, { ...page, answeredAt: new Date().toISOString() }),
    'The page could not be saved on this work item.',
    warnings,
  );

  await attempt(
    () => linkPage(issueKey, page),
    'The page could not be linked to this work item.',
    warnings,
  );

  if (waitingPeople.length > 0) {
    await attempt(
      () => notifyAnswered(issueKey, waitingPeople, page),
      'The people waiting for this answer could not be notified.',
      warnings,
    );
  }

  await attempt(
    () => closeQuestion(issueKey),
    'This work item could not be closed.',
    warnings,
  );

  return warnings;
}

// Gives the question to someone else, or to nobody when no person was chosen.
async function handOver(request) {
  const { accountId, extension } = request.context;
  const newExpertId = request.payload.newExpertId ?? null;
  const issueKey = extension.issue.key;

  const question = await getQuestion(issueKey);
  const problem = findAccessProblem(question, accountId);

  if (problem !== null) {
    return { handedOver: false, reason: problem };
  }

  if (newExpertId === accountId) {
    return { handedOver: false, reason: 'You are already assigned. Please choose someone else.' };
  }

  try {
    await assignQuestion(issueKey, newExpertId);
  } catch (error) {
    return {
      handedOver: false,
      reason: 'Jira could not assign this question to them. They may not have access to it.',
    };
  }

  const waitingPeople = getWaitingPeople(question);
  const warnings = [];

  // The next expert should not publish someone else's words in their own name.
  await attempt(
    () => deleteProperty(issueKey, DRAFT_PROPERTY),
    'Your draft could not be removed.',
    warnings,
  );

  // Gives the next expert the full time before the first reminder.
  if (newExpertId !== null) {
    await attempt(
      () => saveProperty(issueKey, REMINDERS_PROPERTY, createProgress(newExpertId, new Date())),
      'The reminders could not be restarted for the new person.',
      warnings,
    );
  }

  if (waitingPeople.length > 0) {
    await attempt(
      () => notifyHandOver(issueKey, waitingPeople, newExpertId),
      'The people waiting for this answer could not be notified.',
      warnings,
    );
  }

  return { handedOver: true, warnings };
}

async function notifyHandOver(issueKey, waitingPeople, newExpertId) {
  if (newExpertId === null) {
    await notifyDeclined(issueKey, waitingPeople);
    return;
  }

  const updatedQuestion = await getQuestion(issueKey);
  const newExpertName = updatedQuestion.expert?.name ?? 'someone else';
  await notifyPassedOn(issueKey, waitingPeople, newExpertName);
}

const resolver = new Resolver();
resolver.define('loadAnswer', loadAnswer);
resolver.define('saveDraft', saveDraft);
resolver.define('publishAnswer', publishAnswer);
resolver.define('answerWithExistingPage', answerWithExistingPage);
resolver.define('suggestColleagues', suggestColleagues);
resolver.define('handOver', handOver);
resolver.define('markSolved', markSolved);
resolver.define('reportMissing', reportMissing);
resolver.define('confirmAnswer', confirmAnswer);

// Handles the requests that the answer panel sends from the browser.
export const answerPanel = resolver.getDefinitions();
