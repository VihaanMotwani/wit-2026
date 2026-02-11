import type { ConnectionStatus } from "../types";

interface StatusBarProps {
  status: ConnectionStatus;
}

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting\u2026",
  connected: "Connected",
  ready: "Ready",
};

export function StatusBar({ status }: StatusBarProps) {
  return (
    <div
      className="status-bar"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className="status-dot"
        data-state={status}
        aria-hidden="true"
      />
      <span>{STATUS_LABELS[status]}</span>
    </div>
  );
}
