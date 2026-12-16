import React, { useState } from 'react';
import { invoke } from '@forge/bridge';
import {
  AdfRenderer,
  Box,
  Button,
  CommentEditor,
  Heading,
  Inline,
  Label,
  LoadingButton,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from '@forge/react';
import { hasText } from '../adf.js';
import { buildAnswerPage } from '../answer-page.js';

const previewStyles = {
  borderColor: 'color.border',
  borderRadius: 'border.radius',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  padding: 'space.200',
};

export function AnswerForm({ question, onPublished }) {
  const [title, setTitle] = useState(question.draft?.title ?? question.question);
  const [answer, setAnswer] = useState(question.draft?.answer ?? null);

  // The editor only reads its starting content once, so it is kept apart from
  // the answer, which changes with every key press.
  const [startingAnswer, setStartingAnswer] = useState(answer);

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [message, setMessage] = useState(null);

  const isComplete = title.trim() !== '' && hasText(answer);
  const isBusy = isSaving || isPublishing;

  function showEditor() {
    setStartingAnswer(answer);
    setIsPreviewing(false);
    setMessage(null);
  }

  function showPreview() {
    setIsPreviewing(true);
    setMessage(null);
  }

  function changeTitle(event) {
    setTitle(event.target.value);
    setMessage(null);
  }

  function changeAnswer(newAnswer) {
    setAnswer(newAnswer);
    setMessage(null);
  }

  async function saveDraft() {
    setIsSaving(true);
    setMessage(null);

    try {
      const result = await invoke('saveDraft', { title, answer });

      if (result.saved) {
        setMessage({ appearance: 'success', text: 'Draft saved. Nothing has been published.' });
      } else {
        setMessage({ appearance: 'error', text: result.reason });
      }
    } catch (error) {
      setMessage({ appearance: 'error', text: 'The draft could not be saved. Please try again.' });
    }

    setIsSaving(false);
  }

  async function publish() {
    setIsPublishing(true);
    setMessage(null);

    try {
      const result = await invoke('publishAnswer', { title, answer });

      if (result.published) {
        onPublished(result.page, result.warnings);
        return;
      }

      setMessage({ appearance: 'error', text: result.reason });
    } catch (error) {
      setMessage({
        appearance: 'error',
        text: 'Something went wrong. Reload the page to check whether the answer was published.',
      });
    }

    setIsPublishing(false);
  }

  return (
    <Stack space="space.200">
      {isPreviewing ? (
        <Box xcss={previewStyles}>
          <Stack space="space.200">
            <Heading size="large">{title}</Heading>
            <AdfRenderer
              document={buildAnswerPage({
                question: question.question,
                answer,
                expertName: question.expertName,
                issueKey: question.issueKey,
              })}
            />
          </Stack>
        </Box>
      ) : (
        <Stack space="space.200">
          <Text>Your answer will become a Confluence page, so the next person can find it.</Text>
          <Stack space="space.050">
            <Label labelFor="page-title">Page title</Label>
            <Textfield id="page-title" value={title} onChange={changeTitle} />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="answer">Answer</Label>
            <CommentEditor
              assistiveLabel="Answer"
              defaultValue={startingAnswer ?? undefined}
              onChange={changeAnswer}
            />
          </Stack>
        </Stack>
      )}

      {message && (
        <SectionMessage appearance={message.appearance}>
          <Text>{message.text}</Text>
        </SectionMessage>
      )}

      <Inline space="space.100">
        {isPreviewing ? (
          <>
            <LoadingButton
              appearance="primary"
              isDisabled={isBusy}
              isLoading={isPublishing}
              onClick={publish}
            >
              Approve and publish
            </LoadingButton>
            <Button isDisabled={isBusy} onClick={showEditor}>
              Back to editing
            </Button>
          </>
        ) : (
          <Button appearance="primary" isDisabled={!isComplete || isBusy} onClick={showPreview}>
            Preview page
          </Button>
        )}
        <LoadingButton isDisabled={!isComplete || isBusy} isLoading={isSaving} onClick={saveDraft}>
          Save draft
        </LoadingButton>
      </Inline>
    </Stack>
  );
}
