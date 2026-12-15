import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import ForgeReconciler, { SectionMessage, Spinner, Text } from '@forge/react';
import { AnswerForm } from './AnswerForm';

function AnswerPanel() {
  const [question, setQuestion] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    invoke('loadAnswer')
      .then(setQuestion)
      .catch(() => setHasFailed(true));
  }, []);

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

  return <AnswerForm question={question} />;
}

ForgeReconciler.render(
  <React.StrictMode>
    <AnswerPanel />
  </React.StrictMode>,
);
