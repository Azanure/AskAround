import React, { useState } from 'react';
import { invoke } from '@forge/bridge';
import {
  Button,
  Inline,
  Label,
  LoadingButton,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from '@forge/react';

// Lets the expert answer with a page that already exists.
export function LinkExistingPage({ onPublished, onCancel }) {
  const [address, setAddress] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);

  function changeAddress(event) {
    setAddress(event.target.value);
    setErrorText(null);
  }

  async function answerWithPage() {
    setIsWorking(true);
    setErrorText(null);

    try {
      const result = await invoke('answerWithExistingPage', { address });

      if (result.published) {
        onPublished(result.page, result.warnings);
        return;
      }

      setErrorText(result.reason);
    } catch (error) {
      setErrorText('Something went wrong. Reload the page to check whether the page was linked.');
    }

    setIsWorking(false);
  }

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        <Label labelFor="existing-page">Link of the Confluence page with the answer</Label>
        <Textfield id="existing-page" value={address} onChange={changeAddress} />
      </Stack>
      <Text>Everyone waiting for the answer will get this link, and the question will be closed.</Text>

      {errorText && (
        <SectionMessage appearance="error">
          <Text>{errorText}</Text>
        </SectionMessage>
      )}

      <Inline space="space.100">
        <LoadingButton
          appearance="primary"
          isDisabled={address.trim() === '' || isWorking}
          isLoading={isWorking}
          onClick={answerWithPage}
        >
          Answer with this page
        </LoadingButton>
        <Button appearance="subtle" isDisabled={isWorking} onClick={onCancel}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}
