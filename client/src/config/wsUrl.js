/**
 * WebSocket URL for the chat backend.
 * - Default: same host as the page + `/ws` (works with Vite dev and `vite preview` proxy).
 * - Cross-origin production: set `VITE_WS_URL` at build time (e.g. `wss://api.example.com/ws`).
 */
export function getWebSocketUrl() {
  const explicit = import.meta.env.VITE_WS_URL;
  if (typeof explicit === 'string' && explicit.trim()) {
    return explicit.trim();
  }

  if (typeof window !== 'undefined' && window.location.host) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  return 'ws://127.0.0.1:3000/ws';
}
