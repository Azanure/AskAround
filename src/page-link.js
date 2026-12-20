// Finds the page ID in the address of a Confluence page, or returns null.
// Also accepts the address of a page that is open in the editor.
export function getPageId(address) {
  return address.match(/\/pages\/(?:edit-v2\/)?(\d+)/)?.[1] ?? null;
}

// Page IDs are only valid on their own site, so links to other sites are refused.
export function isOnSite(address, siteUrl) {
  try {
    return new URL(address).host === new URL(siteUrl).host;
  } catch (error) {
    return false;
  }
}
