// Builds ticket descriptions in the Atlassian Document Format (ADF),
// the JSON format that Jira uses for rich text.

// A web address ends at a space, a closing bracket, a quote or a backtick.
const URL_PATTERN = /(https?:\/\/[^\s)\]>"'`]+)/;

// Turns text into ADF text nodes, making every web address a clickable link.
function textWithLinks(text) {
  const parts = text.split(URL_PATTERN).filter((part) => part !== '');

  return parts.map((part) => {
    if (URL_PATTERN.test(part)) {
      return { type: 'text', text: part, marks: [{ type: 'link', attrs: { href: part } }] };
    }

    return { type: 'text', text: part };
  });
}

function heading(text) {
  return {
    type: 'heading',
    attrs: { level: 3 },
    content: [{ type: 'text', text }],
  };
}

function paragraph(text) {
  return {
    type: 'paragraph',
    content: textWithLinks(text),
  };
}

function list(listType, items) {
  return {
    type: listType,
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(item)],
    })),
  };
}

// Splits text into one item per line, removing list markers like "1." or "-".
export function toListItems(text) {
  if (!text) {
    return [];
  }

  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
    .filter((line) => line !== '');
}

// Finds every web address in the text, each one only once.
export function toLinks(text) {
  if (!text) {
    return [];
  }

  const links = text
    .split(URL_PATTERN)
    .filter((part) => URL_PATTERN.test(part));

  return [...new Set(links)];
}

// Each part is only added when it has content.
export function buildQuestionDescription({ question, situation, alreadyKnown, questions, sources }) {
  const content = [heading('Question'), paragraph(question)];

  if (situation) {
    content.push(heading('Context'), paragraph(situation));
  }

  if (alreadyKnown) {
    content.push(heading('What is already known'), paragraph(alreadyKnown));
  }

  if (sources.length > 0) {
    content.push(heading('Pages and work items already found'), list('bulletList', sources));
  }

  content.push(heading('Questions for you'), list('orderedList', questions));

  content.push(paragraph('Sent with AskAround. Please answer in a comment on this work item.'));

  return {
    type: 'doc',
    version: 1,
    content,
  };
}
