import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractKeywords } from '../src/query.js';

test('removes quotes and symbols that could change the query', () => {
  const keywords = extractKeywords('billing" OR space = "HR');

  assert.deepEqual(keywords, ['billing', 'space', 'hr']);
});

test('leaves out filler words', () => {
  const keywords = extractKeywords('How do I get a new laptop from IT');

  assert.deepEqual(keywords, ['new', 'laptop']);
});

test('keeps filler words when there is nothing else', () => {
  assert.deepEqual(extractKeywords('IT'), ['it']);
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
