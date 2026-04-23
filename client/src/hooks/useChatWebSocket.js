import { useCallback, useEffect, useRef, useState } from 'react';
import { getWebSocketUrl } from '../config/wsUrl';
import { INBOUND_TYPE } from '../constants/wsProtocol';

const RECONNECT_MS = 2500;

/**
 * @typedef {'connecting' | 'connected' | 'reconnecting'} ConnectionPhase
 */

/**
 * @param {{ sessionId: string }} options
 */
export function useChatWebSocket({ sessionId }) {
  const [messages, setMessages] = useState([]);
  const [waitingForBot, setWaitingForBot] = useState(false);
  const [connectionPhase, setConnectionPhase] =
    useState(/** @type {ConnectionPhase} */ ('connecting'));

  const wsRef = useRef(null);
  const wsLiveRef = useRef(null);
  const hadConnectedRef = useRef(false);

  useEffect(() => {
    const wsUrl = getWebSocketUrl();
    let stopped = false;
    let reconnectTimer;

    function scheduleReconnect() {
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, RECONNECT_MS);
    }

    function connect() {
      if (stopped) return;

      setConnectionPhase(
        hadConnectedRef.current ? 'reconnecting' : 'connecting'
      );

      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;
      wsLiveRef.current = socket;

      socket.onopen = () => {
        if (stopped) return;
        hadConnectedRef.current = true;
        setConnectionPhase('connected');
      };

      socket.onclose = () => {
        wsRef.current = null;
        setWaitingForBot(false);
        if (stopped) {
          setConnectionPhase('connecting');
          return;
        }
        setConnectionPhase('reconnecting');
        scheduleReconnect();
      };

      socket.onerror = () => {
        setWaitingForBot(false);
      };

      socket.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: 'error',
              text: 'Received invalid JSON from the server.',
            },
          ]);
          setWaitingForBot(false);
          return;
        }

        const text =
          data.payload && typeof data.payload.text === 'string'
            ? data.payload.text
            : '';

        if (data.type === INBOUND_TYPE.BOT) {
          setMessages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), role: 'bot', text },
          ]);
          setWaitingForBot(false);
          return;
        }

        if (data.type === INBOUND_TYPE.ERROR) {
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: 'error',
              text: text || 'Something went wrong.',
            },
          ]);
          setWaitingForBot(false);
          return;
        }

        setWaitingForBot(false);
      };
    }

    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);
      const live = wsLiveRef.current;
      if (live && live.readyState === WebSocket.OPEN) {
        live.close();
      }
      wsLiveRef.current = null;
      wsRef.current = null;
    };
  }, []);

  const sendMessage = useCallback(
    (rawText) => {
      const text = rawText.trim();
      if (!text) return { ok: false, reason: 'empty' };

      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'error',
            text: 'Not connected. Wait until the status shows Connected, then try again.',
          },
        ]);
        return { ok: false, reason: 'offline' };
      }

      const outgoing = {
        type: 'user_message',
        payload: { text },
        sessionId,
      };

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', text },
      ]);
      setWaitingForBot(true);

      try {
        ws.send(JSON.stringify(outgoing));
        return { ok: true };
      } catch {
        setWaitingForBot(false);
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'error',
            text: 'Failed to send the message.',
          },
        ]);
        return { ok: false, reason: 'send_failed' };
      }
    },
    [sessionId]
  );

  return {
    messages,
    waitingForBot,
    connectionPhase,
    sendMessage,
  };
}
