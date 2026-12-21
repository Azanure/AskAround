import api, { route } from '@forge/api';
import { readJson } from './atlassian.js';
import { searchExperts } from './expert-search.js';
import { findAccessProblem, getQuestion, getWaitingPeople } from './question.js';

// Returns the account IDs of everyone the question was assigned to before.
async function getPastExperts(issueKey) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/changelog?maxResults=100`);

  const data = await readJson(response, 'Jira');

  return data.values
    .flatMap((change) => change.items)
    .filter((item) => item.field === 'assignee' && item.from)
    .map((item) => item.from);
}

// Suggests who could answer instead of the current expert. The people waiting
// for the answer and those who already passed the question on are left out.
export async function suggestColleagues(request) {
  const { accountId, extension } = request.context;
  const question = await getQuestion(extension.issue.key);

  if (findAccessProblem(question, accountId) !== null) {
    return [];
  }

  const pastExperts = await getPastExperts(question.issueKey);
  const excludedIds = [accountId, ...getWaitingPeople(question), ...pastExperts];
  const { experts } = await searchExperts(question.question, excludedIds);

  return experts.map((expert) => ({
    accountId: expert.accountId,
    name: expert.name,
    evidence: expert.evidence[0],
  }));
}
