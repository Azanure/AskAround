import React from 'react';
import { Link, SectionMessage, Text } from '@forge/react';

export function PublishedAnswer({ page }) {
  return (
    <SectionMessage appearance="success" title="This question has been answered">
      <Text>
        Read the answer:{' '}
        <Link href={page.url} openNewTab>
          {page.title}
        </Link>
      </Text>
    </SectionMessage>
  );
}
