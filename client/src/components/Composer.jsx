/**
 * @param {{
 *   value: string,
 *   onChange: (v: string) => void,
 *   onSend: () => void,
 *   disabled: boolean,
 *   placeholder: string,
 * }} props
 */
export function Composer({ value, onChange, onSend, disabled, placeholder }) {
  const trimmed = value.trim();
  const canSend = !disabled && trimmed.length > 0;

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <footer className="composer">
      <input
        className="input"
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        autoComplete="off"
        aria-label="Message text"
      />
      <button
        type="button"
        className="send"
        onClick={onSend}
        disabled={!canSend}
      >
        Send
      </button>
    </footer>
  );
}
