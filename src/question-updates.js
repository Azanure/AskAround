// Changes made to the question's work item while it is being answered.
// They run as the current user, except for the reminders, which come from the app.

import api, { route } from '@forge/api';
import { createDocument } from './adf.js';
import { readJson } from './atlassian.js';

const JSON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

async function checkResponse(response, action) {
  if (!response.ok) {
    const details = await response.text();
    console.error(`${action} failed: ${response.status} ${details}`);
    throw new Error(`${action} failed with status ${response.status}`);
  }
}

// Stores a value on the work item, as an issue property.
export async function saveProperty(issueKey, propertyKey, value, client = api.asUser()) {
  const url = route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`;

  const response = await client.requestJira(url, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(value),
  });

  await checkResponse(response, 'Saving on the work item');
}

export async function deleteProperty(issueKey, propertyKey) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, {
      method: 'DELETE',
    });

  // There is nothing to delete when the property was never saved.
  if (response.status !== 404) {
    await checkResponse(response, 'Deleting from the work item');
  }
}

// Assigns the question to someone else, or to nobody when accountId is null.
export async function assignQuestion(issueKey, accountId) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/assignee`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ accountId }),
    });

  await checkResponse(response, 'Assigning the question');
}

// Adds the page to the links of the work item.
export async function linkPage(issueKey, page) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        object: { url: page.url, title: page.title },
      }),
    });

  await checkResponse(response, 'Linking the page');
}

// Adds a comment with one paragraph, given as a list of ADF nodes.
async function addComment(issueKey, content, client = api.asUser()) {
  const body = createDocument([{ type: 'paragraph', content }]);

  const response = await client.requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ body }),
  });

  await checkResponse(response, 'Adding the comment');
}

// Mentions people in a comment, so that Jira notifies them.
async function commentToPeople(issueKey, accountIds, message, client) {
  const mentions = accountIds.flatMap((accountId) => [
    { type: 'mention', attrs: { id: accountId } },
    { type: 'text', text: ' ' },
  ]);

  await addComment(issueKey, [...mentions, ...message], client);
}

function createPageLink(page) {
  return {
    type: 'text',
    text: page.title,
    marks: [{ type: 'link', attrs: { href: page.url } }],
  };
}

export async function notifyAnswered(issueKey, accountIds, page) {
  await commentToPeople(issueKey, accountIds, [
    { type: 'text', text: 'Your question has been answered: ' },
    createPageLink(page),
  ]);
}

export async function notifyPassedOn(issueKey, accountIds, newExpertName) {
  await commentToPeople(issueKey, accountIds, [
    { type: 'text', text: `Your question has been passed on to ${newExpertName}.` },
  ]);
}

export async function notifyDeclined(issueKey, accountIds) {
  await commentToPeople(issueKey, accountIds, [
    {
      type: 'text',
      text: 'I am not able to answer this question. Please assign it to someone else, or ask AskAround who else might know.',
    },
  ]);
}

export async function thankExpert(issueKey, expertId) {
  const message = { type: 'text', text: 'This answered my question. Thank you!' };
  await commentToPeople(issueKey, [expertId], [message]);
}

// The expert can be missing, for example when they left the company.
export async function notifyMissing(issueKey, expertId, missing) {
  const message = { type: 'text', text: `I still need something on the answer page: ${missing}` };
  await commentToPeople(issueKey, expertId === null ? [] : [expertId], [message]);
}

export async function notifyUpdated(issueKey, accountId, page) {
  await commentToPeople(issueKey, [accountId], [
    { type: 'text', text: 'I updated the page with what was missing: ' },
    createPageLink(page),
  ]);
}

export async function askToConfirm(issueKey, expertId, page) {
  const message = [
    { type: 'text', text: 'A while ago, you answered this question with the page ' },
    createPageLink(page),
    { type: 'text', text: '. Is it still correct? You can confirm it in the AskAround panel.' },
  ];

  await commentToPeople(issueKey, [expertId], message, api.asApp());
}

export async function remindExpert(issueKey, expertId) {
  const message = {
    type: 'text',
    text: 'This question is still waiting for your answer. Rough notes are enough: AskAround can turn them into a clean page. If you are not the right person, you can pass it on from the AskAround panel.',
  };

  await commentToPeople(issueKey, [expertId], [message], api.asApp());
}

export async function suggestSomeoneElse(issueKey, accountIds, expertName) {
  const message = {
    type: 'text',
    text: `${expertName} has not been able to answer yet. You can ask AskAround who else might know.`,
  };

  await commentToPeople(issueKey, accountIds, [message], api.asApp());
}

// Tells the expert that one more person needs the answer, and why.
export async function commentSameQuestion(issueKey, situation) {
  const text = ['I have the same question.', situation].filter((part) => part !== '').join(' ');
  await addComment(issueKey, [{ type: 'text', text }]);
}

// Status names differ between projects, so the status is chosen by its category.
async function changeStatus(issueKey, isWantedCategory) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/transitions`);

  const data = await readJson(response, 'Jira');
  const transition = data.transitions.find(({ to }) => isWantedCategory(to.statusCategory.key));

  if (!transition) {
    throw new Error(`${issueKey} has no transition to the wanted status`);
  }

  const changeResponse = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ transition: { id: transition.id } }),
    });

  await checkResponse(changeResponse, 'Changing the status');
}

export async function closeQuestion(issueKey) {
  await changeStatus(issueKey, (category) => category === 'done');
}

export async function reopenQuestion(issueKey) {
  await changeStatus(issueKey, (category) => category !== 'done');
}
