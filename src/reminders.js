import api from '@forge/api';
import { listQuestions } from './question-list.js';
import { remindExpert, saveProperty, suggestSomeoneElse } from './question-updates.js';
import { getWaitingPeople, REMINDERS_PROPERTY } from './question.js';
import { planNextStep, REMIND_EXPERT, TELL_WAITING_PEOPLE } from './reminder-schedule.js';

async function handleQuestion(question, now) {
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

// Runs once a day. There is no current user then, so the app acts as itself.
export async function sendReminders() {
  const now = new Date();
  const questions = await listQuestions(api.asApp(), { onlyOpen: true });

  // Jira leaves out projects the app has no access to, without an error.
  console.log(`Reminders: checking ${questions.length} open questions`);

  for (const question of questions) {
    try {
      await handleQuestion(question, now);
    } catch (error) {
      console.error(`The reminder for ${question.issueKey} failed:`, error);
    }
  }
}
