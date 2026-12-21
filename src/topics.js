import { COMMON_WORDS, splitIntoWords } from './query.js';

const MAX_TOPICS = 8;

// A word used in a single question doesn't show a pattern.
const MINIMUM_QUESTIONS = 2;

// "Work" helps in a search, but it isn't a topic: almost every question is about it.
const IGNORED_WORDS = new Set([...COMMON_WORDS, 'work']);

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
