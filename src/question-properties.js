// AskAround stores what it knows about a question on its work item, as issue
// properties. Jira deletes them together with the work item.

// Title, link and publishing date of the page that answers the question.
export const PAGE_PROPERTY = 'askaround-page';

// The answer while the expert is still writing it.
export const DRAFT_PROPERTY = 'askaround-answer';

// Account IDs of the people who joined the question because they have it too.
export const FOLLOWERS_PROPERTY = 'askaround-followers';

// How often the current expert has been reminded, and when.
export const REMINDERS_PROPERTY = 'askaround-reminders';

// Who said that the answer helped, and what someone said is missing.
export const FEEDBACK_PROPERTY = 'askaround-feedback';

// When the expert last confirmed the answer, and when they were asked to.
export const FRESHNESS_PROPERTY = 'askaround-freshness';

// The draft is left out, because only its expert needs it.
export const SHARED_PROPERTIES = [
  PAGE_PROPERTY,
  FOLLOWERS_PROPERTY,
  REMINDERS_PROPERTY,
  FEEDBACK_PROPERTY,
  FRESHNESS_PROPERTY,
];

export function readSharedProperties(properties = {}) {
  return {
    page: properties[PAGE_PROPERTY] ?? null,
    followers: properties[FOLLOWERS_PROPERTY] ?? [],
    reminders: properties[REMINDERS_PROPERTY] ?? null,
    feedback: properties[FEEDBACK_PROPERTY] ?? { solvedFor: [], missing: null },
    freshness: properties[FRESHNESS_PROPERTY] ?? null,
  };
}
