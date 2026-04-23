const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../../.env') });

function loadEnv() {
  const port = Number(process.env.PORT) || 3000;
  const googleProjectId = process.env.GOOGLE_PROJECT_ID || '';
  const credentialsRaw = process.env.GOOGLE_APPLICATION_CREDENTIALS || '';
  const languageCode = process.env.DIALOGFLOW_LANGUAGE_CODE || 'en-US';

  const googleApplicationCredentials = credentialsRaw
    ? path.isAbsolute(credentialsRaw)
      ? credentialsRaw
      : path.resolve(__dirname, '../../', credentialsRaw)
    : '';

  return {
    port,
    googleProjectId,
    googleApplicationCredentials,
    languageCode,
  };
}

module.exports = { loadEnv };
