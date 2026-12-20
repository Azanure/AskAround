import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import ForgeReconciler, { Heading, SectionMessage, Spinner, Stack, Text } from '@forge/react';
import { GapsTable } from './GapsTable';
import { Helpers } from './Helpers';
import { OutdatedAnswers } from './OutdatedAnswers';
import { RecentAnswers } from './RecentAnswers';
import { Summary } from './Summary';
import { Topics } from './Topics';

function Dashboard() {
  const [data, setData] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    invoke('loadDashboard')
      .then(setData)
      .catch(() => setHasFailed(true));
  }, []);

  if (hasFailed) {
    return (
      <SectionMessage appearance="error" title="AskAround could not load the questions">
        <Text>Please reload the page and try again.</Text>
      </SectionMessage>
    );
  }

  if (data === null) {
    return <Spinner label="Loading the questions" />;
  }

  return (
    <Stack space="space.400">
      <Stack space="space.100">
        <Heading size="large">Knowledge gaps</Heading>
        <Text>What people needed to know and could not find written down.</Text>
      </Stack>

      <Summary data={data} />

      <Stack space="space.100">
        <Heading size="medium">Not documented yet</Heading>
        <GapsTable gaps={data.gaps} />
      </Stack>

      <Stack space="space.100">
        <Heading size="medium">What people ask about</Heading>
        <Topics topics={data.topics} />
      </Stack>

      {data.outdatedAnswers.length > 0 && (
        <Stack space="space.100">
          <Heading size="medium">May be out of date</Heading>
          <OutdatedAnswers answers={data.outdatedAnswers} />
        </Stack>
      )}

      <Stack space="space.100">
        <Heading size="medium">Recently documented</Heading>
        <RecentAnswers answers={data.recentAnswers} />
      </Stack>

      <Stack space="space.100">
        <Heading size="medium">Thanks to</Heading>
        <Helpers helpers={data.helpers} />
      </Stack>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <Dashboard />
  </React.StrictMode>,
);
