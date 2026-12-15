import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeByRelevance } from '../src/relevance.js';

const vpnPage = { title: 'VPN Troubleshooting', url: '/vpn' };
const stockPage = { title: 'Stock FAQs', url: '/stock' };

test('a title match beats several matches in the text', () => {
  const results = mergeByRelevance([
    { keyword: 'certificate', items: [stockPage] },
    { keyword: 'expired', items: [stockPage] },
    { keyword: 'vpn', items: [vpnPage] },
  ]);

  assert.equal(results[0].title, 'VPN Troubleshooting');
  assert.equal(results[0].relevance, 3);
  assert.equal(results[1].title, 'Stock FAQs');
  assert.equal(results[1].relevance, 2);
});

test('lists a result once, with every keyword it matched', () => {
  const results = mergeByRelevance([
    { keyword: 'vpn', items: [vpnPage] },
    { keyword: 'connection', items: [vpnPage] },
  ]);

  assert.equal(results.length, 1);
  assert.deepEqual(results[0].matchedKeywords, ['vpn', 'connection']);
});

test('recognizes a longer form of the keyword in a title', () => {
  const page = { title: 'Renewing certificates', url: '/certificates' };
  const results = mergeByRelevance([{ keyword: 'certificate', items: [page] }]);

  assert.equal(results[0].relevance, 3);
});
