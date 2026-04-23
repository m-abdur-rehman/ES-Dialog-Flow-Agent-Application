const { safeJsonParse } = require('../utils/safeJsonParse');
const { validateUserMessage } = require('../utils/validation');
const { botPayload, errorPayload } = require('../utils/wsPayload');
const { userMessageFromDialogflowError } = require('../services/dialogflowErrors');
const { sendJson } = require('./send');

/**
 * Handles one inbound WebSocket text frame from the client.
 * @param {import('ws').WebSocket} ws
 * @param {string} rawString
 * @param {{ dialogflowService: { detectIntent: Function } }} deps
 */
async function handleClientText(ws, rawString, { dialogflowService }) {
  try {
    const parsed = safeJsonParse(rawString);
    if (!parsed.ok) {
      sendJson(ws, errorPayload(parsed.error));
      return;
    }

    const validation = validateUserMessage(parsed.value);
    if (!validation.ok) {
      sendJson(ws, errorPayload(validation.error));
      return;
    }

    try {
      const { fulfillmentText } = await dialogflowService.detectIntent(
        validation.sessionId,
        validation.text
      );
      sendJson(ws, botPayload(fulfillmentText));
    } catch (err) {
      const logMsg = err && err.message ? err.message : String(err);
      console.error('[Dialogflow]', logMsg);
      const userText =
        err && err.code === 'CONFIG'
          ? 'The server is not fully configured. Ask the operator to set GOOGLE_PROJECT_ID.'
          : userMessageFromDialogflowError(err);
      sendJson(ws, errorPayload(userText));
    }
  } catch (err) {
    console.error('[WebSocket message]', err && err.message ? err.message : err);
    sendJson(
      ws,
      errorPayload('Something went wrong while handling your message.')
    );
  }
}

module.exports = { handleClientText };
