import React from 'react';
import { SectionMessage, Stack, Text } from '@forge/react';

export function Warnings({ warnings }) {
  return (
    <Stack space="space.100">
      {warnings.map((warning) => (
        <SectionMessage key={warning} appearance="warning">
          <Text>{warning}</Text>
        </SectionMessage>
      ))}
    </Stack>
  );
}
