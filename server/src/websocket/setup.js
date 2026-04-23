const { WebSocketServer } = require('ws');
const { handleClientText } = require('./handleClientText');
const { sendJson } = require('./send');
const { errorPayload } = require('../utils/wsPayload');

/** WebSocket path (must match client and Vite proxy in dev). */
const WS_PATH = '/ws';

function setupWebSocket(httpServer, dialogflowService) {
  const wss = new WebSocketServer({ server: httpServer, path: WS_PATH });

  wss.on('connection', (ws) => {
    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        sendJson(
          ws,
          errorPayload(
            'Binary frames are not supported. Send UTF-8 JSON text.'
          )
        );
        return;
      }

      const rawString = data.toString('utf8');
      void handleClientText(ws, rawString, { dialogflowService });
    });

    ws.on('close', (code, reason) => {
      const reasonText = reason && reason.length ? reason.toString() : '';
      console.log(
        `[WebSocket] Client disconnected (code=${code}${reasonText ? `, reason=${reasonText}` : ''})`
      );
    });

    ws.on('error', (err) => {
      console.error('[WebSocket] Socket error:', err.message || err);
    });
  });

  return { wss, wsPath: WS_PATH };
}

module.exports = { setupWebSocket, WS_PATH };
