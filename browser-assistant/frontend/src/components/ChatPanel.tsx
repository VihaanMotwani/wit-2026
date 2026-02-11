import { useEffect, useRef } from "react";
import type { DisplayMessage } from "../types";
import { ChatMessage } from "./ChatMessage";

interface ChatPanelProps {
  messages: DisplayMessage[];
}

export function ChatPanel({ messages }: ChatPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const el = panelRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  return (
    <div
      ref={panelRef}
      className="chat-panel"
      id="transcript"
      role="log"
      aria-live="polite"
      aria-label="Conversation transcript"
      tabIndex={0}
    >
      {messages.map((msg) => (
        <ChatMessage key={msg.id} message={msg} />
      ))}
    </div>
  );
}
