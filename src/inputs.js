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
