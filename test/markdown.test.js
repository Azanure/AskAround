import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markdownToDocument } from '../src/markdown.js';
import { toPlainText } from '../src/plain-text.js';

test('converts headings, paragraphs and lists', () => {
  const document = markdownToDocument(
    ['Ask IT first.', '', '## Steps', '1. Open the portal', '2. Send the form', '', '- A tip'].join('\n'),
  );

  assert.deepEqual(
    document.content.map((block) => block.type),
    ['paragraph', 'heading', 'orderedList', 'bulletList'],
  );
  assert.equal(document.content[1].attrs.level, 4);
  assert.equal(document.content[2].content.length, 2);
});

test('keeps a numbered list together when blank lines separate its items', () => {
  const document = markdownToDocument('1. First\n\n2. Second');

  assert.equal(document.content.length, 1);
  assert.equal(document.content[0].content.length, 2);
});

test('converts bold text, code and links', () => {
  const document = markdownToDocument('Run `vpn` in the **admin** [portal](https://example.com/a).');

  assert.deepEqual(document.content[0].content, [
    { type: 'text', text: 'Run ' },
    { type: 'text', text: 'vpn', marks: [{ type: 'code' }] },
    { type: 'text', text: ' in the ' },
    { type: 'text', text: 'admin', marks: [{ type: 'strong' }] },
    { type: 'text', text: ' ' },
    {
      type: 'text',
      text: 'portal',
      marks: [{ type: 'link', attrs: { href: 'https://example.com/a' } }],
    },
    { type: 'text', text: '.' },
  ]);
});

test('keeps code blocks unchanged', () => {
  const document = markdownToDocument('```\n# not a heading\n- not a list\n```');

  assert.equal(document.content.length, 1);
  assert.equal(document.content[0].type, 'codeBlock');
  assert.equal(document.content[0].content[0].text, '# not a heading\n- not a list');
});

test('returns an empty document for empty text', () => {
  assert.deepEqual(markdownToDocument('').content, []);
});

test('turns a document back into readable text', () => {
  const document = markdownToDocument(
    'Ask [IT](https://example.com/it).\n\n1. Open the portal\n2. Send the form',
  );

  assert.equal(
    toPlainText(document),
    'Ask IT (https://example.com/it).\n1. Open the portal\n2. Send the form',
  );
});

test('returns empty text when there is no document', () => {
  assert.equal(toPlainText(null), '');
  assert.equal(toPlainText(undefined), '');
});
