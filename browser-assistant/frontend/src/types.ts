/* ------------------------------------------------------------------ */
/*  WebSocket protocol types (matching backend agents/realtime.py)    */
/* ------------------------------------------------------------------ */

// --- Server -> Client ---

export interface SessionCreated {
  type: "session.created";
}

export interface SessionReady {
  type: "session.ready";
}

export interface AudioDelta {
  type: "audio.delta";
  audio: string; // base64 PCM16 24kHz mono
}

export interface AudioDone {
  type: "audio.done";
}

export interface TranscriptDelta {
  type: "transcript.delta";
  role: "user" | "assistant";
  delta: string;
}

export interface TranscriptDone {
  type: "transcript.done";
  role: "user" | "assistant";
  text: string;
}

export interface TaskStarted {
  type: "task.started";
  name: string;
  task: string;
}

export interface TaskCompleted {
  type: "task.completed";
  name: string;
  task: string;
  success: boolean;
  result: string;
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export type ServerMessage =
  | SessionCreated
  | SessionReady
  | AudioDelta
  | AudioDone
  | TranscriptDelta
  | TranscriptDone
  | TaskStarted
  | TaskCompleted
  | ErrorMessage;

// --- Client -> Server ---

export interface AudioAppend {
  type: "audio.append";
  audio: string; // base64 PCM16 24kHz mono
}

export interface AudioCommit {
  type: "audio.commit";
}

export interface InputText {
  type: "input.text";
  text: string;
}

export type ClientMessage = AudioAppend | AudioCommit | InputText;

/* ------------------------------------------------------------------ */
/*  REST API types (matching backend models.py)                       */
/* ------------------------------------------------------------------ */

export interface ChatMessageItem {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatRequest {
  message: string;
  history: ChatMessageItem[];
}

export interface BrowserTaskResponse {
  task: string;
  success: boolean;
  result: string;
  error: string | null;
}

export interface ChatResponse {
  reply: string;
  browser_action: BrowserTaskResponse | null;
}

export interface HealthResponse {
  status: string;
  memory_enabled: boolean;
  browser_ready: boolean;
}

/* ------------------------------------------------------------------ */
/*  App-level UI types                                                */
/* ------------------------------------------------------------------ */

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "ready";

export type OrbState =
  | "disconnected"
  | "connecting"
  | "idle"
  | "listening"
  | "speaking";

export type MessageRole = "user" | "assistant" | "system" | "task" | "error";

export interface DisplayMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
}

export interface TaskInfo {
  task: string;
  status: "running" | "completed" | "failed";
  result?: string;
}

/* ------------------------------------------------------------------ */
/*  Hub navigation                                                     */
/* ------------------------------------------------------------------ */

export type PageId = "assistant" | "games" | "community";
