const { MESSAGE_TYPE } = require('../websocket/constants');

const DEFAULT_SESSION = 'default-session';

/**
 * Validates a client WebSocket JSON body.
 * Expected: { type: "user_message", payload: { text: string }, sessionId?: string }
 * @param {unknown} raw
 * @returns {{ ok: true, text: string, sessionId: string } | { ok: false, error: string }}
 */
function validateUserMessage(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Message must be a JSON object.' };
  }

  const { type, payload, sessionId } = raw;

  if (type !== MESSAGE_TYPE.USER) {
    return {
      ok: false,
      error: `Invalid or missing type. Expected "${MESSAGE_TYPE.USER}".`,
    };
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Missing or invalid payload.' };
  }

  const text = payload.text;
  if (typeof text !== 'string') {
    return { ok: false, error: 'Message text must be a string.' };
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: 'Message cannot be empty.' };
  }

  let resolvedSession = DEFAULT_SESSION;
  if (typeof sessionId === 'string' && sessionId.trim()) {
    resolvedSession = sessionId.trim().slice(0, 256);
  }

  return { ok: true, text: trimmed, sessionId: resolvedSession };
}

module.exports = { validateUserMessage, DEFAULT_SESSION };
