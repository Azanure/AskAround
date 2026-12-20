import { splitIntoWords } from './query.js';

// A title says what a page or work item is about, so a keyword found there
// counts more than one that is only mentioned in the text.
const TITLE_MATCH_POINTS = 3;
const TEXT_MATCH_POINTS = 1;

// Also accepts longer forms, so "certificate" matches "certificates".
function titleContains(title, keyword) {
  return splitIntoWords(title).some((titleWord) => titleWord.startsWith(keyword));
}

// A keyword found in almost every result, such as "setup", says little about
// the topic. A keyword found in a few results, such as "vpn", says a lot.
// Returns 1 for a keyword found in a single result, and less the more
// results contain it.
function getRarity(resultCount, totalResults) {
  return Math.log2(1 + totalResults / resultCount) / Math.log2(1 + totalResults);
}

function countDistinctResults(searches) {
  const urls = searches.flatMap(({ items }) => items.map((item) => item.url));
  return new Set(urls).size;
}

// Merges the results of several one-keyword searches into a single list,
// with the most relevant results first.
//
// Each search looks like: { keyword: 'vpn', items: [{ title, url, ... }] }
export function mergeByRelevance(searches) {
  const totalResults = countDistinctResults(searches);
  const resultsByUrl = new Map();

  for (const { keyword, items } of searches) {
    const rarity = getRarity(items.length, totalResults);

    for (const item of items) {
      if (!resultsByUrl.has(item.url)) {
        resultsByUrl.set(item.url, { ...item, relevance: 0, matchedKeywords: [] });
      }

      const result = resultsByUrl.get(item.url);
      const points = titleContains(item.title, keyword) ? TITLE_MATCH_POINTS : TEXT_MATCH_POINTS;

      result.relevance += points * rarity;
      result.matchedKeywords.push(keyword);
    }
  }

  return [...resultsByUrl.values()].sort((a, b) => b.relevance - a.relevance);
}
