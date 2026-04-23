/**
 * @param {{ phase: 'connecting' | 'connected' | 'reconnecting' }} props
 */
export function ConnectionBadge({ phase }) {
  const label =
    phase === 'connected'
      ? 'Connected'
      : phase === 'reconnecting'
        ? 'Reconnecting…'
        : 'Connecting…';

  const className =
    phase === 'connected'
      ? 'status connected'
      : phase === 'reconnecting'
        ? 'status reconnecting'
        : 'status connecting';

  return (
    <div className={className} title={label}>
      <span className="status-dot" aria-hidden />
      {label}
    </div>
  );
}
