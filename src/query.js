const MAX_WORDS = 6;

// Splits text into unique lowercase words.
// Everything except letters and digits is removed, so the words are safe to
// place between quotes in a search query.
export function extractWords(text) {
  if (!text) {
    return [];
  }

  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((word) => word.length > 1);

  const uniqueWords = [...new Set(words)];
  return uniqueWords.slice(0, MAX_WORDS);
}

// Builds a filter such as: (text ~ "vpn" AND text ~ "certificate")
// The same syntax works in Confluence (CQL) and Jira (JQL).
export function buildTextFilter(words, operator) {
  const conditions = words.map((word) => `text ~ "${word}"`);
  return `(${conditions.join(` ${operator} `)})`;
}
