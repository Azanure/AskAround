import React, { useState } from 'react';
import { Button, Inline } from '@forge/react';
import { HandOver } from './HandOver';
import { LinkExistingPage } from './LinkExistingPage';

// What the expert can do instead of writing an answer.
export function OtherOptions({ onPublished, onHandedOver }) {
  const [openOption, setOpenOption] = useState(null);

  function close() {
    setOpenOption(null);
  }

  if (openOption === 'existing-page') {
    return <LinkExistingPage onPublished={onPublished} onCancel={close} />;
  }

  if (openOption === 'hand-over') {
    return <HandOver onHandedOver={onHandedOver} onCancel={close} />;
  }

  return (
    <Inline space="space.100">
      <Button appearance="subtle" onClick={() => setOpenOption('existing-page')}>
        Already documented?
      </Button>
      <Button appearance="subtle" onClick={() => setOpenOption('hand-over')}>
        Not the right person?
      </Button>
    </Inline>
  );
}
