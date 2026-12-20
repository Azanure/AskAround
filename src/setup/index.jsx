import React, { useEffect, useState } from 'react';
import { invoke } from '@forge/bridge';
import ForgeReconciler, {
  Heading,
  Label,
  Link,
  LoadingButton,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  Textfield,
} from '@forge/react';

function Field({ id, label, value, onChange }) {
  return (
    <Stack space="space.050">
      <Label labelFor={id}>{label}</Label>
      <Textfield id={id} value={value} onChange={(event) => onChange(event.target.value)} />
    </Stack>
  );
}

// Says whether the project or space is already there, so the admin knows
// what pressing the button will do.
function CurrentState({ found, kind }) {
  if (found) {
    return (
      <Text>
        AskAround uses <Link href={found.url}>{found.name}</Link>. Keep the key to go on using it.
      </Text>
    );
  }

  return <Text>This {kind} doesn't exist yet. AskAround will create it.</Text>;
}

function Result({ result }) {
  const wordFor = (item) => (item.wasCreated ? 'Created' : 'Using');

  return (
    <SectionMessage appearance="success" title="AskAround is ready">
      <Stack space="space.100">
        <Text>
          {wordFor(result.project)} the Jira project{' '}
          <Link href={result.project.url}>{result.project.name}</Link> for the questions.
        </Text>
        <Text>
          {wordFor(result.space)} the Confluence space{' '}
          <Link href={result.space.url}>{result.space.name}</Link> for the answers.
        </Text>
        <Text>
          Next, open Rovo Chat, choose the AskAround agent and ask it something. The knowledge
          gaps dashboard is in Jira, under Apps &gt; AskAround.
        </Text>
      </Stack>
    </SectionMessage>
  );
}

function SetupPage() {
  const [state, setState] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [values, setValues] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [errorText, setErrorText] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    invoke('loadSetup')
      .then((loaded) => {
        setState(loaded);
        setValues(loaded.defaults ?? null);
      })
      .catch(() => setHasFailed(true));
  }, []);

  // The last result no longer applies once something is changed.
  function change(name) {
    return (value) => {
      setValues({ ...values, [name]: value });
      setResult(null);
      setErrorText(null);
    };
  }

  async function setUp() {
    setIsWorking(true);
    setErrorText(null);
    setResult(null);

    try {
      const answer = await invoke('setUp', values);

      if (answer.isDone) {
        // The project and space exist now, so the form shows them as in use.
        // The keys come back cleaned, for example in capitals.
        const savedValues = {
          ...values,
          projectKey: answer.project.key,
          spaceKey: answer.space.key,
        };

        setState({ ...state, defaults: savedValues, project: answer.project, space: answer.space });
        setValues(savedValues);
        setResult(answer);
      } else {
        setErrorText(answer.reason);
      }
    } catch (error) {
      setErrorText('Something went wrong. Reload the page to see what was set up.');
    }

    setIsWorking(false);
  }

  if (hasFailed) {
    return (
      <SectionMessage appearance="error" title="The setup could not be loaded">
        <Text>Please reload the page and try again.</Text>
      </SectionMessage>
    );
  }

  if (state === null) {
    return <Spinner label="Loading the setup" />;
  }

  if (!state.isAdmin) {
    return (
      <SectionMessage appearance="warning">
        <Text>Only Jira admins can set up AskAround.</Text>
      </SectionMessage>
    );
  }

  // The two values are set one after the other, so the form waits for both.
  if (values === null) {
    return <Spinner label="Loading the setup" />;
  }

  // The keys may be changed in the form, so the current state only applies
  // while they are the same.
  const projectFound = values.projectKey === state.defaults.projectKey ? state.project : null;
  const spaceFound = values.spaceKey === state.defaults.spaceKey ? state.space : null;

  return (
    <Stack space="space.300">
      <Text>
        AskAround sends each question to an expert as a Jira work item, and publishes their
        answer as a Confluence page. Choose where both go. Existing ones are used as they are.
      </Text>

      <Stack space="space.150">
        <Heading size="medium">Jira project for the questions</Heading>
        <CurrentState found={projectFound} kind="project" />
        <Field id="project-name" label="Name" value={values.projectName} onChange={change('projectName')} />
        <Field id="project-key" label="Key" value={values.projectKey} onChange={change('projectKey')} />
      </Stack>

      <Stack space="space.150">
        <Heading size="medium">Confluence space for the answers</Heading>
        <CurrentState found={spaceFound} kind="space" />
        <Field id="space-name" label="Name" value={values.spaceName} onChange={change('spaceName')} />
        <Field id="space-key" label="Key" value={values.spaceKey} onChange={change('spaceKey')} />
      </Stack>

      {errorText && (
        <SectionMessage appearance="error">
          <Text>{errorText}</Text>
        </SectionMessage>
      )}

      {result && <Result result={result} />}

      <Stack alignInline="start">
        <LoadingButton appearance="primary" isLoading={isWorking} onClick={setUp}>
          {projectFound && spaceFound ? 'Save' : 'Set up AskAround'}
        </LoadingButton>
      </Stack>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <SetupPage />
  </React.StrictMode>,
);
