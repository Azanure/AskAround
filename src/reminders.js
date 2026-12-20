import api from '@forge/api';
import { DAYS_UNTIL_OUTDATED, getConfirmedAt, shouldAskToConfirm } from './freshness.js';
import { listQuestions } from './question-list.js';
import { FRESHNESS_PROPERTY, REMINDERS_PROPERTY } from './question-properties.js';
import {
  askToConfirm,
  remindExpert,
  saveProperty,
  suggestSomeoneElse,
} from './question-updates.js';
import { getWaitingPeople } from './question.js';
import { planNextStep, REMIND_EXPERT, TELL_WAITING_PEOPLE } from './reminder-schedule.js';

async function followUpOnQuestion(question, now) {
  const nextStep = planNextStep(question, now);

  if (nextStep === null) {
    return;
  }

  // Saved first: if the comment fails, one reminder is lost. The other way
  // around, the expert could get the same reminder every day.
  await saveProperty(question.issueKey, REMINDERS_PROPERTY, nextStep.progress, api.asApp());

  if (nextStep.action === REMIND_EXPERT) {
    await remindExpert(question.issueKey, question.expert.accountId);
  }

  if (nextStep.action === TELL_WAITING_PEOPLE) {
    await suggestSomeoneElse(
      question.issueKey,
      getWaitingPeople(question),
      question.expert.name,
    );
  }
}

async function keepAnswerFresh(question, now) {
  if (!shouldAskToConfirm(question, now)) {
    return;
  }

  await saveProperty(
    question.issueKey,
    FRESHNESS_PROPERTY,
    { confirmedAt: getConfirmedAt(question), askedAt: now.toISOString() },
    api.asApp(),
  );

  await askToConfirm(question.issueKey, question.expert.accountId, question.page);
}

// A question that fails doesn't stop the others.
async function handleEach(questions, handle) {
  for (const question of questions) {
    try {
      await handle(question);
    } catch (error) {
      console.error(`The reminder for ${question.issueKey} failed:`, error);
    }
  }
}

// Runs once a day. There is no current user then, so the app acts as itself.
export async function sendReminders() {
  const now = new Date();

  const openQuestions = await listQuestions(api.asApp(), 'statusCategory != Done');
  const oldAnswers = await listQuestions(
    api.asApp(),
    `statusCategory = Done AND created <= -${DAYS_UNTIL_OUTDATED}d`,
  );

  // Jira leaves out projects the app has no access to, without an error.
  console.log(
    `Reminders: checking ${openQuestions.length} open questions and ${oldAnswers.length} old answers`,
  );

  await handleEach(openQuestions, (question) => followUpOnQuestion(question, now));
  await handleEach(oldAnswers, (question) => keepAnswerFresh(question, now));
}
