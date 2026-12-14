import { searchConfluence } from './confluence.js';
import { searchJira } from './jira.js';
import { buildTextFilter, extractWords } from './query.js';

// Looks for results that contain every word.
// If there are none, accepts results that contain at least one of the words.
async function searchWithFallback(searchProduct, words) {
  const exactResults = await searchProduct(buildTextFilter(words, 'AND'));

  if (exactResults.length > 0) {
    return { items: exactResults, matched: 'all words' };
  }

  const looseResults = await searchProduct(buildTextFilter(words, 'OR'));
  return { items: looseResults, matched: 'some words' };
}

// Searches Confluence and Jira at the same time.
// If one of them fails, the other's results are still returned and the failure
// is listed in "warnings".
export async function search(keywords) {
  const words = extractWords(keywords);

  const results = {
    pages: [],
    pagesMatched: null,
    issues: [],
    issuesMatched: null,
    warnings: [],
  };

  if (words.length === 0) {
    results.warnings.push('No usable keywords were given.');
    return results;
  }

  const [confluence, jira] = await Promise.allSettled([
    searchWithFallback(searchConfluence, words),
    searchWithFallback(searchJira, words),
  ]);

  if (confluence.status === 'fulfilled') {
    results.pages = confluence.value.items;
    results.pagesMatched = confluence.value.matched;
  } else {
    results.warnings.push(confluence.reason.message);
  }

  if (jira.status === 'fulfilled') {
    results.issues = jira.value.items;
    results.issuesMatched = jira.value.matched;
  } else {
    results.warnings.push(jira.reason.message);
  }

  return results;
}
