import React from 'react';
import { DynamicTable, Link, Lozenge } from '@forge/react';

const ROWS_PER_PAGE = 10;

const head = {
  cells: [
    { key: 'question', content: 'Question', width: 50 },
    { key: 'expert', content: 'Who was asked', width: 20 },
    { key: 'people', content: 'People waiting', width: 15 },
    { key: 'age', content: 'Open for', width: 15 },
  ],
};

function toRow(gap) {
  const expert = gap.expertName ?? <Lozenge appearance="moved">Nobody</Lozenge>;

  return {
    key: gap.issueKey,
    cells: [
      {
        key: 'question',
        content: <Link href={`/browse/${gap.issueKey}`}>{gap.question}</Link>,
      },
      { key: 'expert', content: expert },
      { key: 'people', content: String(gap.peopleWaiting) },
      { key: 'age', content: gap.openFor },
    ],
  };
}

export function GapsTable({ gaps }) {
  return (
    <DynamicTable
      head={head}
      rows={gaps.map(toRow)}
      rowsPerPage={ROWS_PER_PAGE}
      emptyView="Every question has been answered."
    />
  );
}
