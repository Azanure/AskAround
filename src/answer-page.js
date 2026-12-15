import { createDocument, heading, paragraph } from './adf.js';

// Builds the content of the Confluence page for an answered question.
// The answer is the document written by the expert in the editor.
export function buildAnswerPage({ question, answer, expertName, issueKey }) {
  return createDocument([
    heading('Question'),
    paragraph(question),
    heading('Answer'),
    ...answer.content,
    heading('Source'),
    paragraph(`Answered by ${expertName} in ${issueKey}.`),
  ]);
}
