import api, { route } from '@forge/api';
import { readJson, toPerson } from './atlassian.js';

const MAX_RESULTS = 25;

// Extra details that Confluence only returns on request.
const EXPANDED_FIELDS = [
  'content.space',
  'content.history.lastUpdated',
  'content.history.contributors.publishers',
].join(',');

// Confluence surrounds matching words with @@@hl@@@ and @@@endhl@@@.
function cleanExcerpt(excerpt) {
  if (!excerpt) {
    return '';
  }

  return excerpt
    .replaceAll('@@@hl@@@', '')
    .replaceAll('@@@endhl@@@', '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toPage(result, siteUrl) {
  const content = result.content;
  const history = content.history;
  const publishers = history?.contributors?.publishers?.users ?? [];

  return {
    id: content.id,
    title: content.title,
    url: siteUrl + content._links.webui,
    space: content.space?.name,
    excerpt: cleanExcerpt(result.excerpt),
    createdBy: toPerson(history?.createdBy),
    updatedBy: toPerson(history?.lastUpdated?.by),
    updatedAt: history?.lastUpdated?.when,
    contributors: publishers.map(toPerson).filter((person) => person !== null),
  };
}

// Runs as the current user, so it only finds pages they are allowed to see.
export async function searchConfluence(keyword) {
  const cql = `type in (page, blogpost) AND text ~ "${keyword}"`;
  const url = route`/wiki/rest/api/search?cql=${cql}&limit=${MAX_RESULTS}&expand=${EXPANDED_FIELDS}`;

  const response = await api.asUser().requestConfluence(url);
  const data = await readJson(response, 'Confluence');
  const siteUrl = data._links.base;

  return data.results
    .filter((result) => result.content)
    .map((result) => toPage(result, siteUrl));
}
