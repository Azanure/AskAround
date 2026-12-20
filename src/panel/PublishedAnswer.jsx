import React from 'react';
import { Link, SectionMessage, Stack, Text } from '@forge/react';
import { ConfirmAnswer } from './ConfirmAnswer';
import { Feedback } from './Feedback';

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long' });
}

function PageLink({ page }) {
  return (
    <Link href={page.url} openNewTab>
      {page.title}
    </Link>
  );
}

// Shown when someone said that the answer is not complete.
function MissingPart({ question, onChanged }) {
  return (
    <Stack space="space.200">
      <SectionMessage appearance="warning" title="Something is missing in the answer">
        <Text>{question.missing}</Text>
        <Text>
          Page: <PageLink page={question.page} />
        </Text>
      </SectionMessage>

      {question.canAnswer ? (
        <Stack space="space.100">
          <Text>Update the page in Confluence, then confirm it here.</Text>
          <ConfirmAnswer buttonText="I updated the page" onChanged={onChanged} />
        </Stack>
      ) : (
        <Text>Waiting for {question.expertName ?? 'an expert'} to update the page.</Text>
      )}
    </Stack>
  );
}

export function PublishedAnswer({ question, onChanged }) {
  if (question.missing !== null) {
    return <MissingPart question={question} onChanged={onChanged} />;
  }

  return (
    <Stack space="space.200">
      <SectionMessage appearance="success" title="This question has been answered">
        <Text>
          Read the answer: <PageLink page={question.page} />
        </Text>
        <Text>Last confirmed on {formatDate(question.confirmedAt)}.</Text>
      </SectionMessage>

      {question.isOutdated && question.canAnswer && (
        <Stack space="space.100">
          <Text>This answer was confirmed a while ago. Please check the page. Is it still correct?</Text>
          <ConfirmAnswer buttonText="Still correct" onChanged={onChanged} />
        </Stack>
      )}

      {question.canGiveFeedback && (
        <Feedback hasSolved={question.hasSolved} onChanged={onChanged} />
      )}
    </Stack>
  );
}
