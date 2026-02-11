import { useCallback, useMemo, useState } from "react";
import type { OrbState, DisplayMessage } from "./types";
import { useRealtimeSocket } from "./hooks/useRealtimeSocket";
import { useAudioCapture } from "./hooks/useAudioCapture";
import { useAudioPlayback } from "./hooks/useAudioPlayback";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { useTextChat } from "./hooks/useTextChat";
import { Layout } from "./components/Layout";
import { VoiceOrb } from "./components/VoiceOrb";
import { ChatPanel } from "./components/ChatPanel";
import { TextInput } from "./components/TextInput";
import { TaskIndicator } from "./components/TaskIndicator";

type Mode = "voice" | "text";

export default function App() {
  const [mode, setMode] = useState<Mode>("voice");
  const reducedMotion = useReducedMotion();

  // --- Audio playback (receives assistant audio) ---
  const { playChunk, analyserRef: playbackAnalyserRef, isSpeaking } =
    useAudioPlayback();

  // --- Realtime WebSocket (voice mode) ---
  const {
    status,
    messages: voiceMessages,
    currentTask,
    connect,
    disconnect,
    sendAudio,
    sendText: sendVoiceText,
  } = useRealtimeSocket({
    onAudioDelta: playChunk,
  });

  // --- Audio capture (microphone) ---
  const {
    startMic,
    stopMic,
    isMicActive,
    analyserRef: micAnalyserRef,
  } = useAudioCapture({ onChunk: sendAudio });

  // --- Text chat (REST mode) ---
  const {
    sendMessage: sendChatMessage,
    messages: textMessages,
    isLoading,
  } = useTextChat();

  // --- Derived orb state ---
  const orbState: OrbState = useMemo(() => {
    if (status === "disconnected") return "disconnected";
    if (status === "connecting" || status === "connected") return "connecting";
    if (isMicActive) return "listening";
    if (isSpeaking()) return "speaking";
    return "idle";
  }, [status, isMicActive, isSpeaking]);

  // --- Orb toggle handler ---
  const handleToggleMic = useCallback(async () => {
    if (status === "disconnected") {
      connect();
      return;
    }
    if (isMicActive) {
      stopMic();
    } else if (status === "ready") {
      try {
        await startMic();
      } catch {
        // Permission denied or error — handled by hook
      }
    }
  }, [status, isMicActive, connect, startMic, stopMic]);

  // --- Merge messages for display ---
  const displayMessages: DisplayMessage[] =
    mode === "voice" ? voiceMessages : textMessages;

  // --- Text input handler ---
  const handleSendText = useCallback(
    (text: string) => {
      if (mode === "voice") {
        sendVoiceText(text);
      } else {
        sendChatMessage(text);
      }
    },
    [mode, sendVoiceText, sendChatMessage],
  );

  // --- Determine if text input is disabled ---
  const textDisabled =
    mode === "voice"
      ? status !== "ready"
      : isLoading;

  return (
    <Layout status={status}>
      {/* Mode toggle */}
      <nav aria-label="Interaction mode" className="mode-toggle">
        <button
          className={`btn ${mode === "voice" ? "btn-active" : ""}`}
          onClick={() => setMode("voice")}
          aria-pressed={mode === "voice"}
          type="button"
        >
          Voice
        </button>
        <button
          className={`btn ${mode === "text" ? "btn-active" : ""}`}
          onClick={() => setMode("text")}
          aria-pressed={mode === "text"}
          type="button"
        >
          Text
        </button>
      </nav>

      {/* Voice orb (voice mode) */}
      {mode === "voice" && (
        <>
          <VoiceOrb
            state={orbState}
            micAnalyser={micAnalyserRef.current}
            playbackAnalyser={playbackAnalyserRef.current}
            reducedMotion={reducedMotion}
            onToggleMic={handleToggleMic}
          />

          {/* Explicit mic and connection controls */}
          <div className="orb-controls" role="group" aria-label="Voice controls">
            {status === "disconnected" ? (
              <button
                className="btn btn-primary"
                onClick={connect}
                type="button"
              >
                Connect
              </button>
            ) : (
              <>
                <button
                  className="btn btn-mic"
                  data-active={isMicActive}
                  onClick={handleToggleMic}
                  disabled={status !== "ready"}
                  aria-label={isMicActive ? "Stop microphone" : "Start microphone"}
                  type="button"
                >
                  {isMicActive ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" x2="12" y1="19" y2="22" />
                    </svg>
                  )}
                </button>
                <button
                  className="btn btn-danger"
                  onClick={disconnect}
                  type="button"
                >
                  Disconnect
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* Task indicator */}
      {currentTask && <TaskIndicator task={currentTask} />}

      {/* Transcript / chat panel */}
      <ChatPanel messages={displayMessages} />

      {/* Text input */}
      <TextInput
        onSend={handleSendText}
        disabled={textDisabled}
        placeholder={
          mode === "voice"
            ? "Or type a message\u2026"
            : "Type a message\u2026"
        }
      />
    </Layout>
  );
}
