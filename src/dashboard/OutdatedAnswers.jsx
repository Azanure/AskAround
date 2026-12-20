import React from 'react';
import { DynamicTable, Link } from '@forge/react';

const head = {
  cells: [
    { key: 'page', content: 'Page', width: 50 },
    { key: 'expert', content: 'Who can check it', width: 20 },
    { key: 'question', content: 'Question', width: 15 },
    { key: 'age', content: 'Confirmed', width: 15 },
  ],
};

function toRow(answer) {
  return {
    key: answer.issueKey,
    cells: [
      { key: 'page', content: <Link href={answer.page.url}>{answer.page.title}</Link> },
      { key: 'expert', content: answer.expertName ?? 'Nobody' },
      {
        key: 'question',
        content: <Link href={`/browse/${answer.issueKey}`}>{answer.issueKey}</Link>,
      },
      { key: 'age', content: `${answer.confirmedAgo} ago` },
    ],
  };
}

export function OutdatedAnswers({ answers }) {
  return <DynamicTable head={head} rows={answers.map(toRow)} />;
}
