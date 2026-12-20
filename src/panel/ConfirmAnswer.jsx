import React, { useState } from 'react';
import { invoke } from '@forge/bridge';
import { LoadingButton, SectionMessage, Stack, Text } from '@forge/react';

// Lets the expert say that the page is right, with a button such as "Still correct".
export function ConfirmAnswer({ buttonText, onChanged }) {
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);

  async function confirm() {
    setIsWorking(true);
    setErrorText(null);

    try {
      const result = await invoke('confirmAnswer');

      if (result.saved) {
        await onChanged(result.warnings);
        return;
      }

      setErrorText(result.reason);
    } catch (error) {
      setErrorText('Something went wrong. Reload the page and try again.');
    }

    setIsWorking(false);
  }

  return (
    <Stack space="space.150" alignInline="start">
      {errorText && (
        <SectionMessage appearance="error">
          <Text>{errorText}</Text>
        </SectionMessage>
      )}
      <LoadingButton appearance="primary" isLoading={isWorking} onClick={confirm}>
        {buttonText}
      </LoadingButton>
    </Stack>
  );
}
