const ISSUE_KEY_PATTERN = /[A-Z][A-Z0-9_]*-\d+/i;

// Action inputs are declared as text, but the agent sometimes sends a list.
// Anything that is neither text nor a list is ignored.
export function toText(value) {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value.map(toText).join('\n');
  }

  return '';
}

// Accepts a key such as ASK-4, or the link of a work item. Returns null if
// there is no key. In a link, the key comes last: the site name can look like one.
export function toIssueKey(value) {
  const lastPart = toText(value).split('/').at(-1);
  return lastPart.match(ISSUE_KEY_PATTERN)?.[0].toUpperCase() ?? null;
}
