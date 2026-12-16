import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { hasText } from './adf.js';
import { buildAnswerPage } from './answer-page.js';
import { createPage } from './answer-space.js';
import { readJson, toPerson } from './atlassian.js';
import { PAGE_PROPERTY } from './jira.js';
import { closeQuestion, linkPage, notifyAsker, saveProperty } from './question-updates.js';

// The draft is stored on the work item, like the link to the published page.
const DRAFT_PROPERTY = 'askaround-answer';

// Jira refuses issue properties larger than 32,768 characters.
const MAX_DRAFT_LENGTH = 32000;

// Confluence refuses longer page titles.
const MAX_TITLE_LENGTH = 255;

async function getQuestion(issueKey) {
  const properties = `${DRAFT_PROPERTY},${PAGE_PROPERTY}`;
  const url = route`/rest/api/3/issue/${issueKey}?fields=summary,assignee,reporter&properties=${properties}`;

  const response = await api.asUser().requestJira(url);
  const issue = await readJson(response, 'Jira');

  return {
    issueKey,
    question: issue.fields.summary,
    expert: toPerson(issue.fields.assignee),
    asker: toPerson(issue.fields.reporter),
    draft: issue.properties?.[DRAFT_PROPERTY] ?? null,
    page: issue.properties?.[PAGE_PROPERTY] ?? null,
  };
}

// Only the expert can write the answer, because it is published in their name.
function isExpert(question, accountId) {
  return question.expert !== null && question.expert.accountId === accountId;
}

// Returns the reason why an answer can't be accepted, or null if it can.
function findProblem(question, accountId, title, answer) {
  if (!isExpert(question, accountId)) {
    return 'Only the person assigned to this question can answer it.';
  }

  if (question.page !== null) {
    return 'This question has already been answered.';
  }

  if (!title?.trim() || !hasText(answer)) {
    return 'Please write a title and an answer first.';
  }

  if (title.trim().length > MAX_TITLE_LENGTH) {
    return `The title can have at most ${MAX_TITLE_LENGTH} characters.`;
  }

  return null;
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
  const issueKey = extension.issue.key;

  const question = await getQuestion(issueKey);
  const problem = findProblem(question, accountId, title, answer);

  if (problem !== null) {
    return { saved: false, reason: problem };
  }

  const draft = { title: title.trim(), answer };

  if (JSON.stringify(draft).length > MAX_DRAFT_LENGTH) {
    return { saved: false, reason: 'This answer is too long to save as a draft.' };
  }

  await saveProperty(issueKey, DRAFT_PROPERTY, draft);
  return { saved: true };
}

async function publishAnswer(request) {
  const { accountId, extension } = request.context;
  const { title, answer } = request.payload;
  const issueKey = extension.issue.key;

  const question = await getQuestion(issueKey);
  const problem = findProblem(question, accountId, title, answer);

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

  const warnings = await updateQuestion(question, page);
  return { published: true, page, warnings };
}

// The page already exists at this point, so a step that fails is reported as a
// warning and doesn't stop the other steps.
async function updateQuestion(question, page) {
  const { issueKey, asker } = question;
  const warnings = [];

  async function attempt(step, warning) {
    try {
      await step();
    } catch (error) {
      console.error(warning, error);
      warnings.push(warning);
    }
  }

  // Saved first, because it prevents the answer from being published twice.
  await attempt(
    () => saveProperty(issueKey, PAGE_PROPERTY, page),
    'The page could not be saved on this work item.',
  );

  await attempt(() => linkPage(issueKey, page), 'The page could not be linked to this work item.');

  if (asker !== null) {
    await attempt(
      () => notifyAsker(issueKey, asker, page),
      `${asker.name} could not be notified.`,
    );
  }

  await attempt(() => closeQuestion(issueKey), 'This work item could not be closed.');

  return warnings;
}

const resolver = new Resolver();
resolver.define('loadAnswer', loadAnswer);
resolver.define('saveDraft', saveDraft);
resolver.define('publishAnswer', publishAnswer);

// Handles the requests that the answer panel sends from the browser.
export const answerPanel = resolver.getDefinitions();
