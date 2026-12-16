import React, { useEffect, useState } from 'react';
import { invoke, view } from '@forge/bridge';
import ForgeReconciler, { SectionMessage, Spinner, Text } from '@forge/react';
import { AnswerForm } from './AnswerForm';
import { PublishedAnswer } from './PublishedAnswer';

function AnswerPanel() {
  const [question, setQuestion] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    invoke('loadAnswer')
      .then(setQuestion)
      .catch(() => setHasFailed(true));
  }, []);

  function showPublishedPage(page, publishingWarnings) {
    setQuestion({ ...question, page });
    setWarnings(publishingWarnings);

    // Makes Jira show the new status, link and comment. Skipped when there are
    // warnings, because refreshing can also reload the panel and hide them.
    if (publishingWarnings.length === 0) {
      view.refresh();
    }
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

  if (question.page !== null) {
    return <PublishedAnswer page={question.page} warnings={warnings} />;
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

  return <AnswerForm question={question} onPublished={showPublishedPage} />;
}

ForgeReconciler.render(
  <React.StrictMode>
    <AnswerPanel />
  </React.StrictMode>,
);
