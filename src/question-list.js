import { route } from '@forge/api';
import { readJson, toPerson } from './atlassian.js';
import { QUESTION_LABEL } from './jira.js';
import { readSharedProperties, SHARED_PROPERTIES } from './question-properties.js';

const PAGE_SIZE = 100;
const MAX_QUESTIONS = 500;

function toQuestion(issue) {
  const { fields } = issue;

  return {
    issueKey: issue.key,
    question: fields.summary,
    createdAt: fields.created,
    closedAt: fields.statuscategorychangedate,
    isDone: fields.status?.statusCategory?.key === 'done',
    expert: toPerson(fields.assignee),
    asker: toPerson(fields.reporter),
    ...readSharedProperties(issue.properties),
  };
}

// Lists the questions sent through AskAround, newest first.
// "client" is api.asUser() or api.asApp(), and decides which questions are visible.
// "filter" is an optional JQL condition, such as "statusCategory != Done".
export async function listQuestions(client, filter) {
  const conditions = [`labels = "${QUESTION_LABEL}"`];

  if (filter) {
    conditions.push(filter);
  }

  const jql = `${conditions.join(' AND ')} ORDER BY created DESC`;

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
        properties: SHARED_PROPERTIES,
      }),
    });

    const data = await readJson(response, 'Jira');
    questions.push(...data.issues.map(toQuestion));
    nextPageToken = data.nextPageToken;
  } while (nextPageToken && questions.length < MAX_QUESTIONS);

  return questions;
}
