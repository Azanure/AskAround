import { splitIntoWords } from './query.js';

const MAX_TOPICS = 8;

// A word used in a single question doesn't show a pattern.
const MINIMUM_QUESTIONS = 2;

// Common words in questions that say nothing about the topic.
const IGNORED_WORDS = new Set(
  `about after all an and any are as at be been before by can could do does for from
  get give had has have how if in into is it its know me my need new next no not of on
  or our out should so some someone that the their them there they this to us use used
  want was we week were what when where which who why will with without work would you your`
    .split(/\s+/),
);

// Counts in how many questions each word appears, most frequent first.
export function findTopics(questions) {
  const counts = new Map();

  for (const question of questions) {
    for (const word of new Set(splitIntoWords(question))) {
      if (!IGNORED_WORDS.has(word)) {
        counts.set(word, (counts.get(word) ?? 0) + 1);
      }
    }
  }

  return [...counts]
    .filter(([, count]) => count >= MINIMUM_QUESTIONS)
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, MAX_TOPICS)
    .map(([topic, count]) => ({ topic, questions: count }));
}
