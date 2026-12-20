import React from 'react';
import { DynamicTable } from '@forge/react';

const head = {
  cells: [
    { key: 'name', content: 'Name', width: 50 },
    { key: 'answers', content: 'Questions answered', width: 20 },
    { key: 'people', content: 'People helped', width: 15 },
    { key: 'solved', content: 'Said it solved it', width: 15 },
  ],
};

function toRow(helper) {
  return {
    key: helper.accountId,
    cells: [
      { key: 'name', content: helper.name },
      { key: 'answers', content: String(helper.answers) },
      { key: 'people', content: String(helper.peopleHelped) },
      { key: 'solved', content: String(helper.solvedCount) },
    ],
  };
}

export function Helpers({ helpers }) {
  return (
    <DynamicTable
      head={head}
      rows={helpers.map(toRow)}
      emptyView="The people who answer questions are listed here."
    />
  );
}
