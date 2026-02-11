# Wit — Voice-Controlled Browser Assistant

A voice-controlled browser automation assistant with persistent memory. Includes a React frontend with a dynamic audio-reactive voice orb and full WCAG 2.2 AA accessibility compliance.

## Quick Start

### Backend

```bash
cd backend

# 1. Install dependencies
pip install -r requirements.txt

# 2. Copy and fill in environment variables
cp .env.example .env
# Edit .env with your API keys

# 3. Start the server
python main.py
```

The API server starts at `http://localhost:8000`. Interactive API docs are available at `/docs`.

### Frontend

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Start the dev server (proxies API calls to :8000)
npm run dev
```

The frontend dev server starts at `http://localhost:5173`. It automatically proxies `/api/*` and `/ws/*` requests to the backend.

### Production

```bash
# Build the frontend
cd frontend && npm run build

# Start the backend — it serves the built frontend at /
cd ../backend && python main.py
```

Visit `http://localhost:8000` to use the full app.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes | OpenAI API key (used for chat and realtime voice) |
| `BROWSER_USE_API_KEY` | No | browser-use cloud key (leave blank for local browser) |
| `ZEP_API_KEY` | No | Zep API key for persistent memory (leave blank to disable) |
| `ZEP_USER_ID` | No | User ID for Zep (default: `wit_local_user`) |
| `ZEP_USER_NAME` | No | Display name for Zep (default: `User`) |

## Frontend

Built with React 19, TypeScript, and Vite. The UI has two interaction modes:

- **Voice mode** — Connect to the realtime WebSocket, speak via microphone, hear audio responses. A canvas-based voice orb visualizes audio input and output in real time.
- **Text mode** — Send messages via the REST chat endpoint with conversation history.

### Accessibility (WCAG 2.2 AA)

The frontend is designed to meet WCAG 2.2 AA guidelines:

- **Semantic HTML** — Proper landmarks (`<header>`, `<main>`), heading hierarchy, `<label>` elements
- **ARIA** — `role="status"` with `aria-live="polite"` on the status bar, `role="log"` on the transcript panel, dynamic `aria-label` on the voice orb canvas
- **Color** — All text meets 4.5:1 contrast; status and message roles use text labels alongside color (never color alone)
- **Focus** — Visible focus rings on all interactive elements, skip link to transcript, logical tab order
- **Keyboard** — All controls operable via keyboard; voice orb responds to Space/Enter
- **Touch targets** — All interactive elements are at least 44x44px
- **Reduced motion** — All animations and transitions are disabled when `prefers-reduced-motion: reduce` is set; the voice orb draws a single static frame instead of animating

### Voice Orb

The centerpiece of the UI is an audio-reactive canvas visualization with five states:

| State | Visual | Trigger |
|---|---|---|
| Disconnected | Static dim circle | No WebSocket connection |
| Connecting | Slow breathing, yellow tint | WebSocket opening |
| Idle | Gentle breathing, blue tint | Connected and ready |
| Listening | Pulsing rings driven by mic frequency data | Microphone active |
| Speaking | Smooth ripple driven by playback frequency data | Assistant audio playing |

The orb uses `AnalyserNode` from the Web Audio API to read real-time frequency data and map it to ring radii and opacity. Colors lerp smoothly between states.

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

The assistant will automatically use the browser when needed. Browser tasks can take 30-120s.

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

#### Client -> Server Messages

| Type | Fields | Description |
|---|---|---|
| `audio.append` | `audio` (base64) | Stream audio input |
| `audio.commit` | — | Manually signal end of speech (optional with server VAD) |
| `input.text` | `text` | Send a text message instead of audio |

#### Server -> Client Messages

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

## Project Structure

```
browser-assistant/
├── frontend/                  # React + TypeScript + Vite
│   ├── package.json
│   ├── vite.config.ts         # Dev proxy to backend :8000
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── main.tsx           # Entry point
│       ├── App.tsx            # Root component (mode toggle, state wiring)
│       ├── App.css            # Global styles + WCAG design tokens
│       ├── types.ts           # WebSocket + REST API TypeScript types
│       ├── hooks/
│       │   ├── useRealtimeSocket.ts   # WebSocket lifecycle + message dispatch
│       │   ├── useAudioCapture.ts     # Mic + PCM16 encoding + AnalyserNode
│       │   ├── useAudioPlayback.ts    # Audio scheduling + AnalyserNode
│       │   ├── useReducedMotion.ts    # prefers-reduced-motion hook
│       │   └── useTextChat.ts         # REST /api/chat with history
│       ├── components/
│       │   ├── Layout.tsx             # Skip link, header, main landmarks
│       │   ├── StatusBar.tsx          # Connection status (aria-live)
│       │   ├── VoiceOrb.tsx           # Canvas audio-reactive visualizer
│       │   ├── ChatPanel.tsx          # Transcript log (role="log")
│       │   ├── ChatMessage.tsx        # Message bubble with role label
│       │   ├── TextInput.tsx          # Accessible text input bar
│       │   └── TaskIndicator.tsx      # Browser task progress banner
│       └── lib/
│           └── audio.ts               # PCM16 / base64 conversion helpers
├── backend/                   # FastAPI + Python
│   ├── app.py                 # FastAPI application + all endpoints
│   ├── main.py                # Entry point (starts uvicorn)
│   ├── models.py              # Pydantic request/response schemas
│   ├── memory.py              # Zep memory integration
│   ├── agents/
│   │   ├── browser.py         # Browser automation (browser-use wrapper)
│   │   └── realtime.py        # Realtime voice session (WebSocket proxy)
│   ├── requirements.txt
│   ├── .env.example
│   └── test_client.html       # Minimal WebSocket debug client (served at /test)
└── README.md
```
