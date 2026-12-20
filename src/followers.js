import { toIssueKey, toText } from './inputs.js';
import { FOLLOWERS_PROPERTY } from './question-properties.js';
import { commentSameQuestion, saveProperty } from './question-updates.js';
import { getQuestion, isExpert } from './question.js';

function findJoinProblem(question, accountId) {
  if (!question.isAskAroundQuestion) {
    return 'This work item is not an AskAround question.';
  }

  if (question.page !== null) {
    return `This question has already been answered: ${question.page.url}`;
  }

  if (question.isDone) {
    return 'This question is closed, so nobody is working on an answer.';
  }

  if (question.asker?.accountId === accountId) {
    return 'The user asked this question themselves, so they will be notified anyway.';
  }

  if (isExpert(question, accountId)) {
    return 'The user is the person who was asked to answer this question.';
  }

  if (question.followers.includes(accountId)) {
    return 'The user has already joined this question, so they will be notified.';
  }

  return null;
}

// Action "join-question": adds the user to the people waiting for an answer,
// instead of asking the expert the same question twice.
export async function joinQuestion(payload, accountId) {
  const issueKey = toIssueKey(payload.issueKey);

  if (issueKey === null || !accountId) {
    return { joined: false, reason: 'A work item key such as ASK-4 is required.' };
  }

  try {
    const question = await getQuestion(issueKey);
    const problem = findJoinProblem(question, accountId);

    if (problem !== null) {
      return { joined: false, reason: problem };
    }

    await saveProperty(issueKey, FOLLOWERS_PROPERTY, [...question.followers, accountId]);

    // The user is on the list by now, so a failed comment is not a failure.
    try {
      await commentSameQuestion(issueKey, toText(payload.situation));
    } catch (error) {
      console.error('Telling the expert failed:', error);
    }

    return { joined: true, expertName: question.expert?.name ?? null };
  } catch (error) {
    console.error('Joining the question failed:', error);
    return { joined: false, reason: error.message };
  }
}
