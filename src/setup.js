import api, { NeedsAuthenticationError, route } from '@forge/api';
import Resolver from '@forge/resolver';
import { readJson } from './atlassian.js';
import { getSiteUrl } from './jira.js';
import { getSettings, saveSettings } from './settings.js';
import { cleanSetup, DEFAULT_SETUP, findSetupProblem } from './setup-rules.js';

const JSON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

// A simple company-managed project with the "Task" work type.
const PROJECT_TYPE = 'business';
const PROJECT_TEMPLATE = 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking';

// Jira and Confluence describe errors in different fields. This collects
// whatever they return, so the admin can see what to change.
async function describeError(response) {
  const text = await response.text();
  console.error(`Setup request failed: ${response.status} ${text}`);

  try {
    const data = JSON.parse(text);
    const messages = [
      ...(data.errorMessages ?? []),
      ...Object.values(data.errors ?? {}),
      data.message,
    ];

    return messages.filter(Boolean).join(' ') || `Status ${response.status}`;
  } catch (error) {
    return `Status ${response.status}`;
  }
}

async function isJiraAdmin() {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);

  const data = await readJson(response, 'Jira');
  return data.permissions.ADMINISTER.havePermission;
}

async function findProject(projectKey, siteUrl) {
  const response = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`);

  if (response.status === 404) {
    return null;
  }

  const project = await readJson(response, 'Jira');

  return {
    key: project.key,
    name: project.name,
    url: `${siteUrl}/browse/${project.key}`,
  };
}

async function findSpace(spaceKey, siteUrl) {
  const response = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/spaces?keys=${spaceKey}`);

  const data = await readJson(response, 'Confluence');
  const space = data.results[0];

  if (!space) {
    return null;
  }

  return {
    key: space.key,
    name: space.name,
    url: `${siteUrl}/wiki/spaces/${space.key}`,
  };
}

// The project and the space are created by the app, after checking that the
// person is a Jira admin. People would otherwise have to grant AskAround the
// right to manage projects and spaces in their name.
async function createProject(key, name, leadAccountId, siteUrl) {
  const response = await api.asApp().requestJira(route`/rest/api/3/project`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      key,
      name,
      description: 'Questions sent to experts through AskAround.',
      projectTypeKey: PROJECT_TYPE,
      projectTemplateKey: PROJECT_TEMPLATE,
      leadAccountId,
      assigneeType: 'UNASSIGNED',
    }),
  });

  if (!response.ok) {
    throw new Error(`Jira could not create the project: ${await describeError(response)}`);
  }

  return { key, name, url: `${siteUrl}/browse/${key}`, wasCreated: true };
}

async function createSpace(key, name, siteUrl) {
  const response = await api.asApp().requestConfluence(route`/wiki/rest/api/space`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      key,
      name,
      description: {
        plain: {
          value: 'Answers written by experts through AskAround.',
          representation: 'plain',
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Confluence could not create the space: ${await describeError(response)}`);
  }

  return { key, name, url: `${siteUrl}/wiki/spaces/${key}`, wasCreated: true };
}

// Shows what AskAround uses now, so the admin knows whether anything is missing.
async function loadSetup() {
  if (!(await isJiraAdmin())) {
    return { isAdmin: false };
  }

  const siteUrl = await getSiteUrl();
  const settings = await getSettings();
  const project = await findProject(settings.projectKey, siteUrl);
  const space = await findSpace(settings.spaceKey, siteUrl);

  // The form starts with what AskAround uses now, or with the suggested names.
  return {
    isAdmin: true,
    isSaved: settings.isSaved,
    defaults: {
      projectKey: settings.projectKey,
      projectName: project?.name ?? DEFAULT_SETUP.projectName,
      spaceKey: settings.spaceKey,
      spaceName: space?.name ?? DEFAULT_SETUP.spaceName,
    },
    project,
    space,
  };
}

// Uses the project and the space if they exist, and creates them if they don't.
// The settings are only saved once both are ready. If the space fails, the new
// project is found and used the next time.
async function setUp({ payload, context }) {
  if (!(await isJiraAdmin())) {
    return { isDone: false, reason: 'Only Jira admins can set up AskAround.' };
  }

  const setup = cleanSetup(payload);
  const problem = findSetupProblem(setup);

  if (problem) {
    return { isDone: false, reason: problem };
  }

  const siteUrl = await getSiteUrl();

  try {
    const project =
      (await findProject(setup.projectKey, siteUrl)) ??
      (await createProject(setup.projectKey, setup.projectName, context.accountId, siteUrl));

    const space =
      (await findSpace(setup.spaceKey, siteUrl)) ??
      (await createSpace(setup.spaceKey, setup.spaceName, siteUrl));

    await saveSettings(project.key, space.key);

    return { isDone: true, project, space };
  } catch (error) {
    // Jira shows the admin a prompt to allow the new permissions, so this
    // error has to reach the page.
    if (error instanceof NeedsAuthenticationError) {
      throw error;
    }

    console.error('Setting up AskAround failed:', error);
    return { isDone: false, reason: error.message };
  }
}

const resolver = new Resolver();
resolver.define('loadSetup', loadSetup);
resolver.define('setUp', setUp);

// Handles the requests that the setup page sends from the browser.
export const setup = resolver.getDefinitions();
