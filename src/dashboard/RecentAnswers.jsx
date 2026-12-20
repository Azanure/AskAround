import React from 'react';
import { DynamicTable, Link } from '@forge/react';

const head = {
  cells: [
    { key: 'page', content: 'Page', width: 50 },
    { key: 'expert', content: 'Answered by', width: 20 },
    { key: 'question', content: 'Question', width: 15 },
    { key: 'time', content: 'Answered in', width: 15 },
  ],
};

function toRow(answer) {
  return {
    key: answer.issueKey,
    cells: [
      { key: 'page', content: <Link href={answer.page.url}>{answer.page.title}</Link> },
      { key: 'expert', content: answer.expertName ?? 'Unknown' },
      {
        key: 'question',
        content: <Link href={`/browse/${answer.issueKey}`}>{answer.issueKey}</Link>,
      },
      { key: 'time', content: answer.answeredIn },
    ],
  };
}

export function RecentAnswers({ answers }) {
  return (
    <DynamicTable head={head} rows={answers.map(toRow)} emptyView="No answers published yet." />
  );
}
