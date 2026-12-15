import { searchConfluence } from './confluence.js';
import { searchJira } from './jira.js';
import { extractKeywords } from './query.js';
import { mergeByRelevance } from './relevance.js';

// Searches for each keyword separately, to know which ones a result contains.
async function searchEachKeyword(searchProduct, keywords) {
  const searches = await Promise.all(
    keywords.map(async (keyword) => ({
      keyword,
      items: await searchProduct(keyword),
    })),
  );

  return mergeByRelevance(searches);
}

// Searches Confluence and Jira at the same time.
// If one of them fails, the other's results are still returned and the failure
// is listed in "warnings".
export async function search(text) {
  const keywords = extractKeywords(text);

  const results = {
    pages: [],
    issues: [],
    warnings: [],
  };

  if (keywords.length === 0) {
    results.warnings.push('No usable keywords were given.');
    return results;
  }

  const [confluence, jira] = await Promise.allSettled([
    searchEachKeyword(searchConfluence, keywords),
    searchEachKeyword(searchJira, keywords),
  ]);

  if (confluence.status === 'fulfilled') {
    results.pages = confluence.value;
  } else {
    results.warnings.push(confluence.reason.message);
  }

  if (jira.status === 'fulfilled') {
    results.issues = jira.value;
  } else {
    results.warnings.push(jira.reason.message);
  }

  return results;
}
