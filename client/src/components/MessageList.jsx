import { useEffect, useRef } from 'react';

/**
 * @param {{ messages: Array<{ id: string, role: string, text: string }>, waitingForBot: boolean }} props
 */
export function MessageList({ messages, waitingForBot }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, waitingForBot]);

  return (
    <div className="messages" role="log" aria-live="polite">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`bubble ${m.role}`}
          role={m.role === 'user' ? undefined : 'article'}
        >
          {m.text}
        </div>
      ))}
      {waitingForBot && (
        <div className="typing" aria-busy="true">
          <span className="typing-dots">Assistant is typing</span>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
