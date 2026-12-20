import React from 'react';
import { DynamicTable, ProgressBar } from '@forge/react';

const head = {
  cells: [
    { key: 'topic', content: 'Topic', width: 20 },
    { key: 'bar', content: '', width: 65 },
    { key: 'questions', content: 'Questions', width: 15 },
  ],
};

// The bars compare the topics with each other, so the most frequent one is full.
export function Topics({ topics }) {
  const highestCount = Math.max(...topics.map((topic) => topic.questions));

  const rows = topics.map(({ topic, questions }) => ({
    key: topic,
    cells: [
      { key: 'topic', content: topic },
      {
        key: 'bar',
        content: (
          <ProgressBar value={questions / highestCount} ariaLabel={`${questions} questions`} />
        ),
      },
      { key: 'questions', content: String(questions) },
    ],
  }));

  return (
    <DynamicTable
      head={head}
      rows={rows}
      emptyView="Topics appear here once several questions are about the same thing."
    />
  );
}
