import api from '@forge/api';
import Resolver from '@forge/resolver';
import { buildDashboard } from './dashboard-data.js';
import { listQuestions } from './question-list.js';

// Runs as the current user, so people only see the questions they have access to.
async function loadDashboard() {
  const questions = await listQuestions(api.asUser());
  return buildDashboard(questions, new Date());
}

const resolver = new Resolver();
resolver.define('loadDashboard', loadDashboard);

// Handles the requests that the dashboard sends from the browser.
export const dashboard = resolver.getDefinitions();
