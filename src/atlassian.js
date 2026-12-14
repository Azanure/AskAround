// Helpers shared by the Confluence and Jira searches.

export async function readJson(response, productName) {
  if (!response.ok) {
    const details = await response.text();
    console.error(`${productName} request failed: ${response.status} ${details}`);
    throw new Error(`${productName} request failed with status ${response.status}`);
  }

  return response.json();
}

// Returns null for missing users, deactivated users and app accounts,
// because none of them can answer a question.
export function toPerson(user) {
  if (!user || !user.accountId) {
    return null;
  }

  const isApp = user.accountType === 'app';
  const isDeactivated = user.active === false;

  if (isApp || isDeactivated) {
    return null;
  }

  return {
    accountId: user.accountId,
    name: user.displayName ?? user.publicName ?? 'Unknown',
  };
}
