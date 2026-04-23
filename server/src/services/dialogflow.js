const { SessionsClient } = require('@google-cloud/dialogflow');

const FALLBACK_REPLY =
  'Sorry, I did not get a clear answer. Please try rephrasing your question.';

function createDialogflowService(config) {
  const { googleProjectId, googleApplicationCredentials, languageCode } = config;

  const clientOptions = googleApplicationCredentials
    ? { keyFilename: googleApplicationCredentials }
    : {};

  const sessionsClient = new SessionsClient(clientOptions);

  /**
   * @param {string} sessionId
   * @param {string} text
   * @returns {Promise<{ fulfillmentText: string, intentName: string }>}
   */
  async function detectIntent(sessionId, text) {
    if (!googleProjectId) {
      const err = new Error('GOOGLE_PROJECT_ID is not configured.');
      err.code = 'CONFIG';
      throw err;
    }

    const sessionPath = sessionsClient.projectAgentSessionPath(
      googleProjectId,
      sessionId
    );

    const request = {
      session: sessionPath,
      queryInput: {
        text: {
          text,
          languageCode,
        },
      },
    };

    const [response] = await sessionsClient.detectIntent(request);
    const result = response.queryResult;

    let fulfillmentText = (result.fulfillmentText || '').trim();
    if (!fulfillmentText) {
      fulfillmentText = FALLBACK_REPLY;
    }

    const intentName =
      result.intent && result.intent.displayName
        ? result.intent.displayName
        : 'unknown';

    return { fulfillmentText, intentName };
  }

  return { detectIntent, FALLBACK_REPLY };
}

module.exports = { createDialogflowService, FALLBACK_REPLY };
