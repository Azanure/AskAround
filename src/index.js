import { toLinks, toListItems } from './description.js';
import { rankExperts } from './experts.js';
import { createQuestionTicket } from './questions.js';
import { search } from './search.js';

const MAX_RESULTS_PER_PRODUCT = 8;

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

  const issues = results.issues.slice(0, MAX_RESULTS_PER_PRODUCT).map((issue) => ({
    title: issue.title,
    url: issue.url,
    status: issue.status,
    updatedAt: issue.updatedAt,
    matchedKeywords: issue.matchedKeywords,
  }));

  return {
    pages,
    issues,
    warnings: results.warnings,
  };
}

// Action "find-experts": returns the people most likely to know about a topic.
export async function findExperts(payload, context) {
  const results = await search(payload.keywords);

  // Read the asker's identity from Forge, because action inputs can be wrong.
  const askerId = context?.principal?.accountId ?? context?.accountId;
  const experts = rankExperts(results.pages, results.issues, askerId);

  return {
    experts,
    warnings: results.warnings,
  };
}

// Action inputs are declared as text, but the agent sometimes sends a list.
// Anything that is neither text nor a list is ignored.
export function toText(value) {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value.map(toText).join('\n');
  }

  return '';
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