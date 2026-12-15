import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDocument, hasText, paragraph } from '../src/adf.js';
import { buildAnswerPage } from '../src/answer-page.js';

test('places the answer between the question and its source', () => {
  const answer = createDocument([paragraph('Ask IT for a temporary certificate.')]);

  const page = buildAnswerPage({
    question: 'How do we renew a VPN certificate?',
    answer,
    expertName: 'Ana',
    issueKey: 'ASK-1',
  });

  const texts = page.content.map((node) => node.content[0].text);

  assert.deepEqual(texts, [
    'Question',
    'How do we renew a VPN certificate?',
    'Answer',
    'Ask IT for a temporary certificate.',
    'Source',
    'Answered by Ana in ASK-1.',
  ]);
});

test('recognizes an empty answer', () => {
  assert.equal(hasText(null), false);
  assert.equal(hasText(createDocument([{ type: 'paragraph' }])), false);
  assert.equal(hasText(createDocument([paragraph('   ')])), false);
});

test('finds text inside nested content', () => {
  const answer = createDocument([
    {
      type: 'bulletList',
      content: [{ type: 'listItem', content: [paragraph('First step')] }],
    },
  ]);

  assert.equal(hasText(answer), true);
});
