const MAX_EXPERTS = 3;
const MAX_EVIDENCE_PER_EXPERT = 4;

// Results and people scoring below half of the best one are left out.
// One good suggestion is better than one good and two poor ones.
const MINIMUM_SHARE_OF_BEST = 0.5;

// People with this many open questions are only suggested after the others.
const MANY_OPEN_QUESTIONS = 3;

// How strongly each kind of involvement suggests that a person knows the topic.
const INVOLVEMENT_POINTS = {
  wrotePage: 3,
  updatedPage: 2,
  contributedToPage: 1,
  completedIssue: 3,
  assignedIssue: 2,
  commentedOnIssue: 1,
};

// Lists everyone connected to a page. Each person appears once, with their
// strongest connection: author first, then last editor, then contributor.
function getPageConnections(page) {
  const candidates = [
    {
      person: page.createdBy,
      points: INVOLVEMENT_POINTS.wrotePage,
      reason: 'Wrote the page',
    },
    {
      person: page.updatedBy,
      points: INVOLVEMENT_POINTS.updatedPage,
      reason: 'Last updated the page',
    },
  ];

  for (const contributor of page.contributors) {
    candidates.push({
      person: contributor,
      points: INVOLVEMENT_POINTS.contributedToPage,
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

function getAssigneeConnections(issue) {
  // Work that was canceled doesn't show that the assignee knows how to do it.
  if (!issue.assignee || issue.isCanceled) {
    return [];
  }

  // Being asked a question through AskAround doesn't show that someone knows
  // the answer. It only counts once they have answered it.
  if (issue.isAskAroundQuestion && !issue.isDone) {
    return [];
  }

  if (issue.isDone) {
    return [
      {
        person: issue.assignee,
        points: INVOLVEMENT_POINTS.completedIssue,
        reason: 'Completed the work item',
        source: issue,
      },
    ];
  }

  return [
    {
      person: issue.assignee,
      points: INVOLVEMENT_POINTS.assignedIssue,
      reason: 'Is assigned to the work item',
      source: issue,
    },
  ];
}

// The assignee already has a stronger connection, and the reporter is usually
// the one who needed help.
function getCommenterConnections(issue) {
  const excludedIds = [issue.assignee?.accountId, issue.reporter?.accountId];

  return (issue.commenters ?? [])
    .filter((commenter) => !excludedIds.includes(commenter.accountId))
    .map((commenter) => ({
      person: commenter,
      points: INVOLVEMENT_POINTS.commentedOnIssue,
      reason: 'Commented on the work item',
      source: issue,
    }));
}

function getIssueConnections(issue) {
  return [...getAssigneeConnections(issue), ...getCommenterConnections(issue)];
}

function getScore(connection) {
  return connection.points * connection.source.relevance;
}

// Removes the items whose score is too far below the highest score.
function keepStrongest(items, getItemScore) {
  const bestScore = Math.max(0, ...items.map(getItemScore));
  const minimumScore = bestScore * MINIMUM_SHARE_OF_BEST;

  return items.filter((item) => getItemScore(item) >= minimumScore);
}

function toExpert(candidate) {
  const strongestFirst = candidate.connections.sort((a, b) => getScore(b) - getScore(a));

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

// Puts the people who already have many questions to answer last. The order
// stays the same otherwise.
export function preferAvailable(experts) {
  const withAvailability = experts.map((expert) => ({
    ...expert,
    isBusy: (expert.openQuestions ?? 0) >= MANY_OPEN_QUESTIONS,
  }));

  return withAvailability.sort((a, b) => Number(a.isBusy) - Number(b.isBusy));
}

// When nobody else is found, the person asking can send the question to
// themselves. Someone alone on a site can then still try every step.
export function getSelfOption(experts, askerId) {
  if (experts.length > 0 || !askerId) {
    return undefined;
  }

  return { accountId: askerId };
}

// Returns the people most likely to know the topic, with the evidence for each.
// The people in "excludedIds" are left out, such as the person asking.
export function rankExperts(pages, issues, excludedIds) {
  const connections = [
    ...pages.flatMap(getPageConnections),
    ...issues.flatMap(getIssueConnections),
  ].filter((connection) => !excludedIds.includes(connection.person.accountId));

  const relevantConnections = keepStrongest(
    connections,
    (connection) => connection.source.relevance,
  );

  const candidates = new Map();

  for (const connection of relevantConnections) {
    const person = connection.person;

    if (!candidates.has(person.accountId)) {
      candidates.set(person.accountId, { person, score: 0, connections: [] });
    }

    const candidate = candidates.get(person.accountId);
    candidate.score += getScore(connection);
    candidate.connections.push(connection);
  }

  return keepStrongest([...candidates.values()], (candidate) => candidate.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_EXPERTS)
    .map(toExpert);
}
