// Actions that let the agent turn the expert's notes into a clean draft.
// Nothing is published here: the expert does that in the answer panel.

import { toText } from './inputs.js';
import { markdownToDocument } from './markdown.js';
import { toPlainText } from './plain-text.js';
import { findAccessProblem, getQuestion, storeDraft } from './question.js';

const ISSUE_KEY_PATTERN = /[A-Z][A-Z0-9_]*-\d+/i;

// Accepts a key such as ASK-4, or a link that contains one.
function toIssueKey(value) {
  return toText(value).match(ISSUE_KEY_PATTERN)?.[0].toUpperCase() ?? null;
}

// Action "read-answer-notes": returns the question and what the expert wrote so far.
export async function readAnswerNotes(payload, accountId) {
  const issueKey = toIssueKey(payload.issueKey);

  if (issueKey === null) {
    return { found: false, reason: 'A work item key such as ASK-4 is required.' };
  }

  try {
    const question = await getQuestion(issueKey);
    const problem = findAccessProblem(question, accountId);

    if (problem !== null) {
      return { found: false, reason: problem };
    }

    return {
      found: true,
      question: question.question,
      request: toPlainText(question.description),
      title: question.draft?.title ?? '',
      notes: toPlainText(question.draft?.answer),
    };
  } catch (error) {
    console.error('Reading the notes failed:', error);
    return { found: false, reason: error.message };
  }
}

// Action "save-answer-draft": replaces the notes with the version the expert agreed to.
export async function saveAnswerDraft(payload, accountId) {
  const issueKey = toIssueKey(payload.issueKey);

  if (issueKey === null) {
    return { saved: false, reason: 'A work item key such as ASK-4 is required.' };
  }

  try {
    const question = await getQuestion(issueKey);

    return await storeDraft(question, accountId, {
      title: toText(payload.title),
      answer: markdownToDocument(toText(payload.answer)),
      isCleanVersion: true,
    });
  } catch (error) {
    console.error('Saving the draft failed:', error);
    return { saved: false, reason: error.message };
  }
}
