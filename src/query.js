const MAX_KEYWORDS = 6;

// "it" is also here because the name of the IT department can't be told apart
// from the ordinary word in a search.
const FILLER_WORDS = new Set([
  'an', 'and', 'are', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from',
  'get', 'how', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'our', 'the',
  'to', 'we', 'what', 'when', 'where', 'who', 'with', 'you', 'your',
]);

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

// Filler words would match almost every page. If there is nothing else to
// search for, they are kept.
export function extractKeywords(text) {
  const uniqueWords = [...new Set(splitIntoWords(text))];
  const usefulWords = uniqueWords.filter((word) => !FILLER_WORDS.has(word));
  const keywords = usefulWords.length > 0 ? usefulWords : uniqueWords;

  return keywords.slice(0, MAX_KEYWORDS);
}
