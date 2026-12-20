// Building blocks for the Atlassian Document Format (ADF), the JSON format
// that Jira and Confluence use for rich text.

// A web address ends at a space, a closing bracket, a quote or a backtick.
const URL_PATTERN = /(https?:\/\/[^\s)\]>"'`]+)/;

// Finds every web address in the text, each one only once.
export function findLinks(text) {
  const links = text
    .split(URL_PATTERN)
    .filter((part) => URL_PATTERN.test(part));

  return [...new Set(links)];
}

// Turns text into ADF text nodes, making every web address a clickable link.
export function textWithLinks(text) {
  const parts = text.split(URL_PATTERN).filter((part) => part !== '');

  return parts.map((part) => {
    if (URL_PATTERN.test(part)) {
      return {
        type: 'text',
        text: part,
        marks: [{ type: 'link', attrs: { href: part } }],
      };
    }

    return { type: 'text', text: part };
  });
}

export function heading(text, level = 3) {
  return {
    type: 'heading',
    attrs: { level },
    content: [{ type: 'text', text }],
  };
}

export function paragraph(text) {
  return {
    type: 'paragraph',
    content: textWithLinks(text),
  };
}

// The list type is either "bulletList" or "orderedList".
export function list(listType, items) {
  return {
    type: listType,
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(item)],
    })),
  };
}

export function createDocument(content) {
  return {
    type: 'doc',
    version: 1,
    content,
  };
}

// Checks whether a document contains any visible text.
export function hasText(node) {
  if (!node) {
    return false;
  }

  if (node.type === 'text') {
    return node.text.trim() !== '';
  }

  return (node.content ?? []).some(hasText);
}
