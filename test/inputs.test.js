import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toText } from '../src/inputs.js';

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
