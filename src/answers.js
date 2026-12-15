import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { hasText } from './adf.js';
import { readJson, toPerson } from './atlassian.js';

// The draft is stored on the work item itself, as an issue property.
const DRAFT_PROPERTY = 'askaround-answer';

// Jira refuses issue properties larger than 32,768 characters.
const MAX_DRAFT_LENGTH = 32000;

async function getQuestion(issueKey) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,assignee&properties=${DRAFT_PROPERTY}`);

  const issue = await readJson(response, 'Jira');

  return {
    issueKey,
    question: issue.fields.summary,
    expert: toPerson(issue.fields.assignee),
    draft: issue.properties?.[DRAFT_PROPERTY] ?? null,
  };
}

// Only the expert can write the answer, because it is published in their name.
function isExpert(question, accountId) {
  return question.expert !== null && question.expert.accountId === accountId;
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
  };
}

async function saveDraft(request) {
  const { accountId, extension } = request.context;
  const { title, answer } = request.payload;
  const issueKey = extension.issue.key;
  const question = await getQuestion(issueKey);

  if (!isExpert(question, accountId)) {
    return { saved: false, reason: 'Only the person assigned to this question can answer it.' };
  }

  if (!title?.trim() || !hasText(answer)) {
    return { saved: false, reason: 'Please write a title and an answer first.' };
  }

  const draft = JSON.stringify({ title: title.trim(), answer });

  if (draft.length > MAX_DRAFT_LENGTH) {
    return { saved: false, reason: 'This answer is too long to save. Please shorten it.' };
  }

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/properties/${DRAFT_PROPERTY}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: draft,
    });

  if (!response.ok) {
    console.error(`Saving the draft failed: ${response.status} ${await response.text()}`);
    return { saved: false, reason: 'Jira could not save the draft. Please try again.' };
  }

  return { saved: true };
}

const resolver = new Resolver();
resolver.define('loadAnswer', loadAnswer);
resolver.define('saveDraft', saveDraft);

// Handles the requests that the answer panel sends from the browser.
export const answerPanel = resolver.getDefinitions();
