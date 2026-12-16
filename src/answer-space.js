import api, { route } from '@forge/api';
import { readJson } from './atlassian.js';

// The Confluence space that receives the answers. It can be changed per
// environment with: forge variables set ANSWERS_SPACE_KEY <key>
const DEFAULT_SPACE_KEY = 'ANSWERS';

async function getSpaceId() {
  const spaceKey = process.env.ANSWERS_SPACE_KEY ?? DEFAULT_SPACE_KEY;

  const response = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/spaces?keys=${spaceKey}`);

  const data = await readJson(response, 'Confluence');

  if (data.results.length === 0) {
    throw new Error(`The Confluence space ${spaceKey} does not exist, or you cannot see it.`);
  }

  return data.results[0].id;
}

// Creates the page as the current user, so the expert is its author.
export async function createPage(title, content) {
  const spaceId = await getSpaceId();

  const response = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      spaceId,
      status: 'current',
      title,
      body: {
        representation: 'atlas_doc_format',
        value: JSON.stringify(content),
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error(`Creating the page failed: ${response.status} ${details}`);

    if (details.includes('same TITLE') || details.includes('already exists')) {
      throw new Error('A page with this title already exists. Please choose another title.');
    }

    throw new Error('Confluence could not create the page. Please try again.');
  }

  const page = await response.json();

  return {
    title: page.title,
    url: page._links.base + page._links.webui,
  };
}
