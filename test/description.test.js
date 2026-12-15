import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildQuestionDescription, toLinks, toListItems } from '../src/description.js';

function findHeadings(description) {
  return description.content
    .filter((node) => node.type === 'heading')
    .map((node) => node.content[0].text);
}

test('splits questions into one item per line, without list markers', () => {
  const items = toListItems('1. Can it be renewed remotely?\n\n- Who approves it?\n* How long does it take?');

  assert.deepEqual(items, [
    'Can it be renewed remotely?',
    'Who approves it?',
    'How long does it take?',
  ]);
});

test('keeps only web addresses from the links', () => {
  const links = toLinks('https://example.com/a and https://example.com/b');

  assert.deepEqual(links, ['https://example.com/a', 'https://example.com/b']);
});

test('removes backticks around links and repeated links', () => {
  const links = toLinks('```https://example.com/a``` and `https://example.com/a`');

  assert.deepEqual(links, ['https://example.com/a']);
});

test('leaves out the parts that are empty', () => {
  const description = buildQuestionDescription({
    question: 'How do we renew a VPN certificate?',
    questions: ['Can it be renewed remotely?'],
    sources: [],
  });

  assert.deepEqual(findHeadings(description), ['Question', 'Questions for you']);
});

test('makes web addresses clickable', () => {
  const description = buildQuestionDescription({
    question: 'See https://example.com/vpn for the setup.',
    questions: ['Is this page up to date?'],
    sources: [],
  });

  const questionText = description.content[1].content;

  assert.equal(questionText[0].text, 'See ');
  assert.equal(questionText[1].text, 'https://example.com/vpn');
  assert.equal(questionText[1].marks[0].attrs.href, 'https://example.com/vpn');
  assert.equal(questionText[2].text, ' for the setup.');
});
