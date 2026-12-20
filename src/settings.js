import { kvs } from '@forge/kvs';
import { DEFAULT_SETUP } from './setup-rules.js';

// The Jira project and the Confluence space chosen on the setup page.
const SETTINGS_KEY = 'settings';

// Before anyone used the setup page, the keys come from the environment
// variables QUESTIONS_PROJECT_KEY and ANSWERS_SPACE_KEY, or the defaults.
export async function getSettings() {
  const saved = await kvs.get(SETTINGS_KEY);

  if (saved) {
    return { ...saved, isSaved: true };
  }

  return {
    projectKey: process.env.QUESTIONS_PROJECT_KEY ?? DEFAULT_SETUP.projectKey,
    spaceKey: process.env.ANSWERS_SPACE_KEY ?? DEFAULT_SETUP.spaceKey,
    isSaved: false,
  };
}

export async function saveSettings(projectKey, spaceKey) {
  await kvs.set(SETTINGS_KEY, { projectKey, spaceKey });
}

// Shown when the project or the space can't be found.
export const SETUP_HINT =
  'A Jira admin can set up AskAround in Jira settings, under Apps > AskAround setup.';
