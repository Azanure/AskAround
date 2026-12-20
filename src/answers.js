import Resolver from '@forge/resolver';
import { buildAnswerPage } from './answer-page.js';
import { createPage } from './answer-space.js';
import { PAGE_PROPERTY } from './jira.js';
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
  DRAFT_PROPERTY,
  findAccessProblem,
  findAnswerProblem,
  getQuestion,
  isExpert,
  storeDraft,
} from './question.js';

// Runs a step that should not stop the following ones. If it fails, the
// warning is added to the list shown to the expert.
async function attempt(step, warning, warnings) {
  try {
    await step();
  } catch (error) {
    console.error(warning, error);
    warnings.push(warning);
  }
}

async function loadAnswer(request) {
  const { accountId, extension } = request.context;
  const question = await getQuestion(extension.issue.key);
  const canAnswer = isExpert(question, accountId);

  return {
    issueKey: question.issueKey,
    question: question.question,
    expertName: question.expert?.name ?? null,
    canAnswer,
    draft: canAnswer ? question.draft : null,
    page: question.page,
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

// The page already exists at this point, so a step that fails is reported as a
// warning and doesn't stop the other steps.
async function finishQuestion(question, page) {
  const { issueKey, asker } = question;
  const warnings = [];

  // Saved first, because it prevents the answer from being published twice.
  await attempt(
    () => saveProperty(issueKey, PAGE_PROPERTY, page),
    'The page could not be saved on this work item.',
    warnings,
  );

  await attempt(
    () => linkPage(issueKey, page),
    'The page could not be linked to this work item.',
    warnings,
  );

  if (asker !== null) {
    await attempt(
      () => notifyAnswered(issueKey, asker, page),
      `${asker.name} could not be notified.`,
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

  const warnings = [];

  // The next expert should not publish someone else's words in their own name.
  await attempt(
    () => deleteProperty(issueKey, DRAFT_PROPERTY),
    'Your draft could not be removed.',
    warnings,
  );

  if (question.asker !== null) {
    await attempt(
      () => notifyHandOver(issueKey, question.asker, newExpertId),
      `${question.asker.name} could not be notified.`,
      warnings,
    );
  }

  return { handedOver: true, warnings };
}

async function notifyHandOver(issueKey, asker, newExpertId) {
  if (newExpertId === null) {
    await notifyDeclined(issueKey, asker);
    return;
  }

  const updatedQuestion = await getQuestion(issueKey);
  await notifyPassedOn(issueKey, asker, updatedQuestion.expert?.name ?? 'someone else');
}

const resolver = new Resolver();
resolver.define('loadAnswer', loadAnswer);
resolver.define('saveDraft', saveDraft);
resolver.define('publishAnswer', publishAnswer);
resolver.define('handOver', handOver);

// Handles the requests that the answer panel sends from the browser.
export const answerPanel = resolver.getDefinitions();
