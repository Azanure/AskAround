import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toIssueKey, toText } from '../src/inputs.js';

test('finds the work item key in a key, a title or a link', () => {
  assert.equal(toIssueKey('ask-4'), 'ASK-4');
  assert.equal(toIssueKey('ASK-4: How do I get access?'), 'ASK-4');
  assert.equal(toIssueKey('https://team-7.atlassian.net/browse/ASK-4'), 'ASK-4');
});

test('returns no key when there is none', () => {
  assert.equal(toIssueKey('the VPN question'), null);
  assert.equal(toIssueKey(undefined), null);
});

test('keeps text as it is, without surrounding spaces', () => {
  assert.equal(toText('  Urgent, needed by tomorrow  '), 'Urgent, needed by tomorrow');
});

test('puts each item of a list on its own line', () => {
  assert.equal(toText(['First question?', 'Second question?']), 'First question?\nSecond question?');
});

test('ignores values that are neither text nor a list', () => {
  assert.equal(toText({ cloudId: 'abc' }), '');
  assert.equal(toText(undefined), '');
});
