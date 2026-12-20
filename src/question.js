// Reads a question and stores the draft of its answer. Used by the answer panel
// and by the agent, so both follow the same rules.

import api, { route } from '@forge/api';
import { hasText } from './adf.js';
import { readJson, toPerson } from './atlassian.js';
import { QUESTION_LABEL } from './jira.js';
import {
  DRAFT_PROPERTY,
  readSharedProperties,
  SHARED_PROPERTIES,
} from './question-properties.js';
import { saveProperty } from './question-updates.js';

// Jira refuses issue properties larger than 32,768 characters.
const MAX_DRAFT_LENGTH = 32000;

// Confluence refuses longer page titles.
const MAX_TITLE_LENGTH = 255;

export async function getQuestion(issueKey) {
  const fields = 'summary,description,assignee,reporter,labels,status,statuscategorychangedate';
  const properties = [DRAFT_PROPERTY, ...SHARED_PROPERTIES].join(',');
  const url = route`/rest/api/3/issue/${issueKey}?fields=${fields}&properties=${properties}`;

  const response = await api.asUser().requestJira(url);
  const issue = await readJson(response, 'Jira');

  return {
    issueKey: issue.key,
    question: issue.fields.summary,
    description: issue.fields.description,
    isAskAroundQuestion: (issue.fields.labels ?? []).includes(QUESTION_LABEL),
    isDone: issue.fields.status?.statusCategory?.key === 'done',
    expert: toPerson(issue.fields.assignee),
    asker: toPerson(issue.fields.reporter),
    draft: issue.properties?.[DRAFT_PROPERTY] ?? null,
    closedAt: issue.fields.statuscategorychangedate,
    ...readSharedProperties(issue.properties),
  };
}

// A question needs an answer until it has a page. It needs one again when
// someone says that something is missing on that page.
export function needsAnswer(question) {
  return !question.isDone && (question.page === null || question.feedback.missing !== null);
}

// Returns the account IDs of everyone who should hear about the answer.
export function getWaitingPeople(question) {
  const askerIds = question.asker === null ? [] : [question.asker.accountId];
  return [...new Set([...askerIds, ...question.followers])];
}

// Only the expert can write the answer, because it is published in their name.
export function isExpert(question, accountId) {
  return question.expert !== null && question.expert.accountId === accountId;
}

// Returns the reason why this person can't work on the question, or null if they can.
export function findAccessProblem(question, accountId) {
  if (!question.isAskAroundQuestion) {
    return 'This work item is not an AskAround question.';
  }

  if (!isExpert(question, accountId)) {
    return 'Only the person assigned to this question can answer it.';
  }

  if (question.page !== null) {
    return 'This question has already been answered.';
  }

  return null;
}

// Returns the reason why an answer can't be accepted, or null if it can.
export function findAnswerProblem(question, accountId, title, answer) {
  const accessProblem = findAccessProblem(question, accountId);

  if (accessProblem !== null) {
    return accessProblem;
  }

  if (!title?.trim() || !hasText(answer)) {
    return 'Please write a title and an answer first.';
  }

  if (title.trim().length > MAX_TITLE_LENGTH) {
    return `The title can have at most ${MAX_TITLE_LENGTH} characters.`;
  }

  return null;
}

// "isCleanVersion" tells the panel that the agent has rewritten the expert's notes.
export async function storeDraft(question, accountId, { title, answer, isCleanVersion = false }) {
  const problem = findAnswerProblem(question, accountId, title, answer);

  if (problem !== null) {
    return { saved: false, reason: problem };
  }

  const draft = { title: title.trim(), answer, isCleanVersion };

  if (JSON.stringify(draft).length > MAX_DRAFT_LENGTH) {
    return { saved: false, reason: 'This answer is too long to save as a draft.' };
  }

  await saveProperty(question.issueKey, DRAFT_PROPERTY, draft);
  return { saved: true };
}
