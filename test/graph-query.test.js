import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildContributorsQuery, readContributors } from '../src/graph-query.js';

test('asks about every page and work item in one query', () => {
  const { query, variables } = buildContributorsQuery([{ id: '12' }], [{ id: '34' }], 'site-id');

  assert.match(query, /^query askaround_findContributors\(\$page0: ID!, \$issue0: ID!\)/);
  assert.deepEqual(variables, {
    page0: 'ari:cloud:confluence:site-id:page/12',
    issue0: 'ari:cloud:jira:site-id:issue/34',
  });
});

test('lists each person once per page and per work item', () => {
  const ana = { accountId: 'ana-id' };
  const comment = { node: { author: ana } };

  const contributors = readContributors(
    {
      page0: { edges: [{ node: ana }, { node: { accountId: 'ben-id' } }] },
      issue0: { edges: [comment, comment, { node: { author: null } }] },
    },
    1,
    1,
  );

  assert.deepEqual(contributors.pageContributors, [['ana-id', 'ben-id']]);
  assert.deepEqual(contributors.issueCommenters, [['ana-id']]);
});

test('finds nobody for the parts the graph could not answer', () => {
  const contributors = readContributors({ page0: null }, 2, 1);

  assert.deepEqual(contributors.pageContributors, [[], []]);
  assert.deepEqual(contributors.issueCommenters, [[]]);
});
