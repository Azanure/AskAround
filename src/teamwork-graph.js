// Finds more people who know a topic with the Teamwork Graph: everyone who
// contributed to a page, and everyone who commented on a work item.

import api, { getAppContext, route } from '@forge/api';
import { readJson, toPerson } from './atlassian.js';
import { buildContributorsQuery, OPERATION_NAME, readContributors } from './graph-query.js';

// Only the most relevant results are worth a lookup.
const MAX_PAGES = 5;
const MAX_ISSUES = 5;

async function requestGraph({ query, variables }) {
  const response = await api
    .asUser()
    .requestTeamworkGraph(query, variables, OPERATION_NAME);

  const result = await readJson(response, 'Teamwork Graph');

  // The graph also answers with status 200 when a query fails.
  if (result.errors?.length > 0) {
    console.error('Teamwork Graph errors:', JSON.stringify(result.errors));
  }

  if (!result.data) {
    throw new Error('The Teamwork Graph returned no data');
  }

  return result.data;
}

// The graph doesn't say who is an app or who has left, so Jira is asked.
async function loadPeople(accountIds) {
  if (accountIds.length === 0) {
    return new Map();
  }

  const parameters = new URLSearchParams({ maxResults: String(accountIds.length) });
  accountIds.forEach((accountId) => parameters.append('accountId', accountId));

  const response = await api.asUser().requestJira(route`/rest/api/3/user/bulk?${parameters}`);
  const data = await readJson(response, 'Jira');
  const people = data.values.map(toPerson).filter((person) => person !== null);

  return new Map(people.map((person) => [person.accountId, person]));
}

function getCloudId() {
  const contexts = getAppContext().installation?.contexts ?? [];
  const cloudId = contexts.find((context) => context.cloudId)?.cloudId;

  if (!cloudId) {
    throw new Error('The site ID is missing from the installation');
  }

  return cloudId;
}

function selectPeople(accountIds, people) {
  return accountIds.map((accountId) => people.get(accountId)).filter(Boolean);
}

// Adds the people found to the pages and work items of a search. If the graph
// can't be used, the results are returned as they were, with a warning.
export async function addGraphContributors({ pages, issues, warnings }) {
  const topPages = pages.slice(0, MAX_PAGES);

  // Comments on AskAround questions come from people who need the answer.
  const topIssues = issues.filter((issue) => !issue.isAskAroundQuestion).slice(0, MAX_ISSUES);

  if (topPages.length + topIssues.length === 0) {
    return { pages, issues, warnings };
  }

  try {
    const query = buildContributorsQuery(topPages, topIssues, getCloudId());
    const data = await requestGraph(query);

    const { pageContributors, issueCommenters } = readContributors(
      data,
      topPages.length,
      topIssues.length,
    );

    const accountIds = new Set([...pageContributors.flat(), ...issueCommenters.flat()]);
    const people = await loadPeople([...accountIds]);

    // The graph leaves out what it can't read without an error, so the number of
    // people found is the only sign that a permission is missing.
    console.log(`Teamwork Graph: ${accountIds.size} people found, ${people.size} can be asked`);

    return {
      pages: pages.map((page) => {
        const index = topPages.indexOf(page);
        const found = index === -1 ? [] : selectPeople(pageContributors[index], people);
        return { ...page, contributors: [...page.contributors, ...found] };
      }),
      issues: issues.map((issue) => {
        const index = topIssues.indexOf(issue);
        const found = index === -1 ? [] : selectPeople(issueCommenters[index], people);
        return { ...issue, commenters: found };
      }),
      warnings,
    };
  } catch (error) {
    console.error('The Teamwork Graph could not be used:', error);

    return {
      pages,
      issues,
      warnings: [...warnings, 'The Teamwork Graph could not be used to find more people.'],
    };
  }
}
