/**
 * Parses JSON from a string without throwing.
 * @param {string} text
 * @returns {{ ok: true, value: unknown } | { ok: false, error: string }}
 */
function safeJsonParse(text) {
  if (typeof text !== 'string') {
    return { ok: false, error: 'Expected a text payload.' };
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: 'Empty message body.' };
  }
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    return { ok: false, error: 'Invalid JSON. Send a single JSON object.' };
  }
}

module.exports = { safeJsonParse };
