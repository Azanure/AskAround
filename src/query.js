const MAX_KEYWORDS = 6;

// Splits text into lowercase words. Everything except letters and digits is
// removed, so the words are safe to place between quotes in a search query.
export function splitIntoWords(text) {
  if (!text) {
    return [];
  }

  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((word) => word.length > 1);
}

export function extractKeywords(text) {
  const uniqueWords = [...new Set(splitIntoWords(text))];
  return uniqueWords.slice(0, MAX_KEYWORDS);
}
