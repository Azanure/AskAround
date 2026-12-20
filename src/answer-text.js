import api, { route } from '@forge/api';
import { readJson } from './atlassian.js';
import { toPlainText } from './plain-text.js';

// Long enough for a detailed answer, short enough to keep the agent focused.
const MAX_TEXT_LENGTH = 4000;

function getPageId(pageUrl) {
  return pageUrl.match(/\/pages\/(\d+)/)?.[1] ?? null;
}

// Runs as the current user, so it only reads pages they are allowed to see.
async function readPageText(pageId) {
  const response = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`);

  const page = await readJson(response, 'Confluence');
  const text = toPlainText(JSON.parse(page.body.atlas_doc_format.value));

  if (text.length <= MAX_TEXT_LENGTH) {
    return text;
  }

  return text.slice(0, MAX_TEXT_LENGTH) + '... (the rest is on the page)';
}

// Adds the text of the page that answers a question. If it can't be read, for
// example because the user has no access, the page is returned without text.
export async function addAnswerText(answerPage) {
  const pageId = getPageId(answerPage.url);

  if (pageId === null) {
    return answerPage;
  }

  try {
    return { ...answerPage, text: await readPageText(pageId) };
  } catch (error) {
    console.error('Reading the answer page failed:', error);
    return answerPage;
  }
}
