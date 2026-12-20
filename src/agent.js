import { rovo } from '@forge/bridge';

// These identify the agent declared in the manifest.
const AGENT_NAME = 'AskAround';
const AGENT_KEY = 'askaround-agent';

// Opens the chat next to the current page and sends the message to AskAround.
export async function openAgent(message) {
  await rovo.open({
    type: 'forge',
    agentName: AGENT_NAME,
    agentKey: AGENT_KEY,
    prompt: message,
  });
}
