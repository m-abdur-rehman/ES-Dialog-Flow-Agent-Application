import { useCallback, useMemo, useRef, useState } from 'react';
import './App.css';
import { ConnectionBadge } from './components/ConnectionBadge.jsx';
import { Composer } from './components/Composer.jsx';
import { MessageList } from './components/MessageList.jsx';
import { useChatWebSocket } from './hooks/useChatWebSocket.js';

const SESSION_KEY = 'df_chat_session_id';

function getOrCreateSessionId() {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export default function App() {
  const sessionIdRef = useRef(getOrCreateSessionId());
  const sessionId = useMemo(() => sessionIdRef.current, []);

  const { messages, waitingForBot, connectionPhase, sendMessage } =
    useChatWebSocket({ sessionId });

  const [draft, setDraft] = useState('');

  const online = connectionPhase === 'connected';
  const composerDisabled = !online || waitingForBot;

  const placeholder = !online
    ? connectionPhase === 'reconnecting'
      ? 'Reconnecting to server…'
      : 'Connecting to server…'
    : 'Type a message…';

  const handleSend = useCallback(() => {
    const result = sendMessage(draft);
    if (result && result.ok) {
      setDraft('');
    }
  }, [draft, sendMessage]);

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">Chat</h1>
        <ConnectionBadge phase={connectionPhase} />
      </header>

      <MessageList messages={messages} waitingForBot={waitingForBot} />

      <Composer
        value={draft}
        onChange={setDraft}
        onSend={handleSend}
        disabled={composerDisabled}
        placeholder={placeholder}
      />
    </div>
  );
}
