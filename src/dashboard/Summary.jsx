import React from 'react';
import { Box, Heading, Inline, Stack, Text, xcss } from '@forge/react';

const cardStyle = xcss({
  backgroundColor: 'elevation.surface.raised',
  borderRadius: 'border.radius',
  boxShadow: 'elevation.shadow.raised',
  padding: 'space.200',
  minWidth: '180px',
});

function SummaryCard({ label, value }) {
  return (
    <Box xcss={cardStyle}>
      <Stack space="space.050">
        <Text>{label}</Text>
        <Heading size="large">{value}</Heading>
      </Stack>
    </Box>
  );
}

export function Summary({ data }) {
  return (
    <Inline space="space.200" shouldWrap>
      <SummaryCard label="Waiting for an answer" value={String(data.openCount)} />
      <SummaryCard label="Documented" value={String(data.answeredCount)} />
      <SummaryCard label="Typical time to answer" value={data.typicalAnswerTime ?? 'No data yet'} />
    </Inline>
  );
}
