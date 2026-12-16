import React from 'react';
import { Link, SectionMessage, Stack, Text } from '@forge/react';

export function PublishedAnswer({ page, warnings }) {
  return (
    <Stack space="space.200">
      <SectionMessage appearance="success" title="This question has been answered">
        <Text>
          Read the answer:{' '}
          <Link href={page.url} openNewTab>
            {page.title}
          </Link>
        </Text>
      </SectionMessage>

      {warnings.map((warning) => (
        <SectionMessage key={warning} appearance="warning">
          <Text>{warning}</Text>
        </SectionMessage>
      ))}
    </Stack>
  );
}
