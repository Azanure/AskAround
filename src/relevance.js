import { splitIntoWords } from './query.js';

// A title says what a page or work item is about, so a keyword found there
// counts more than one that is only mentioned in the text.
const TITLE_MATCH_POINTS = 3;
const TEXT_MATCH_POINTS = 1;

// Also accepts longer forms, so "certificate" matches "certificates".
function titleContains(title, keyword) {
  return splitIntoWords(title).some((titleWord) => titleWord.startsWith(keyword));
}

// Merges the results of several one-keyword searches into a single list,
// with the most relevant results first.
//
// Each search looks like: { keyword: 'vpn', items: [{ title, url, ... }] }
export function mergeByRelevance(searches) {
  const resultsByUrl = new Map();

  for (const { keyword, items } of searches) {
    for (const item of items) {
      if (!resultsByUrl.has(item.url)) {
        resultsByUrl.set(item.url, { ...item, relevance: 0, matchedKeywords: [] });
      }

      const result = resultsByUrl.get(item.url);
      const points = titleContains(item.title, keyword) ? TITLE_MATCH_POINTS : TEXT_MATCH_POINTS;

      result.relevance += points;
      result.matchedKeywords.push(keyword);
    }
  }

  return [...resultsByUrl.values()].sort((a, b) => b.relevance - a.relevance);
}
