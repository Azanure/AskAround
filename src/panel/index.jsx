import React, { useEffect, useState } from 'react';
import { invoke, view } from '@forge/bridge';
import ForgeReconciler, { SectionMessage, Spinner, Stack, Text } from '@forge/react';
import { AnswerForm } from './AnswerForm';
import { OtherOptions } from './OtherOptions';
import { PublishedAnswer } from './PublishedAnswer';
import { Warnings } from './Warnings';

function getWaitingText(followerCount) {
  if (followerCount === 1) {
    return '1 other person is waiting for this answer too.';
  }

  return `${followerCount} other people are waiting for this answer too.`;
}

function QuestionStatus({ question, onPublished, onHandedOver }) {
  if (question.page !== null) {
    return <PublishedAnswer page={question.page} />;
  }

  if (question.expertName === null) {
    return (
      <SectionMessage appearance="warning" title="Nobody is assigned to this question">
        <Text>Assign it to the person who should answer it.</Text>
      </SectionMessage>
    );
  }

  if (!question.canAnswer) {
    return (
      <SectionMessage appearance="information" title={`Waiting for ${question.expertName}`}>
        <Text>Only the person assigned to this question can answer it.</Text>
      </SectionMessage>
    );
  }

  return (
    <Stack space="space.200">
      {question.followerCount > 0 && <Text>{getWaitingText(question.followerCount)}</Text>}
      <AnswerForm question={question} onPublished={onPublished} />
      <OtherOptions onPublished={onPublished} onHandedOver={onHandedOver} />
    </Stack>
  );
}

function AnswerPanel() {
  const [question, setQuestion] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [warnings, setWarnings] = useState([]);

  async function loadQuestion() {
    try {
      setQuestion(await invoke('loadAnswer'));
    } catch (error) {
      setHasFailed(true);
    }
  }

  useEffect(() => {
    loadQuestion();
  }, []);

  // Makes Jira show the new status, assignee and comment. Skipped when there
  // are warnings, because refreshing can also reload the panel and hide them.
  function showChanges(newWarnings) {
    setWarnings(newWarnings);

    if (newWarnings.length === 0) {
      view.refresh();
    }
  }

  function handlePublished(page, newWarnings) {
    setQuestion({ ...question, page });
    showChanges(newWarnings);
  }

  async function handleHandedOver(newWarnings) {
    await loadQuestion();
    showChanges(newWarnings);
  }

  if (hasFailed) {
    return (
      <SectionMessage appearance="error" title="AskAround could not load this question">
        <Text>Please reload the page and try again.</Text>
      </SectionMessage>
    );
  }

  if (question === null) {
    return <Spinner label="Loading the question" />;
  }

  return (
    <Stack space="space.200">
      <QuestionStatus
        question={question}
        onPublished={handlePublished}
        onHandedOver={handleHandedOver}
      />
      <Warnings warnings={warnings} />
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <AnswerPanel />
  </React.StrictMode>,
);
