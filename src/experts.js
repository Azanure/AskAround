const MAX_EXPERTS = 3;
const MAX_EVIDENCE_PER_EXPERT = 4;

// Points a person earns for each page or work item related to the topic.
const POINTS = {
  wrotePage: 3,
  updatedPage: 2,
  contributedToPage: 1,
  completedIssue: 3,
  assignedIssue: 2,
};

// Lists everyone connected to a page. Each person appears once, with their
// strongest connection: author first, then last editor, then contributor.
function getPageConnections(page) {
  const candidates = [
    { person: page.createdBy, points: POINTS.wrotePage, reason: 'Wrote the page' },
    { person: page.updatedBy, points: POINTS.updatedPage, reason: 'Last updated the page' },
  ];

  for (const contributor of page.contributors) {
    candidates.push({
      person: contributor,
      points: POINTS.contributedToPage,
      reason: 'Contributed to the page',
    });
  }

  const connections = [];
  const includedIds = new Set();

  for (const candidate of candidates) {
    if (candidate.person && !includedIds.has(candidate.person.accountId)) {
      includedIds.add(candidate.person.accountId);
      connections.push({ ...candidate, source: page });
    }
  }

  return connections;
}

function getIssueConnections(issue) {
  if (!issue.assignee) {
    return [];
  }

  if (issue.isDone) {
    return [
      {
        person: issue.assignee,
        points: POINTS.completedIssue,
        reason: 'Completed the work item',
        source: issue,
      },
    ];
  }

  return [
    {
      person: issue.assignee,
      points: POINTS.assignedIssue,
      reason: 'Is assigned to the work item',
      source: issue,
    },
  ];
}

function toExpert(candidate) {
  const strongestFirst = candidate.connections.sort((a, b) => b.points - a.points);

  const evidence = strongestFirst
    .slice(0, MAX_EVIDENCE_PER_EXPERT)
    .map((connection) => ({
      reason: connection.reason,
      title: connection.source.title,
      url: connection.source.url,
    }));

  return {
    accountId: candidate.person.accountId,
    name: candidate.person.name,
    score: candidate.score,
    evidence,
  };
}

// Returns the people with the most points, along with the evidence for each.
// The person asking is left out.
export function rankExperts(pages, issues, askerId) {
  const connections = [
    ...pages.flatMap(getPageConnections),
    ...issues.flatMap(getIssueConnections),
  ];

  const candidates = new Map();

  for (const connection of connections) {
    const person = connection.person;

    if (person.accountId === askerId) {
      continue;
    }

    if (!candidates.has(person.accountId)) {
      candidates.set(person.accountId, { person, score: 0, connections: [] });
    }

    const candidate = candidates.get(person.accountId);
    candidate.score += connection.points;
    candidate.connections.push(connection);
  }

  return [...candidates.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_EXPERTS)
    .map(toExpert);
}
