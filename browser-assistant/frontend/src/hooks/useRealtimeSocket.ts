import { useCallback, useRef, useState } from "react";
import type {
  ServerMessage,
  ConnectionStatus,
  DisplayMessage,
  TaskInfo,
} from "../types";

let msgId = 0;
function nextId(): string {
  return `msg-${++msgId}-${Date.now()}`;
}

interface UseRealtimeSocketOptions {
  onAudioDelta?: (base64: string) => void;
  onAudioDone?: () => void;
  onReady?: () => void;
}

interface UseRealtimeSocketReturn {
  status: ConnectionStatus;
  messages: DisplayMessage[];
  currentTask: TaskInfo | null;
  connect: () => void;
  disconnect: () => void;
  sendAudio: (base64: string) => void;
  sendText: (text: string) => void;
  addMessage: (msg: DisplayMessage) => void;
}

export function useRealtimeSocket(
  opts: UseRealtimeSocketOptions = {},
): UseRealtimeSocketReturn {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [currentTask, setCurrentTask] = useState<TaskInfo | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const addMessage = useCallback((msg: DisplayMessage) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const handleMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case "session.created":
          addMessage({
            id: nextId(),
            role: "system",
            content: "Session created",
            timestamp: Date.now(),
          });
          break;

        case "session.ready":
          setStatus("ready");
          addMessage({
            id: nextId(),
            role: "system",
            content: "Ready — start speaking or type a message",
            timestamp: Date.now(),
          });
          optsRef.current.onReady?.();
          break;

        case "audio.delta":
          optsRef.current.onAudioDelta?.(msg.audio);
          break;

        case "audio.done":
          optsRef.current.onAudioDone?.();
          break;

        case "transcript.done":
          addMessage({
            id: nextId(),
            role: msg.role === "user" ? "user" : "assistant",
            content: msg.text,
            timestamp: Date.now(),
          });
          break;

        case "task.started":
          setCurrentTask({ task: msg.task, status: "running" });
          addMessage({
            id: nextId(),
            role: "task",
            content: `Browser task started: ${msg.task}`,
            timestamp: Date.now(),
          });
          break;

        case "task.completed": {
          const taskStatus = msg.success ? "completed" : "failed";
          setCurrentTask((prev) =>
            prev ? { ...prev, status: taskStatus, result: msg.result } : null,
          );
          addMessage({
            id: nextId(),
            role: "task",
            content: `Task ${msg.success ? "completed" : "failed"}: ${msg.result}`,
            timestamp: Date.now(),
          });
          // Clear task after a delay
          setTimeout(() => setCurrentTask(null), 4000);
          break;
        }

        case "error":
          addMessage({
            id: nextId(),
            role: "error",
            content: msg.message,
            timestamp: Date.now(),
          });
          break;

        // transcript.delta — we show only final transcripts
        default:
          break;
      }
    },
    [addMessage],
  );

  const connect = useCallback(() => {
    if (wsRef.current) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws/realtime`;

    setStatus("connecting");
    addMessage({
      id: nextId(),
      role: "system",
      content: "Connecting…",
      timestamp: Date.now(),
    });

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
    };

    ws.onclose = () => {
      wsRef.current = null;
      setStatus("disconnected");
      addMessage({
        id: nextId(),
        role: "system",
        content: "Disconnected",
        timestamp: Date.now(),
      });
    };

    ws.onerror = () => {
      addMessage({
        id: nextId(),
        role: "error",
        content: "WebSocket connection error",
        timestamp: Date.now(),
      });
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        handleMessage(msg);
      } catch {
        // Ignore unparseable messages
      }
    };
  }, [addMessage, handleMessage]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus("disconnected");
  }, []);

  const sendAudio = useCallback((base64: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "audio.append", audio: base64 }));
    }
  }, []);

  const sendText = useCallback(
    (text: string) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input.text", text }));
        addMessage({
          id: nextId(),
          role: "user",
          content: text,
          timestamp: Date.now(),
        });
      }
    },
    [addMessage],
  );

  return {
    status,
    messages,
    currentTask,
    connect,
    disconnect,
    sendAudio,
    sendText,
    addMessage,
  };
}
