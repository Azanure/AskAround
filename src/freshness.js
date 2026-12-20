// Decides when a published answer should be checked again.

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const DAYS_UNTIL_OUTDATED = 180;

// Returns when the expert last said that the answer is right.
// Publishing it counts as the first time.
export function getConfirmedAt(question) {
  return question.freshness?.confirmedAt ?? question.closedAt;
}

export function isOutdated(confirmedAt, now) {
  return (now - new Date(confirmedAt)) / DAY_IN_MS >= DAYS_UNTIL_OUTDATED;
}

// The expert is asked once. After that, the answer stays marked as outdated
// until they confirm it.
export function shouldAskToConfirm(question, now) {
  return (
    question.isDone &&
    question.page !== null &&
    question.expert !== null &&
    !question.freshness?.askedAt &&
    isOutdated(getConfirmedAt(question), now)
  );
}
