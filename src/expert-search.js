import { addOpenQuestions } from './expert-load.js';
import { preferAvailable, rankExperts } from './experts.js';
import { search } from './search.js';
import { addGraphContributors } from './teamwork-graph.js';

// Finds the people most likely to know about a topic, best candidate first.
// Used by the agent and by the answer panel, so both suggest the same people.
export async function searchExperts(text, excludedIds) {
  const results = await search(text, { skipOpenQuestions: true });
  const { pages, issues, warnings } = await addGraphContributors(results);
  const bestExperts = rankExperts(pages, issues, excludedIds);
  const withOpenQuestions = await addOpenQuestions(bestExperts, warnings);

  return {
    experts: preferAvailable(withOpenQuestions.experts),
    warnings: withOpenQuestions.warnings,
  };
}
