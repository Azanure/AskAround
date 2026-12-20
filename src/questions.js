import api, { route } from '@forge/api';
import { buildQuestionDescription } from './description.js';
import { getSiteUrl, QUESTION_LABEL } from './jira.js';
import { getSettings, SETUP_HINT } from './settings.js';

// Jira accepts up to 255 characters. Shorter summaries are easier to read in lists.
const MAX_SUMMARY_LENGTH = 200;

function toSummary(question) {
  const singleLine = question.replace(/\s+/g, ' ').trim();

  if (singleLine.length <= MAX_SUMMARY_LENGTH) {
    return singleLine;
  }

  return singleLine.slice(0, MAX_SUMMARY_LENGTH - 3) + '...';
}

// Creates a work item assigned to the expert. It runs as the current user,
// so they appear as the reporter and Jira notifies the expert as usual.
export async function createQuestionTicket(expertAccountId, brief) {
  const { projectKey } = await getSettings();

  const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        issuetype: { name: 'Task' },
        summary: toSummary(brief.question),
        description: buildQuestionDescription(brief),
        assignee: { accountId: expertAccountId },
        labels: [QUESTION_LABEL],
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error(`Creating the question failed: ${response.status} ${details}`);

    if (details.includes('project')) {
      throw new Error(`The Jira project ${projectKey} can't be used. ${SETUP_HINT}`);
    }

    throw new Error(`Jira refused to create the work item (status ${response.status}): ${details}`);
  }

  const ticket = await response.json();
  const siteUrl = await getSiteUrl();

  return {
    key: ticket.key,
    url: `${siteUrl}/browse/${ticket.key}`,
  };
}
