import { addAnswerText } from './answer-text.js';
import { toLinks, toListItems } from './description.js';
import * as draftActions from './draft-actions.js';
import { addOpenQuestions } from './expert-load.js';
import { getSelfOption, preferAvailable, rankExperts } from './experts.js';
import * as followers from './followers.js';
import { getConfirmedAt, isOutdated } from './freshness.js';
import { toText } from './inputs.js';
import { createQuestionTicket } from './questions.js';
import { search } from './search.js';
import { addGraphContributors } from './teamwork-graph.js';

export { answerPanel } from './answers.js';
export { dashboard } from './knowledge-gaps.js';
export { sendReminders } from './reminders.js';
export { setup } from './setup.js';

const MAX_RESULTS_PER_PRODUCT = 8;

// Reads the user's identity from Forge, because action inputs can be wrong.
function getAccountId(context) {
  return context?.principal?.accountId ?? context?.accountId;
}

// Describes the page that answers a question, so the agent can give the answer
// and say how far it can be trusted.
async function describeAnswer(issue) {
  if (issue.answerPage === null) {
    return undefined;
  }

  const confirmedAt = getConfirmedAt(issue);

  return {
    ...(await addAnswerText(issue.answerPage)),
    confirmedAt,
    mayBeOutdated: isOutdated(confirmedAt, new Date()),
    reportedMissing: issue.feedback.missing?.text,
  };
}

// Action "search-knowledge": returns the pages and work items about a topic.
export async function searchKnowledge(payload) {
  const results = await search(payload.keywords);

  const pages = results.pages.slice(0, MAX_RESULTS_PER_PRODUCT).map((page) => ({
    title: page.title,
    url: page.url,
    space: page.space,
    excerpt: page.excerpt,
    updatedAt: page.updatedAt,
    matchedKeywords: page.matchedKeywords,
  }));

  const issues = await Promise.all(
    results.issues.slice(0, MAX_RESULTS_PER_PRODUCT).map(async (issue) => ({
      title: issue.title,
      url: issue.url,
      status: issue.status,
      updatedAt: issue.updatedAt,
      matchedKeywords: issue.matchedKeywords,
      // Someone already asked this and waits for an answer, so the user can join.
      isOpenQuestion: issue.isAskAroundQuestion && !issue.isDone,
      assignedTo: issue.assignee?.name,
      // Confluence takes a while to make new pages searchable, so the page that
      // answers a question is also returned with its work item.
      answerPage: await describeAnswer(issue),
    })),
  );

  return {
    pages,
    issues,
    warnings: results.warnings,
  };
}

// Action "find-experts": returns the people most likely to know about a topic.
export async function findExperts(payload, context) {
  const results = await search(payload.keywords);
  const { pages, issues, warnings } = await addGraphContributors(results);
  const askerId = getAccountId(context);
  const bestExperts = rankExperts(pages, issues, askerId);
  const withOpenQuestions = await addOpenQuestions(bestExperts, warnings);

  return {
    experts: preferAvailable(withOpenQuestions.experts),
    askYourself: getSelfOption(bestExperts, askerId),
    warnings: withOpenQuestions.warnings,
  };
}

// Action "join-question".
export async function joinQuestion(payload, context) {
  return followers.joinQuestion(payload, getAccountId(context));
}

// Action "read-answer-notes".
export async function readAnswerNotes(payload, context) {
  return draftActions.readAnswerNotes(payload, getAccountId(context));
}

// Action "save-answer-draft".
export async function saveAnswerDraft(payload, context) {
  return draftActions.saveAnswerDraft(payload, getAccountId(context));
}

// Action "send-question": creates a Jira work item that asks the expert the questions.
// If it fails, the agent is told why, so it never claims the question was sent.
export async function sendQuestion(payload) {
  const expertAccountId = toText(payload.expertAccountId);
  const question = toText(payload.question);
  const questions = toListItems(toText(payload.questions));

  if (!expertAccountId || !question || questions.length === 0) {
    return {
      sent: false,
      reason: 'The expert, the question and at least one precise question are required.',
    };
  }

  const brief = {
    question,
    // Not called "context", because Forge uses that name for its own data.
    situation: toText(payload.situation),
    alreadyKnown: toText(payload.alreadyKnown),
    questions,
    sources: toLinks(toText(payload.sources)),
  };

  try {
    const ticket = await createQuestionTicket(expertAccountId, brief);

    return {
      sent: true,
      ticketKey: ticket.key,
      ticketUrl: ticket.url,
    };
  } catch (error) {
    console.error('Sending the question failed:', error);

    return {
      sent: false,
      reason: `${error.name}: ${error.message}`,
    };
  }
}