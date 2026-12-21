import api, { route } from '@forge/api';
import { readJson, toPerson } from './atlassian.js';
import {
  FEEDBACK_PROPERTY,
  FRESHNESS_PROPERTY,
  PAGE_PROPERTY,
  readSharedProperties,
} from './question-properties.js';

const MAX_RESULTS = 25;

// Label added to every work item that AskAround creates to ask an expert.
export const QUESTION_LABEL = 'askaround';

// Jira puts canceled work in the same category as completed work. Only the name
// of the status or the resolution tells them apart.
const CANCELED_WORK = /cancel|declin|reject|won['’]t do/i;

function isCanceled(fields) {
  return [fields.status?.name, fields.resolution?.name].some((name) =>
    CANCELED_WORK.test(name ?? ''),
  );
}

// Search results don't include the site address, which is needed to build links.
export async function getSiteUrl() {
  const response = await api.asUser().requestJira(route`/rest/api/3/serverInfo`);
  const serverInfo = await readJson(response, 'Jira');

  return serverInfo.baseUrl;
}

function toIssue(result, siteUrl) {
  const fields = result.fields;
  const { page, feedback, freshness } = readSharedProperties(result.properties);

  return {
    id: result.id,
    title: `${result.key}: ${fields.summary}`,
    url: `${siteUrl}/browse/${result.key}`,
    status: fields.status?.name,
    isDone: fields.status?.statusCategory?.key === 'done',
    isCanceled: isCanceled(fields),
    isAskAroundQuestion: (fields.labels ?? []).includes(QUESTION_LABEL),
    assignee: toPerson(fields.assignee),
    reporter: toPerson(fields.reporter),
    updatedAt: fields.updated,
    closedAt: fields.statuscategorychangedate,
    answerPage: page,
    feedback,
    freshness,
  };
}

// Runs as the current user, so it only finds work items they are allowed to see.
export async function searchJira(keyword) {
  const response = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jql: `text ~ "${keyword}" ORDER BY updated DESC`,
      maxResults: MAX_RESULTS,
      fields: [
        'summary',
        'status',
        'resolution',
        'assignee',
        'reporter',
        'updated',
        'labels',
        'statuscategorychangedate',
      ],
      properties: [PAGE_PROPERTY, FEEDBACK_PROPERTY, FRESHNESS_PROPERTY],
    }),
  });

  const data = await readJson(response, 'Jira');

  if (data.issues.length === 0) {
    return [];
  }

  const siteUrl = await getSiteUrl();
  return data.issues.map((result) => toIssue(result, siteUrl));
}
