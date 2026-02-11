# Wit — Voice-Controlled Browser Assistant API

Backend API server for Wit, a voice-controlled browser automation assistant with persistent memory.

## Quick Start

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Copy and fill in environment variables
cp .env.example .env
# Edit .env with your API keys

# 3. Start the server
python main.py
```

The server starts at `http://localhost:8000`. Interactive API docs are available at `http://localhost:8000/docs`.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes | OpenAI API key (used for chat and realtime voice) |
| `BROWSER_USE_API_KEY` | No | browser-use cloud key (leave blank for local browser) |
| `ZEP_API_KEY` | No | Zep API key for persistent memory (leave blank to disable) |
| `ZEP_USER_ID` | No | User ID for Zep (default: `wit_local_user`) |
| `ZEP_USER_NAME` | No | Display name for Zep (default: `User`) |

## API Reference

### Health Check

```
GET /health
```

Returns server status and feature availability.

```json
{"status": "ok", "memory_enabled": true, "browser_ready": true}
```

---

### Text Chat

```
POST /api/chat
Content-Type: application/json

{
  "message": "Search for the best pizza places near me",
  "history": [
    {"role": "user", "content": "Hi"},
    {"role": "assistant", "content": "Hello! How can I help?"}
  ]
}
```

The assistant will automatically use the browser when needed. Browser tasks can take 30–120s — show a loading state on the frontend.

**Response:**

```json
{
  "reply": "I found several great pizza places...",
  "browser_action": {
    "task": "Search Google for best pizza places near me",
    "success": true,
    "result": "Found 5 results...",
    "error": null
  }
}
```

`browser_action` is `null` when no browser task was needed.

---

### Direct Browser Task

```
POST /api/browser/task
Content-Type: application/json

{"task": "Go to youtube.com and play lofi hip hop radio"}
```

Executes a browser task directly (bypasses the chat model). Useful when the frontend already knows the exact action.

**Response:**

```json
{
  "task": "Go to youtube.com and play lofi hip hop radio",
  "success": true,
  "result": "Navigated to YouTube and started playing lofi hip hop radio",
  "error": null
}
```

---

### Memory Context

```
GET /api/memory/context
```

Returns the user's accumulated memory context from Zep. Returns `503` if memory is not enabled.

```json
{"context": "User prefers dark mode. Previously ordered from Pizza Hut..."}
```

---

### Save Preference

```
POST /api/memory/preferences
Content-Type: application/json

{"preference": "I prefer dark mode on all websites"}
```

Returns `503` if memory is not enabled.

---

### Realtime Voice (WebSocket)

```
WS /ws/realtime
```

Bidirectional WebSocket for realtime voice sessions. Audio is proxied between the client and the OpenAI Realtime API, with function calls (browser tasks, memory) handled server-side.

**Audio format:** PCM16, 24kHz, mono, base64-encoded.

#### Client → Server Messages

| Type | Fields | Description |
|---|---|---|
| `audio.append` | `audio` (base64) | Stream audio input |
| `audio.commit` | — | Manually signal end of speech (optional with server VAD) |
| `input.text` | `text` | Send a text message instead of audio |

#### Server → Client Messages

| Type | Fields | Description |
|---|---|---|
| `session.created` | — | OpenAI session established |
| `session.ready` | — | Session configured, ready for input |
| `audio.delta` | `audio` (base64) | Streamed audio response chunk |
| `audio.done` | — | Audio response complete |
| `transcript.delta` | `role`, `delta` | Incremental transcript text |
| `transcript.done` | `role`, `text` | Final transcript for a turn |
| `task.started` | `name`, `task` | Browser task execution started |
| `task.completed` | `name`, `success`, `result` | Browser task finished |
| `error` | `message` | Error occurred |

#### Example (JavaScript)

```javascript
const ws = new WebSocket("ws://localhost:8000/ws/realtime");

ws.onopen = () => {
  console.log("Connected to Wit");
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);

  switch (msg.type) {
    case "session.ready":
      // Start sending audio
      break;
    case "audio.delta":
      // Queue audio for playback: msg.audio (base64 pcm16 24kHz)
      break;
    case "transcript.delta":
      // Update live transcript: msg.delta
      break;
    case "transcript.done":
      // Final transcript: msg.role, msg.text
      break;
    case "task.started":
      // Show loading indicator: msg.task
      break;
    case "task.completed":
      // Show result: msg.success, msg.result
      break;
    case "error":
      console.error(msg.message);
      break;
  }
};

// Send audio (from MediaRecorder or AudioWorklet, resampled to 24kHz PCM16)
function sendAudio(base64Pcm16) {
  ws.send(JSON.stringify({ type: "audio.append", audio: base64Pcm16 }));
}

// Or send text instead of audio
function sendText(text) {
  ws.send(JSON.stringify({ type: "input.text", text }));
}
```

## Project Structure

```
├── app.py                 # FastAPI application + all endpoints
├── main.py                # Entry point (starts uvicorn)
├── models.py              # Pydantic request/response schemas
├── memory.py              # Zep memory integration
├── agents/
│   ├── browser.py         # Browser automation (browser-use wrapper)
│   └── realtime.py        # Realtime voice session (WebSocket proxy)
├── requirements.txt
├── .env.example
└── README.md
```
