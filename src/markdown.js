import { createDocument, heading, textWithLinks } from './adf.js';

// The page itself uses level 3 headings, so headings in an answer go below that.
const ANSWER_HEADING_LEVEL = 4;

const CODE_FENCE = /^\s*```/;
const HEADING = /^\s*#{1,6}\s+(.+)$/;
const BULLET_ITEM = /^\s*[-*•]\s+(.+)$/;
const NUMBERED_ITEM = /^\s*\d+[.)]\s+(.+)$/;

// Matches `code`, **bold** and [text](https://address).
const INLINE_FORMAT = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;

function toInlineNodes(text) {
  const nodes = [];
  let position = 0;

  for (const match of text.matchAll(INLINE_FORMAT)) {
    const [fullMatch, code, bold, linkText, linkAddress] = match;
    nodes.push(...textWithLinks(text.slice(position, match.index)));

    if (code) {
      nodes.push({ type: 'text', text: code, marks: [{ type: 'code' }] });
    } else if (bold) {
      nodes.push({ type: 'text', text: bold, marks: [{ type: 'strong' }] });
    } else {
      nodes.push({
        type: 'text',
        text: linkText,
        marks: [{ type: 'link', attrs: { href: linkAddress } }],
      });
    }

    position = match.index + fullMatch.length;
  }

  nodes.push(...textWithLinks(text.slice(position)));
  return nodes;
}

function toParagraph(text) {
  return { type: 'paragraph', content: toInlineNodes(text) };
}

// Returns the list type and the text of a list item, or null for other lines.
function readListItem(line) {
  const bullet = line.match(BULLET_ITEM);

  if (bullet) {
    return { listType: 'bulletList', text: bullet[1] };
  }

  const numbered = line.match(NUMBERED_ITEM);

  if (numbered) {
    return { listType: 'orderedList', text: numbered[1] };
  }

  return null;
}

// Converts the simple Markdown written by the agent into an ADF document.
// Supports headings, lists, code blocks, paragraphs, bold, code and links.
export function markdownToDocument(markdown) {
  const blocks = [];
  let paragraphLines = [];
  let codeLines = null;

  function endParagraph() {
    if (paragraphLines.length > 0) {
      blocks.push(toParagraph(paragraphLines.join(' ')));
      paragraphLines = [];
    }
  }

  function addCodeBlock() {
    if (codeLines.length > 0) {
      blocks.push({ type: 'codeBlock', content: [{ type: 'text', text: codeLines.join('\n') }] });
    }

    codeLines = null;
  }

  function addListItem({ listType, text }) {
    const item = { type: 'listItem', content: [toParagraph(text)] };
    const lastBlock = blocks.at(-1);

    if (lastBlock?.type === listType) {
      lastBlock.content.push(item);
    } else {
      blocks.push({ type: listType, content: [item] });
    }
  }

  for (const line of markdown.split(/\r?\n/)) {
    if (CODE_FENCE.test(line)) {
      endParagraph();

      if (codeLines === null) {
        codeLines = [];
      } else {
        addCodeBlock();
      }

      continue;
    }

    if (codeLines !== null) {
      codeLines.push(line);
      continue;
    }

    const headingMatch = line.match(HEADING);
    const listItem = readListItem(line);

    if (headingMatch) {
      endParagraph();
      blocks.push(heading(headingMatch[1].replaceAll('**', ''), ANSWER_HEADING_LEVEL));
    } else if (listItem) {
      endParagraph();
      addListItem(listItem);
    } else if (line.trim() === '') {
      endParagraph();
    } else {
      paragraphLines.push(line.trim());
    }
  }

  endParagraph();

  if (codeLines !== null) {
    addCodeBlock();
  }

  return createDocument(blocks);
}
