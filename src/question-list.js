import { route } from '@forge/api';
import { readJson, toPerson } from './atlassian.js';
import { PAGE_PROPERTY, QUESTION_LABEL } from './jira.js';
import { FOLLOWERS_PROPERTY, REMINDERS_PROPERTY } from './question.js';

const PAGE_SIZE = 100;
const MAX_QUESTIONS = 500;

function toQuestion(issue) {
  const { fields, properties = {} } = issue;

  return {
    issueKey: issue.key,
    question: fields.summary,
    createdAt: fields.created,
    closedAt: fields.statuscategorychangedate,
    isDone: fields.status?.statusCategory?.key === 'done',
    expert: toPerson(fields.assignee),
    asker: toPerson(fields.reporter),
    page: properties[PAGE_PROPERTY] ?? null,
    followers: properties[FOLLOWERS_PROPERTY] ?? [],
    reminders: properties[REMINDERS_PROPERTY] ?? null,
  };
}

// Lists the questions sent through AskAround, newest first.
// "client" is api.asUser() or api.asApp(), and decides which questions are visible.
export async function listQuestions(client, { onlyOpen = false } = {}) {
  const openFilter = onlyOpen ? ' AND statusCategory != Done' : '';
  const jql = `labels = "${QUESTION_LABEL}"${openFilter} ORDER BY created DESC`;

  const questions = [];
  let nextPageToken;

  do {
    const response = await client.requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jql,
        nextPageToken,
        maxResults: PAGE_SIZE,
        fields: [
          'summary',
          'status',
          'assignee',
          'reporter',
          'created',
          'statuscategorychangedate',
        ],
        properties: [PAGE_PROPERTY, FOLLOWERS_PROPERTY, REMINDERS_PROPERTY],
      }),
    });

    const data = await readJson(response, 'Jira');
    questions.push(...data.issues.map(toQuestion));
    nextPageToken = data.nextPageToken;
  } while (nextPageToken && questions.length < MAX_QUESTIONS);

  return questions;
}
