// Changes made to the question's work item while it is being answered.
// They all run as the current user.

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
export async function saveProperty(issueKey, propertyKey, value) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/properties/${propertyKey}`, {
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

// Mentions the asker in a comment, so that Jira notifies them.
// The message is a list of ADF text nodes.
async function commentToAsker(issueKey, asker, message) {
  const paragraph = {
    type: 'paragraph',
    content: [
      { type: 'mention', attrs: { id: asker.accountId, text: `@${asker.name}` } },
      { type: 'text', text: ' ' },
      ...message,
    ],
  };

  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ body: createDocument([paragraph]) }),
    });

  await checkResponse(response, 'Notifying the asker');
}

export async function notifyAnswered(issueKey, asker, page) {
  await commentToAsker(issueKey, asker, [
    { type: 'text', text: 'Your question has been answered: ' },
    {
      type: 'text',
      text: page.title,
      marks: [{ type: 'link', attrs: { href: page.url } }],
    },
  ]);
}

export async function notifyPassedOn(issueKey, asker, newExpertName) {
  await commentToAsker(issueKey, asker, [
    { type: 'text', text: `Your question has been passed on to ${newExpertName}.` },
  ]);
}

export async function notifyDeclined(issueKey, asker) {
  await commentToAsker(issueKey, asker, [
    {
      type: 'text',
      text: 'I am not able to answer this question. Please assign it to someone else, or ask AskAround who else might know.',
    },
  ]);
}

// Status names differ between projects, so this looks for a transition that
// leads to any status in the "done" category.
export async function closeQuestion(issueKey) {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/transitions`);

  const data = await readJson(response, 'Jira');
  const transition = data.transitions.find(({ to }) => to.statusCategory.key === 'done');

  if (!transition) {
    throw new Error(`${issueKey} has no transition to a done status`);
  }

  const closeResponse = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ transition: { id: transition.id } }),
    });

  await checkResponse(closeResponse, 'Closing the question');
}
