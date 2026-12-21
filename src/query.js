const MAX_KEYWORDS = 6;

// Words that say nothing about the topic. "it" is one of them, because the name of the IT department can't be told apart
// from the ordinary word in a search.
export const COMMON_WORDS = new Set(
  `about after all an and any are as at be been before by can could do does for from
  get give had has have how if in into is it its know me my need new next no not of on
  or our out should so some someone that the their them there they this to up us use used
  want was we week were what when where which who why will with without would you your`
    .split(/\s+/),
);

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

// Common words would match almost every page. If there is nothing else to
// search for, they are kept.
export function extractKeywords(text) {
  const uniqueWords = [...new Set(splitIntoWords(text))];
  const usefulWords = uniqueWords.filter((word) => !COMMON_WORDS.has(word));
  const keywords = usefulWords.length > 0 ? usefulWords : uniqueWords;

  return keywords.slice(0, MAX_KEYWORDS);
}
