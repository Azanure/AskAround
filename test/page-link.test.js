import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPageId, isOnSite } from '../src/page-link.js';

const SITE = 'https://example.atlassian.net';

test('finds the page ID in the address of a page', () => {
  assert.equal(getPageId(`${SITE}/wiki/spaces/IT/pages/12345/VPN+setup`), '12345');
  assert.equal(getPageId(`${SITE}/wiki/spaces/IT/pages/edit-v2/12345`), '12345');
});

test('returns no page ID for other addresses', () => {
  assert.equal(getPageId(`${SITE}/wiki/spaces/IT/overview`), null);
  assert.equal(getPageId(`${SITE}/browse/ASK-4`), null);
  assert.equal(getPageId(''), null);
});

test('only accepts addresses on the same site', () => {
  assert.equal(isOnSite(`${SITE}/wiki/spaces/IT/pages/12345`, SITE), true);
  assert.equal(isOnSite('https://other.atlassian.net/wiki/spaces/IT/pages/12345', SITE), false);
  assert.equal(isOnSite('not an address', SITE), false);
});
