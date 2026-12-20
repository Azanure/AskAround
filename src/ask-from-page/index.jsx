import React, { useState } from 'react';
import { requestConfluence, view } from '@forge/bridge';
import ForgeReconciler, {
  Label,
  LoadingButton,
  SectionMessage,
  Stack,
  Text,
  TextArea,
} from '@forge/react';
import { openAgent } from '../agent.js';

// The page's title isn't part of the context, so it is read from Confluence.
// The link is enough if that fails.
async function describePage() {
  const { siteUrl, extension } = await view.getContext();
  const pageId = extension.content.id;
  const link = `${siteUrl}/wiki/pages/viewpage.action?pageId=${pageId}`;

  try {
    const response = await requestConfluence(`/wiki/api/v2/pages/${pageId}`);
    const page = await response.json();
    return page.title ? `"${page.title}" (${link})` : link;
  } catch (error) {
    return link;
  }
}

function AskFromPage() {
  const [question, setQuestion] = useState('');
  const [isOpening, setIsOpening] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function ask() {
    setIsOpening(true);
    setHasFailed(false);

    try {
      const page = await describePage();
      await openAgent(
        `I am reading the page ${page} and it does not answer my question: ${question.trim()}`,
      );
    } catch (error) {
      setHasFailed(true);
      setIsOpening(false);
      return;
    }

    // The conversation continues in the chat, so the form is no longer needed.
    view.close();
  }

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        <Label labelFor="question">What did you not find on this page?</Label>
        <TextArea
          id="question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
      </Stack>
      <Text>AskAround looks for the answer elsewhere, and finds someone to ask if needed.</Text>

      {hasFailed && (
        <SectionMessage appearance="error">
          <Text>The chat could not be opened. Please check that Rovo is available.</Text>
        </SectionMessage>
      )}

      <Stack alignInline="start">
        <LoadingButton
          appearance="primary"
          isDisabled={question.trim() === '' || isOpening}
          isLoading={isOpening}
          onClick={ask}
        >
          Ask AskAround
        </LoadingButton>
      </Stack>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <AskFromPage />
  </React.StrictMode>,
);
