import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSelfOption, preferAvailable, rankExperts } from '../src/experts.js';
import { mergeByRelevance } from '../src/relevance.js';

const ana = { accountId: 'ana-id', name: 'Ana' };
const ben = { accountId: 'ben-id', name: 'Ben' };
const asker = { accountId: 'asker-id', name: 'Asker' };

function createPage(details) {
  return {
    title: 'VPN setup',
    url: '/vpn-setup',
    relevance: 1,
    createdBy: null,
    updatedBy: null,
    contributors: [],
    ...details,
  };
}

function createIssue(details) {
  return {
    title: 'IT-1: Renew certificate',
    url: '/browse/IT-1',
    relevance: 1,
    isDone: false,
    assignee: null,
    ...details,
  };
}

test('ranks the person with the most points first', () => {
  const pages = [createPage({ createdBy: ana, updatedBy: ben })];
  const issues = [createIssue({ assignee: ben, isDone: true })];

  const experts = rankExperts(pages, issues, [asker.accountId]);

  assert.equal(experts.length, 2);
  assert.equal(experts[0].name, 'Ben');
  assert.equal(experts[0].score, 5);
  assert.equal(experts[0].evidence.length, 2);
  assert.equal(experts[1].name, 'Ana');
  assert.equal(experts[1].score, 3);
});

test('leaves out everyone who is excluded', () => {
  const pages = [createPage({ createdBy: ana, updatedBy: ben })];

  const experts = rankExperts(pages, [], [asker.accountId, ana.accountId]);

  assert.deepEqual(experts.map((expert) => expert.name), ['Ben']);
});

test('does not count canceled work as experience', () => {
  const issues = [
    createIssue({ assignee: ana, isDone: true, isCanceled: true }),
    createIssue({ assignee: ben, isDone: true }),
  ];

  const experts = rankExperts([], issues, [asker.accountId]);

  assert.deepEqual(experts.map((expert) => expert.name), ['Ben']);
});

test('ignores results that are much less relevant than the best one', () => {
  const pages = [createPage({ relevance: 3, createdBy: ana })];
  const issues = [
    createIssue({ relevance: 1, assignee: ben, isDone: true }),
    createIssue({ relevance: 1, assignee: ben, isDone: true }),
    createIssue({ relevance: 1, assignee: ben, isDone: true }),
    createIssue({ relevance: 1, assignee: ben, isDone: true }),
  ];

  const experts = rankExperts(pages, issues, [asker.accountId]);

  assert.equal(experts.length, 1);
  assert.equal(experts[0].name, 'Ana');
});

test('leaves out people with much weaker evidence than the best one', () => {
  const pages = [createPage({ createdBy: ana, contributors: [ben] })];

  const experts = rankExperts(pages, [], [asker.accountId]);

  assert.equal(experts.length, 1);
  assert.equal(experts[0].name, 'Ana');
});

test('counts a person only once per page', () => {
  const pages = [createPage({ createdBy: ana, updatedBy: ana, contributors: [ana] })];

  const experts = rankExperts(pages, [], [asker.accountId]);

  assert.equal(experts.length, 1);
  assert.equal(experts[0].score, 3);
});

test('leaves out the person asking', () => {
  const pages = [createPage({ createdBy: asker })];

  const experts = rankExperts(pages, [], [asker.accountId]);

  assert.deepEqual(experts, []);
});

test('offers the person asking only when nobody else is found', () => {
  assert.deepEqual(getSelfOption([], asker.accountId), { accountId: asker.accountId });
  assert.equal(getSelfOption([ana], asker.accountId), undefined);
  assert.equal(getSelfOption([], undefined), undefined);
});

test('ignores open AskAround questions, but counts answered ones', () => {
  const issues = [
    createIssue({ url: '/browse/ASK-1', assignee: ana, isAskAroundQuestion: true }),
    createIssue({ url: '/browse/ASK-2', assignee: ben, isAskAroundQuestion: true, isDone: true }),
  ];

  const experts = rankExperts([], issues, [asker.accountId]);

  assert.equal(experts.length, 1);
  assert.equal(experts[0].name, 'Ben');
});

test('counts people who commented, except the reporter and the assignee', () => {
  const cleo = { accountId: 'cleo-id', name: 'Cleo' };
  const issues = [createIssue({ reporter: ana, commenters: [ana, cleo, asker] })];

  const experts = rankExperts([], issues, [asker.accountId]);

  assert.equal(experts.length, 1);
  assert.equal(experts[0].name, 'Cleo');
  assert.equal(experts[0].evidence[0].reason, 'Commented on the work item');

  const assignedIssue = createIssue({ assignee: cleo, commenters: [cleo] });
  assert.equal(rankExperts([], [assignedIssue], [asker.accountId])[0].score, 2);
});

test('does not suggest someone only because of a common word', () => {
  const vpnPage = { title: 'VPN Troubleshooting', url: '/vpn' };
  const setupIssues = Array.from({ length: 9 }, (_, index) => ({
    title: `Laptop setup for new hire ${index}`,
    url: `/setup-${index}`,
  }));

  const pages = mergeByRelevance([{ keyword: 'vpn', items: [vpnPage] }]).map((page) => ({
    ...page,
    createdBy: { accountId: 'ada', name: 'Ada' },
    updatedBy: null,
    contributors: [],
  }));

  const issues = mergeByRelevance([
    { keyword: 'vpn', items: [] },
    { keyword: 'setup', items: setupIssues },
  ]).map((issue) => ({
    ...issue,
    isDone: true,
    assignee: { accountId: 'mitch', name: 'Mitch' },
    reporter: null,
  }));

  // The two lists come from separate searches, as in the app. The Jira
  // results only match the common word, so Ada must come first.
  const experts = rankExperts(pages, issues, ['ion']);
  assert.equal(experts[0].name, 'Ada');
});

test('puts people with many open questions last', () => {
  const experts = preferAvailable([
    { name: 'Ana', openQuestions: 3 },
    { name: 'Ben', openQuestions: 2 },
    { name: 'Cleo' },
  ]);

  assert.deepEqual(
    experts.map((expert) => [expert.name, expert.isBusy]),
    [
      ['Ben', false],
      ['Cleo', false],
      ['Ana', true],
    ],
  );
});

test('ignores work items without an assignee', () => {
  const experts = rankExperts([], [createIssue()], [asker.accountId]);

  assert.deepEqual(experts, []);
});
