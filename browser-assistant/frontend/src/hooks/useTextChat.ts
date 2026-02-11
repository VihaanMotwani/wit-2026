import { useCallback, useRef, useState } from "react";
import type {
  ChatMessageItem,
  ChatResponse,
  BrowserTaskResponse,
  DisplayMessage,
} from "../types";

let msgId = 0;
function nextId(): string {
  return `text-${++msgId}-${Date.now()}`;
}

interface UseTextChatReturn {
  sendMessage: (text: string) => Promise<void>;
  messages: DisplayMessage[];
  isLoading: boolean;
  browserAction: BrowserTaskResponse | null;
}

export function useTextChat(): UseTextChatReturn {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [browserAction, setBrowserAction] = useState<BrowserTaskResponse | null>(null);
  const historyRef = useRef<ChatMessageItem[]>([]);

  const sendMessage = useCallback(async (text: string) => {
    // Add user message immediately
    const userMsg: DisplayMessage = {
      id: nextId(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    historyRef.current.push({ role: "user", content: text });
    setIsLoading(true);
    setBrowserAction(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: historyRef.current.slice(0, -1), // exclude current
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: ChatResponse = await response.json();

      // Add assistant reply
      const assistantMsg: DisplayMessage = {
        id: nextId(),
        role: "assistant",
        content: data.reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      historyRef.current.push({ role: "assistant", content: data.reply });

      if (data.browser_action) {
        setBrowserAction(data.browser_action);
        const taskMsg: DisplayMessage = {
          id: nextId(),
          role: "task",
          content: data.browser_action.success
            ? `Task completed: ${data.browser_action.result}`
            : `Task failed: ${data.browser_action.error}`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, taskMsg]);
      }
    } catch (err) {
      const errMsg: DisplayMessage = {
        id: nextId(),
        role: "error",
        content: `Failed to send message: ${err instanceof Error ? err.message : "Unknown error"}`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { sendMessage, messages, isLoading, browserAction };
}
