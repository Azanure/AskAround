import { rankExperts } from './experts.js';
import { search } from './search.js';

// Action "search-knowledge": returns the pages and work items about a topic.
export async function searchKnowledge(payload) {
  const results = await search(payload.keywords);

  const pages = results.pages.map((page) => ({
    title: page.title,
    url: page.url,
    space: page.space,
    excerpt: page.excerpt,
    updatedAt: page.updatedAt,
  }));

  const issues = results.issues.map((issue) => ({
    title: issue.title,
    url: issue.url,
    status: issue.status,
    updatedAt: issue.updatedAt,
  }));

  return {
    pages,
    pagesMatched: results.pagesMatched,
    issues,
    issuesMatched: results.issuesMatched,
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
