import { getConfirmedAt, isOutdated } from './freshness.js';
import { getWaitingPeople, needsAnswer } from './question.js';
import { findTopics } from './topics.js';

const MAX_RECENT_ANSWERS = 10;
const MAX_HELPERS = 10;

const MINUTE_IN_MS = 60 * 1000;
const HOUR_IN_MS = 60 * MINUTE_IN_MS;
const DAY_IN_MS = 24 * HOUR_IN_MS;

function pluralize(count, unit) {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

export function formatDuration(milliseconds) {
  if (milliseconds < HOUR_IN_MS) {
    return pluralize(Math.max(1, Math.floor(milliseconds / MINUTE_IN_MS)), 'minute');
  }

  if (milliseconds < DAY_IN_MS) {
    return pluralize(Math.floor(milliseconds / HOUR_IN_MS), 'hour');
  }

  return pluralize(Math.floor(milliseconds / DAY_IN_MS), 'day');
}

function getMedian(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }

  return (sorted[middle - 1] + sorted[middle]) / 2;
}

// A question can be closed again later, so the publishing date comes first.
function getAnsweredAt(question) {
  return new Date(question.page.answeredAt ?? question.closedAt);
}

function getAnswerTime(question) {
  return getAnsweredAt(question) - new Date(question.createdAt);
}

// Lists the people who answered questions, with the most people helped first.
function findHelpers(answeredQuestions) {
  const helpers = new Map();

  for (const question of answeredQuestions) {
    const expert = question.expert;

    if (expert !== null) {
      if (!helpers.has(expert.accountId)) {
        helpers.set(expert.accountId, {
          ...expert,
          answers: 0,
          helpedIds: new Set(),
          solvedCount: 0,
        });
      }

      const helper = helpers.get(expert.accountId);
      const otherPeople = getWaitingPeople(question).filter((id) => id !== expert.accountId);

      helper.answers += 1;
      helper.solvedCount += question.feedback.solvedFor.length;
      otherPeople.forEach((accountId) => helper.helpedIds.add(accountId));
    }
  }

  return [...helpers.values()]
    .map(({ helpedIds, ...helper }) => ({ ...helper, peopleHelped: helpedIds.size }))
    .sort((a, b) => b.peopleHelped - a.peopleHelped || b.answers - a.answers)
    .slice(0, MAX_HELPERS);
}

// Turns the list of questions into what the dashboard shows.
// Questions closed without an answer page are left out of both lists.
export function buildDashboard(questions, now) {
  const openQuestions = questions.filter(needsAnswer);
  const answeredQuestions = questions.filter((question) => question.isDone && question.page !== null);

  // The gaps that block the most people come first, then the oldest ones.
  const gaps = openQuestions
    .map((question) => ({
      issueKey: question.issueKey,
      question: question.question,
      expertName: question.expert?.name ?? null,
      peopleWaiting: getWaitingPeople(question).length,
      waitingTime: now - new Date(question.createdAt),
    }))
    .sort((a, b) => b.peopleWaiting - a.peopleWaiting || b.waitingTime - a.waitingTime)
    .map(({ waitingTime, ...gap }) => ({ ...gap, openFor: formatDuration(waitingTime) }));

  const recentAnswers = [...answeredQuestions]
    .sort((a, b) => getAnsweredAt(b) - getAnsweredAt(a))
    .slice(0, MAX_RECENT_ANSWERS)
    .map((question) => ({
      issueKey: question.issueKey,
      question: question.question,
      page: question.page,
      expertName: question.expert?.name ?? null,
      answeredIn: formatDuration(getAnswerTime(question)),
    }));

  const outdatedAnswers = answeredQuestions
    .map((question) => ({ ...question, confirmedAt: getConfirmedAt(question) }))
    .filter((question) => isOutdated(question.confirmedAt, now))
    .sort((a, b) => new Date(a.confirmedAt) - new Date(b.confirmedAt))
    .map((question) => ({
      issueKey: question.issueKey,
      page: question.page,
      expertName: question.expert?.name ?? null,
      confirmedAgo: formatDuration(now - new Date(question.confirmedAt)),
    }));

  const answerTimes = answeredQuestions.map(getAnswerTime);

  return {
    openCount: openQuestions.length,
    answeredCount: answeredQuestions.length,
    typicalAnswerTime: answerTimes.length === 0 ? null : formatDuration(getMedian(answerTimes)),
    gaps,
    outdatedAnswers,
    recentAnswers,
    helpers: findHelpers(answeredQuestions),
    topics: findTopics([...openQuestions, ...answeredQuestions].map(({ question }) => question)),
  };
}
