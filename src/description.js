import { createDocument, findLinks, heading, list, paragraph } from './adf.js';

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

export function toLinks(text) {
  if (!text) {
    return [];
  }

  return findLinks(text);
}

// Builds the description of the work item sent to the expert.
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
  content.push(paragraph('Sent with AskAround. Please answer in the AskAround panel of this work item.'));

  return createDocument(content);
}
