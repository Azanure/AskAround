// What the setup page accepts. Kept apart from the calls to Jira and
// Confluence, so the rules can be tested.

export const DEFAULT_SETUP = {
  projectKey: 'ASK',
  projectName: 'AskAround Questions',
  spaceKey: 'ANSWERS',
  spaceName: 'AskAround Answers',
};

// Jira project keys start with a letter and have 2 to 10 capital letters or digits.
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}$/;

// Confluence space keys only contain letters and digits.
const SPACE_KEY_PATTERN = /^[A-Za-z0-9]{1,255}$/;

// Removes spaces around the values, and turns the project key into capitals,
// because Jira only accepts capitals.
export function cleanSetup(input = {}) {
  return {
    projectKey: String(input.projectKey ?? '').trim().toUpperCase(),
    projectName: String(input.projectName ?? '').trim(),
    spaceKey: String(input.spaceKey ?? '').trim(),
    spaceName: String(input.spaceName ?? '').trim(),
  };
}

// Returns what is wrong with the values, or null if they can be used.
export function findSetupProblem(setup) {
  if (!PROJECT_KEY_PATTERN.test(setup.projectKey)) {
    return 'The project key needs 2 to 10 capital letters or digits, and must start with a letter.';
  }

  if (setup.projectName === '') {
    return 'Please give the Jira project a name.';
  }

  if (!SPACE_KEY_PATTERN.test(setup.spaceKey)) {
    return 'The space key can only contain letters and digits.';
  }

  if (setup.spaceName === '') {
    return 'Please give the Confluence space a name.';
  }

  return null;
}
