// Builds the Teamwork Graph query and reads its result. Kept apart from the
// request itself, so it can be tested.

// The graph refuses queries whose name doesn't look like "company_operation".
export const OPERATION_NAME = 'askaround_findContributors';

// The graph returns at most 25 people per page or work item.
const MAX_PEOPLE = 25;

const COMMENTS_SINCE = 'P365D';

const PAGE_FIELDS = `edges { node { ... on AtlassianUser { accountId } } }`;

const ISSUE_FIELDS = `edges {
      node {
        ... on JiraWorkItemComment {
          author { ... on AtlassianUser { accountId } }
        }
      }
    }`;

function getAccountIds(connection, getUser) {
  const users = (connection?.edges ?? []).map((edge) => getUser(edge.node));
  const accountIds = users.map((user) => user?.accountId).filter(Boolean);
  return [...new Set(accountIds)];
}

// Asks about every page and work item in a single request: page0, page1, issue0...
export function buildContributorsQuery(pages, issues, cloudId) {
  const variables = {};
  const fields = [];

  pages.forEach((page, index) => {
    const name = `page${index}`;
    variables[name] = `ari:cloud:confluence:${cloudId}:page/${page.id}`;
    fields.push(`${name}: confluencePageContributors(id: $${name}, first: ${MAX_PEOPLE}) {
    ${PAGE_FIELDS}
  }`);
  });

  issues.forEach((issue, index) => {
    const name = `issue${index}`;
    variables[name] = `ari:cloud:jira:${cloudId}:issue/${issue.id}`;
    fields.push(`${name}: jiraWorkItemComments(id: $${name}, first: ${MAX_PEOPLE}, since: "${COMMENTS_SINCE}") {
    ${ISSUE_FIELDS}
  }`);
  });

  const parameters = Object.keys(variables)
    .map((name) => `$${name}: ID!`)
    .join(', ');

  const query = `query ${OPERATION_NAME}(${parameters}) {
  ${fields.join('\n  ')}
}`;

  return { query, variables };
}

// Returns the account IDs found for each page and each work item, in the same order.
export function readContributors(data, pageCount, issueCount) {
  const pageContributors = Array.from({ length: pageCount }, (_, index) =>
    getAccountIds(data[`page${index}`], (user) => user),
  );

  const issueCommenters = Array.from({ length: issueCount }, (_, index) =>
    getAccountIds(data[`issue${index}`], (comment) => comment?.author),
  );

  return { pageContributors, issueCommenters };
}
