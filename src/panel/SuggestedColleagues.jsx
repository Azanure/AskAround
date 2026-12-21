import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import { Button, Heading, Inline, Link, Spinner, Stack, Text, User } from '@forge/react';

function Suggestion({ colleague, isDisabled, onChoose }) {
  const { accountId, name, evidence } = colleague;

  return (
    <Inline space="space.200" alignBlock="center" spread="space-between">
      <Stack space="space.050">
        <User accountId={accountId} />
        <Text>
          {evidence.reason}:{' '}
          <Link href={evidence.url} openNewTab>
            {evidence.title}
          </Link>
        </Text>
      </Stack>
      <Button isDisabled={isDisabled} onClick={() => onChoose(accountId)}>
        Pass on to {name}
      </Button>
    </Inline>
  );
}

// Shows who else might know the answer. The expert can still choose someone
// by hand, so a failed search only shows a short message.
export function SuggestedColleagues({ isDisabled, onChoose }) {
  const [colleagues, setColleagues] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    async function loadColleagues() {
      try {
        setColleagues(await invoke('suggestColleagues'));
      } catch (error) {
        setHasFailed(true);
      }
    }

    loadColleagues();
  }, []);

  if (hasFailed) {
    return <Text>AskAround could not look for other people.</Text>;
  }

  if (colleagues === null) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="small" label="Looking for other people" />
        <Text>Looking for other people who might know...</Text>
      </Inline>
    );
  }

  if (colleagues.length === 0) {
    return <Text>AskAround found nobody else who might know.</Text>;
  }

  return (
    <Stack space="space.150">
      <Heading size="small">They might know</Heading>
      {colleagues.map((colleague) => (
        <Suggestion
          key={colleague.accountId}
          colleague={colleague}
          isDisabled={isDisabled}
          onChoose={onChoose}
        />
      ))}
    </Stack>
  );
}
