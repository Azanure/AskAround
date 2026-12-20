import React, { useState } from 'react';
import { invoke, rovo } from '@forge/bridge';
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

// These identify the agent declared in the manifest.
const AGENT_NAME = 'AskAround';
const AGENT_KEY = 'askaround-agent';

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
  const [editorVersion, setEditorVersion] = useState(0);

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isOpeningAgent, setIsOpeningAgent] = useState(false);
  const [isLoadingVersion, setIsLoadingVersion] = useState(false);

  const [isWaitingForAgent, setIsWaitingForAgent] = useState(false);
  const [message, setMessage] = useState(null);

  const isComplete = title.trim() !== '' && hasText(answer);
  const isBusy = isSaving || isPublishing || isOpeningAgent || isLoadingVersion;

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

  // The agent reads the notes from the work item, so they are saved first.
  async function askAgentToCleanUp() {
    setIsOpeningAgent(true);
    setMessage(null);

    try {
      const result = await invoke('saveDraft', { title, answer });

      if (result.saved) {
        await rovo.open({
          type: 'forge',
          agentName: AGENT_NAME,
          agentKey: AGENT_KEY,
          prompt: `Turn my notes on ${question.issueKey} into a clean page.`,
        });

        setIsWaitingForAgent(true);
      } else {
        setMessage({ appearance: 'error', text: result.reason });
      }
    } catch (error) {
      setMessage({
        appearance: 'error',
        text: 'AskAround could not be opened. Check that Rovo is available on this site.',
      });
    }

    setIsOpeningAgent(false);
  }

  async function loadNewVersion() {
    setIsLoadingVersion(true);
    setMessage(null);

    try {
      const { draft } = await invoke('loadAnswer');

      if (draft?.isCleanVersion) {
        setTitle(draft.title);
        setAnswer(draft.answer);
        setStartingAnswer(draft.answer);
        setEditorVersion(editorVersion + 1);
        setIsWaitingForAgent(false);
        setMessage({
          appearance: 'success',
          text: 'New version loaded. Check it before publishing.',
        });
      } else {
        setMessage({
          appearance: 'information',
          text: 'There is no new version yet. Tell AskAround in the chat to save it first.',
        });
      }
    } catch (error) {
      setMessage({
        appearance: 'error',
        text: 'The new version could not be loaded. Please try again.',
      });
    }

    setIsLoadingVersion(false);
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
          <Text>
            Rough notes are fine: AskAround can turn them into a clean page. Nothing is published
            until you approve it.
          </Text>
          <Stack space="space.050">
            <Label labelFor="page-title">Page title</Label>
            <Textfield id="page-title" value={title} onChange={changeTitle} />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="answer">Answer</Label>
            <CommentEditor
              key={editorVersion}
              assistiveLabel="Answer"
              defaultValue={startingAnswer ?? undefined}
              onChange={changeAnswer}
            />
          </Stack>
        </Stack>
      )}

      {isWaitingForAgent && !isPreviewing && (
        <SectionMessage appearance="information" title="AskAround is working on your notes">
          <Stack space="space.100">
            <Text>
              Continue in the chat. Once the new version is saved, load it here. It replaces the text
              above.
            </Text>
            <Inline>
              <LoadingButton isDisabled={isBusy} isLoading={isLoadingVersion} onClick={loadNewVersion}>
                Load new version
              </LoadingButton>
            </Inline>
          </Stack>
        </SectionMessage>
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
          <>
            <Button appearance="primary" isDisabled={!isComplete || isBusy} onClick={showPreview}>
              Preview page
            </Button>
            <LoadingButton
              isDisabled={!isComplete || isBusy}
              isLoading={isOpeningAgent}
              onClick={askAgentToCleanUp}
            >
              Clean up my notes
            </LoadingButton>
          </>
        )}
        <LoadingButton isDisabled={!isComplete || isBusy} isLoading={isSaving} onClick={saveDraft}>
          Save draft
        </LoadingButton>
      </Inline>
    </Stack>
  );
}
