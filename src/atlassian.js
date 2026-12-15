// Helpers shared by the Confluence and Jira searches.

export async function readJson(response, productName) {
  if (!response.ok) {
    const details = await response.text();
    console.error(`${productName} request failed: ${response.status} ${details}`);
    throw new Error(`${productName} request failed with status ${response.status}`);
  }

  return response.json();
}

// Confluence adds these labels to the names of people who lost their access.
function hasLostAccess(name) {
  return name.endsWith('(Unlicensed)') || name.endsWith('(Deactivated)');
}

// Returns null for missing users, former users and app accounts,
// because none of them can answer a question.
export function toPerson(user) {
  if (!user || !user.accountId) {
    return null;
  }

  const name = user.displayName ?? user.publicName ?? 'Unknown';
  const isApp = user.accountType === 'app';
  const isDeactivated = user.active === false;

  if (isApp || isDeactivated || hasLostAccess(name)) {
    return null;
  }

  return { accountId: user.accountId, name };
}
