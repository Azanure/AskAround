import api, { route } from '@forge/api';
import { buildQuestionDescription } from './description.js';
import { getSiteUrl, QUESTION_LABEL } from './jira.js';

// The Jira project that receives the questions. It can be changed per
// environment with: forge variables set QUESTIONS_PROJECT_KEY <key>
const DEFAULT_PROJECT_KEY = 'ASK';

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
  const projectKey = process.env.QUESTIONS_PROJECT_KEY ?? DEFAULT_PROJECT_KEY;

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
    throw new Error(`Jira refused to create the work item (status ${response.status}): ${details}`);
  }

  const ticket = await response.json();
  const siteUrl = await getSiteUrl();

  return {
    key: ticket.key,
    url: `${siteUrl}/browse/${ticket.key}`,
  };
}
