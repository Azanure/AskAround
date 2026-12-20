import api from '@forge/api';
import { listQuestions } from './question-list.js';
import { needsAnswer } from './question.js';

// Counts the questions that each person still has to answer.
async function countOpenQuestions(accountIds) {
  const people = accountIds.map((accountId) => `"${accountId}"`).join(', ');
  const filter = `statusCategory != Done AND assignee in (${people})`;
  const questions = await listQuestions(api.asUser(), filter);

  const counts = new Map();

  for (const question of questions.filter(needsAnswer)) {
    const accountId = question.expert?.accountId;
    counts.set(accountId, (counts.get(accountId) ?? 0) + 1);
  }

  return counts;
}

// Adds "openQuestions" to each expert. Without it, the experts are still useful,
// so a failure only adds a warning.
export async function addOpenQuestions(experts, warnings) {
  if (experts.length === 0) {
    return { experts, warnings };
  }

  try {
    const counts = await countOpenQuestions(experts.map((expert) => expert.accountId));

    return {
      experts: experts.map((expert) => ({
        ...expert,
        openQuestions: counts.get(expert.accountId) ?? 0,
      })),
      warnings,
    };
  } catch (error) {
    console.error('Counting the open questions failed:', error);

    return {
      experts,
      warnings: [...warnings, 'It is not known how many questions these people already have.'],
    };
  }
}
