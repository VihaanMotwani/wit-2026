import type { DisplayMessage } from "../types";

interface ChatMessageProps {
  message: DisplayMessage;
}

const ROLE_LABELS: Record<string, string> = {
  user: "You",
  assistant: "Wit",
  system: "System",
  task: "Task",
  error: "Error",
};

export function ChatMessage({ message }: ChatMessageProps) {
  const roleLabel = ROLE_LABELS[message.role] ?? message.role;

  return (
    <div className="chat-message" data-role={message.role}>
      {/* Always show a text role label — never rely on color alone (WCAG 1.4.1) */}
      {message.role !== "system" && (
        <span className="chat-message-role" aria-hidden="true">
          {roleLabel}
        </span>
      )}
      <span className="chat-message-content">
        {/* Screen reader gets role + content together */}
        <span className="sr-only">{roleLabel}: </span>
        {message.content}
      </span>
    </div>
  );
}
