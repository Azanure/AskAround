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

// Lets the expert pass the question on to a colleague, or decline it.
export function HandOver({ onHandedOver }) {
  const [isOpen, setIsOpen] = useState(false);
  const [newExpertId, setNewExpertId] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);

  function choosePerson(person) {
    setNewExpertId(person?.id ?? null);
    setErrorText(null);
  }

  function close() {
    setIsOpen(false);
    setNewExpertId(null);
    setErrorText(null);
  }

  async function handOver(chosenExpertId) {
    setIsWorking(true);
    setErrorText(null);

    try {
      const result = await invoke('handOver', { newExpertId: chosenExpertId });

      if (result.handedOver) {
        onHandedOver(result.warnings);
        return;
      }

      setErrorText(result.reason);
    } catch (error) {
      setErrorText('Something went wrong. Reload the page to check who is assigned.');
    }

    setIsWorking(false);
  }

  if (!isOpen) {
    return (
      <Inline>
        <Button appearance="subtle" onClick={() => setIsOpen(true)}>
          Not the right person?
        </Button>
      </Inline>
    );
  }

  return (
    <Stack space="space.150">
      <UserPicker
        name="new-expert"
        label="Who should answer instead?"
        placeholder="Choose a colleague"
        onChange={choosePerson}
      />
      <Text>The person who asked will be told. Your draft will be removed.</Text>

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
        <Button appearance="subtle" isDisabled={isWorking} onClick={close}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}
