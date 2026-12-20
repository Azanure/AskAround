import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanSetup, DEFAULT_SETUP, findSetupProblem } from '../src/setup-rules.js';

test('accepts the default project and space', () => {
  assert.equal(findSetupProblem(DEFAULT_SETUP), null);
});

test('turns the project key into capitals and removes spaces', () => {
  const setup = cleanSetup({ ...DEFAULT_SETUP, projectKey: ' qna ', spaceName: ' Answers ' });

  assert.equal(setup.projectKey, 'QNA');
  assert.equal(setup.spaceName, 'Answers');
});

test('refuses keys that Jira or Confluence would refuse', () => {
  assert.notEqual(findSetupProblem({ ...DEFAULT_SETUP, projectKey: '1ASK' }), null);
  assert.notEqual(findSetupProblem({ ...DEFAULT_SETUP, projectKey: 'A' }), null);
  assert.notEqual(findSetupProblem({ ...DEFAULT_SETUP, spaceKey: 'MY-ANSWERS' }), null);
});

test('refuses empty names', () => {
  assert.notEqual(findSetupProblem(cleanSetup({ ...DEFAULT_SETUP, projectName: '  ' })), null);
  assert.notEqual(findSetupProblem(cleanSetup({ ...DEFAULT_SETUP, spaceName: '' })), null);
});
