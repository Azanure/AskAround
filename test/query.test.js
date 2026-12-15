import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractKeywords } from '../src/query.js';

test('removes quotes and symbols that could change the query', () => {
  const keywords = extractKeywords('billing" OR space = "HR');

  assert.deepEqual(keywords, ['billing', 'or', 'space', 'hr']);
});

test('keeps accented letters and removes duplicates', () => {
  const keywords = extractKeywords('Équipe équipe paiement');

  assert.deepEqual(keywords, ['équipe', 'paiement']);
});

test('returns no keywords when the text is missing', () => {
  assert.deepEqual(extractKeywords(undefined), []);
});

test('keeps at most six keywords', () => {
  const keywords = extractKeywords('one two three four five six seven');

  assert.equal(keywords.length, 6);
});
