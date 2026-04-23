/**
 * Maps Dialogflow / gRPC style errors to a short user-facing string.
 * @param {Error} err
 * @returns {string}
 */
function userMessageFromDialogflowError(err) {
  const code = err && err.code;
  const message = (err && err.message) || String(err);

  if (code === 7 || /PERMISSION_DENIED/i.test(message)) {
    return 'The chat service is not authorized. Check your Google Cloud project and service account.';
  }
  if (code === 5 || /NOT_FOUND/i.test(message)) {
    return 'The Dialogflow agent was not found. Confirm GOOGLE_PROJECT_ID and that Dialogflow ES is enabled.';
  }
  if (code === 14 || /UNAVAILABLE/i.test(message)) {
    return 'Dialogflow is temporarily unavailable. Please try again in a few seconds.';
  }
  if (code === 4 || /DEADLINE_EXCEEDED/i.test(message)) {
    return 'The request took too long. Please try a shorter message or try again.';
  }
  if (code === 16 || /UNAUTHENTICATED/i.test(message)) {
    return 'Authentication with Google Cloud failed. Check GOOGLE_APPLICATION_CREDENTIALS.';
  }

  return 'The assistant is temporarily unavailable. Please try again later.';
}

module.exports = { userMessageFromDialogflowError };
