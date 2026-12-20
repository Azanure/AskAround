import api, { route } from '@forge/api';
import { getSiteUrl } from './jira.js';
import { getPageId, isOnSite } from './page-link.js';

// Finds the page behind a link pasted by the expert. It runs as the expert, so
// it only finds pages they can see. The errors are shown to them in the panel.
export async function findExistingPage(address) {
  const siteUrl = await getSiteUrl();

  if (!isOnSite(address, siteUrl)) {
    throw new Error(`Please paste the link of a Confluence page on ${siteUrl}.`);
  }

  const pageId = getPageId(address);

  if (pageId === null) {
    throw new Error(
      'This is not the full link of a Confluence page. Open the page and copy its address from the browser.',
    );
  }

  const response = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${pageId}`);

  if (!response.ok) {
    const details = await response.text();
    console.error(`Reading the linked page failed: ${response.status} ${details}`);
    throw new Error('This page could not be found, or you do not have access to it.');
  }

  const page = await response.json();

  if (page.status !== 'current') {
    throw new Error('This page is not published. Please link a published page.');
  }

  return {
    title: page.title,
    url: page._links.base + page._links.webui,
  };
}
