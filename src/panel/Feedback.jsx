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
  TextArea,
} from '@forge/react';

// Asks the people who had the question whether the answer helped.
export function Feedback({ hasSolved, onChanged }) {
  const [isWritingMissing, setIsWritingMissing] = useState(false);
  const [missing, setMissing] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);

  async function send(functionKey, payload) {
    setIsWorking(true);
    setErrorText(null);

    try {
      const result = await invoke(functionKey, payload);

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

  const error = errorText && (
    <SectionMessage appearance="error">
      <Text>{errorText}</Text>
    </SectionMessage>
  );

  if (isWritingMissing) {
    return (
      <Stack space="space.150">
        <Stack space="space.050">
          <Label labelFor="missing">What is missing or wrong?</Label>
          <TextArea
            id="missing"
            value={missing}
            onChange={(event) => setMissing(event.target.value)}
          />
        </Stack>
        <Text>The question will be reopened and the expert will see this as a comment.</Text>
        {error}
        <Inline space="space.100">
          <LoadingButton
            appearance="primary"
            isDisabled={missing.trim() === '' || isWorking}
            isLoading={isWorking}
            onClick={() => send('reportMissing', { missing })}
          >
            Ask for more
          </LoadingButton>
          <Button
            appearance="subtle"
            isDisabled={isWorking}
            onClick={() => setIsWritingMissing(false)}
          >
            Cancel
          </Button>
        </Inline>
      </Stack>
    );
  }

  return (
    <Stack space="space.150">
      <Text>{hasSolved ? 'You said that this solved it.' : 'Did this solve it?'}</Text>
      {error}
      <Inline space="space.100">
        {!hasSolved && (
          <LoadingButton isLoading={isWorking} onClick={() => send('markSolved')}>
            Yes, thank the expert
          </LoadingButton>
        )}
        <Button
          appearance={hasSolved ? 'subtle' : 'default'}
          isDisabled={isWorking}
          onClick={() => setIsWritingMissing(true)}
        >
          Something is missing
        </Button>
      </Inline>
    </Stack>
  );
}
