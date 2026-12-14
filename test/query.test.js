import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTextFilter, extractWords } from '../src/query.js';

test('removes quotes and symbols that could change the query', () => {
  const words = extractWords('billing" OR space = "HR');

  assert.deepEqual(words, ['billing', 'or', 'space', 'hr']);
});

test('keeps accented letters and removes duplicates', () => {
  const words = extractWords('Équipe équipe paiement');

  assert.deepEqual(words, ['équipe', 'paiement']);
});

test('returns no words when the text is missing', () => {
  assert.deepEqual(extractWords(undefined), []);
});

test('builds a filter that requires every word', () => {
  const filter = buildTextFilter(['vpn', 'certificate'], 'AND');

  assert.equal(filter, '(text ~ "vpn" AND text ~ "certificate")');
});
