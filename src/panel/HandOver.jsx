import React, { useState } from 'react';
import { invoke } from '@forge/bridge';
import {
  Button,
  Inline,
  LoadingButton,
  SectionMessage,
  Stack,
  Text,
  UserPicker,
} from '@forge/react';
import { SuggestedColleagues } from './SuggestedColleagues';

// Lets the expert pass the question on to a colleague, or decline it.
export function HandOver({ onChanged, onCancel }) {
  const [newExpertId, setNewExpertId] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);

  function choosePerson(person) {
    setNewExpertId(person?.id ?? null);
    setErrorText(null);
  }

  async function handOver(chosenExpertId) {
    setIsWorking(true);
    setErrorText(null);

    try {
      const result = await invoke('handOver', { newExpertId: chosenExpertId });

      if (result.handedOver) {
        await onChanged(result.warnings);
        return;
      }

      setErrorText(result.reason);
    } catch (error) {
      setErrorText('Something went wrong. Reload the page to check who is assigned.');
    }

    setIsWorking(false);
  }

  return (
    <Stack space="space.200">
      <Text>
        When you pass the question on, everyone waiting for the answer will be told. Your draft will
        be removed.
      </Text>

      <SuggestedColleagues isDisabled={isWorking} onChoose={handOver} />

      <UserPicker
        name="new-expert"
        label="Or choose someone else"
        placeholder="Choose a colleague"
        onChange={choosePerson}
      />

      {errorText && (
        <SectionMessage appearance="error">
          <Text>{errorText}</Text>
        </SectionMessage>
      )}

      <Inline space="space.100">
        <LoadingButton
          appearance="primary"
          isDisabled={newExpertId === null || isWorking}
          isLoading={isWorking}
          onClick={() => handOver(newExpertId)}
        >
          Pass it on
        </LoadingButton>
        <Button isDisabled={isWorking} onClick={() => handOver(null)}>
          I don't know who to ask
        </Button>
        <Button appearance="subtle" isDisabled={isWorking} onClick={onCancel}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}
