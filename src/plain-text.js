// Turns Atlassian documents (ADF) into plain text that the agent can read.

function toInlineText(node) {
  if (node.type === 'hardBreak') {
    return '\n';
  }

  if (node.type === 'text') {
    const link = node.marks?.find((mark) => mark.type === 'link');
    const address = link?.attrs?.href;

    if (address && address !== node.text) {
      return `${node.text} (${address})`;
    }

    return node.text;
  }

  // Mentions, emojis, dates and smart links keep their text in attributes.
  if (node.attrs?.text || node.attrs?.url) {
    return node.attrs.text ?? node.attrs.url;
  }

  return (node.content ?? []).map(toInlineText).join('');
}

function isInline(node) {
  return ['text', 'hardBreak', 'mention', 'emoji', 'inlineCard', 'status', 'date'].includes(
    node.type,
  );
}

function toLines(node) {
  const children = node.content ?? [];

  if (node.type === 'bulletList') {
    return children.map((item) => `- ${toLines(item).join('\n')}`);
  }

  if (node.type === 'orderedList') {
    return children.map((item, index) => `${index + 1}. ${toLines(item).join('\n')}`);
  }

  if (children.some(isInline)) {
    return [children.map(toInlineText).join('')];
  }

  return children.flatMap(toLines);
}

export function toPlainText(document) {
  if (!document) {
    return '';
  }

  return toLines(document).join('\n').trim();
}
