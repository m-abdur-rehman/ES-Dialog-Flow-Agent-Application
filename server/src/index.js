const http = require('http');
const express = require('express');
const { loadEnv } = require('./config/env');
const { createDialogflowService } = require('./services/dialogflow');
const { setupWebSocket } = require('./websocket/setup');

const env = loadEnv();
const app = express();

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

const httpServer = http.createServer(app);

const dialogflowService = createDialogflowService({
  googleProjectId: env.googleProjectId,
  googleApplicationCredentials: env.googleApplicationCredentials,
  languageCode: env.languageCode,
});

const { wsPath } = setupWebSocket(httpServer, dialogflowService);

httpServer.listen(env.port, () => {
  console.log(`HTTP:  http://127.0.0.1:${env.port}/health`);
  console.log(`WebSocket: ws://127.0.0.1:${env.port}${wsPath}`);
  if (env.googleProjectId) {
    console.log(
      `Dialogflow ES agent: projects/${env.googleProjectId}/agent (projectId=${env.googleProjectId})`
    );
  }
  if (!env.googleProjectId) {
    console.warn(
      '[config] GOOGLE_PROJECT_ID is missing. Set it in server/.env for Dialogflow.'
    );
  }
});
