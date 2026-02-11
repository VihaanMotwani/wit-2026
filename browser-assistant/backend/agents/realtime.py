"""
Realtime Voice Session — WebSocket proxy for OpenAI Realtime API.

Manages the bidirectional WebSocket connection between a frontend client
and the OpenAI Realtime API, handling:
  - Audio streaming (client <-> OpenAI)
  - Function call interception (browser tasks, memory)
  - Memory context injection into system prompts
  - Transcript forwarding to the client

Client -> Server protocol:
    {"type": "audio.append", "audio": "<base64 pcm16 24kHz mono>"}
    {"type": "audio.commit"}                   # Manual end-of-turn (optional with server VAD)
    {"type": "input.text", "text": "hello"}    # Text input (triggers a model response)

Server -> Client protocol:
    {"type": "session.created"}
    {"type": "session.ready"}
    {"type": "audio.delta", "audio": "<base64 pcm16 24kHz mono>"}
    {"type": "audio.done"}
    {"type": "transcript.delta", "role": "assistant", "delta": "..."}
    {"type": "transcript.done", "role": "user"|"assistant", "text": "..."}
    {"type": "task.started", "name": "execute_browser_task", "task": "..."}
    {"type": "task.completed", "name": "execute_browser_task", "success": bool, "result": "..."}
    {"type": "error", "message": "..."}
"""

import os
import json
import asyncio
import logging
from typing import Optional

import websockets
from starlette.websockets import WebSocket, WebSocketState

from memory import ZepMemory
from agents.browser import BrowserAgent

logger = logging.getLogger("wit.realtime")


class RealtimeSession:
    """
    Voice session proxy between a frontend WebSocket client and OpenAI Realtime API.

    All sensitive logic (function calls, memory, browser automation) stays server-side.
    The client only needs to send/receive audio and display transcripts.
    """

    REALTIME_API_URL = (
        "wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17"
    )

    def __init__(
        self,
        client_ws: WebSocket,
        memory: Optional[ZepMemory],
        browser_agent: BrowserAgent,
    ):
        self.client_ws = client_ws
        self.memory = memory
        self.browser_agent = browser_agent
        self.openai_ws: Optional[websockets.WebSocketClientProtocol] = None
        self.is_running = False

        # Task guard: prevent duplicate browser tasks
        self._browser_task_running = False

        # Audio muting: suppress mic input while assistant is speaking
        self._assistant_speaking = False

        self.api_key = os.environ.get("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable is required")

    # ------------------------------------------------------------------
    # System prompt & tools
    # ------------------------------------------------------------------

    def _build_system_prompt(self) -> str:
        """Build system prompt with Zep memory context."""
        context = self.memory.get_context() if self.memory else ""

        base_prompt = (
            "You are Wit, a voice assistant that controls a real web browser on "
            "the user's behalf.\n\n"
            "IMPORTANT — UNDERSTAND YOUR CAPABILITIES:\n"
            "- You have FULL control of a real browser via the execute_browser_task function.\n"
            "- You CAN open websites, click buttons, play videos, fill forms, scroll pages, "
            "skip ads, and interact with any web page — just like a human would.\n"
            "- When the user asks you to play a video, open a link, click something, or do "
            "anything in a browser — DO IT by calling execute_browser_task. Never say "
            '"I can\'t click" or "I can\'t play videos" — you absolutely can.\n'
            "- If a task involves any browser interaction (playing media, navigating, ordering, "
            "signing in, etc.), always use execute_browser_task. Do not just provide a link "
            "and tell the user to click it themselves.\n\n"
            "ACCESSIBILITY AWARENESS:\n"
            "- The user is interacting entirely by voice. Assume they may have a physical "
            "disability, limited mobility, or difficulty using a keyboard/mouse.\n"
            '- Never suggest the user "click a link", "type something", or "do it themselves".\n'
            "- If the user's speech is unclear, be patient and confirm what they mean without "
            "commenting on their speech.\n"
            "- Be warm, respectful, and matter-of-fact. Focus on getting things done.\n\n"
            "You have access to the user's memory and preferences. Use this context to "
            "personalize your responses and tasks.\n\n"
            "When the user tells you a preference or something to remember, acknowledge it "
            "naturally — it will be automatically saved.\n\n"
            "Keep responses concise since this is a voice interface.\n\n"
            "IMPORTANT: If a browser task is already running, do NOT call "
            "execute_browser_task again. Wait for the current task to finish and "
            "then report its result."
        )

        if context:
            return f"{base_prompt}\n\n--- USER CONTEXT ---\n{context}\n--- END CONTEXT ---"
        return base_prompt

    def _get_tools(self) -> list:
        """Define function tools for the Realtime API."""
        return [
            {
                "type": "function",
                "name": "execute_browser_task",
                "description": (
                    "Execute a task in a real web browser. Use this for ANY browser "
                    "interaction: searching, navigating, clicking links, playing videos, "
                    "filling forms, ordering food, skipping ads, scrolling, signing in, "
                    "and any other web automation. "
                    "IMPORTANT: Only call this once per task. If a browser task is "
                    "already in progress, do NOT call this again."
                ),
                "parameters": {
                    "type": "object",
                    "properties": {
                        "task": {
                            "type": "string",
                            "description": "Detailed description of what to do in the browser",
                        }
                    },
                    "required": ["task"],
                },
            },
            {
                "type": "function",
                "name": "remember_preference",
                "description": "Explicitly save a user preference or important information for future reference.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "preference": {
                            "type": "string",
                            "description": "The preference or information to remember",
                        }
                    },
                    "required": ["preference"],
                },
            },
        ]

    # ------------------------------------------------------------------
    # Session lifecycle
    # ------------------------------------------------------------------

    async def run(self):
        """Start the realtime session proxy."""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "OpenAI-Beta": "realtime=v1",
        }

        try:
            async with websockets.connect(
                self.REALTIME_API_URL,
                additional_headers=headers,
                ping_interval=20,
                ping_timeout=30,
                close_timeout=5,
            ) as openai_ws:
                self.openai_ws = openai_ws
                self.is_running = True

                await asyncio.gather(
                    self._client_to_openai(),
                    self._openai_to_client(),
                )

        except websockets.ConnectionClosed:
            logger.info("OpenAI WebSocket closed")
        except Exception as e:
            logger.error(f"Realtime session error: {e}")
            await self._send_client({"type": "error", "message": str(e)})
        finally:
            self.is_running = False

    # ------------------------------------------------------------------
    # Message forwarding
    # ------------------------------------------------------------------

    async def _client_to_openai(self):
        """Forward client messages to OpenAI Realtime API."""
        try:
            while self.is_running:
                raw = await self.client_ws.receive_text()
                msg = json.loads(raw)
                msg_type = msg.get("type", "")

                if msg_type == "audio.append":
                    # Suppress mic audio while assistant is speaking to
                    # prevent echo feedback triggering false turns.
                    if self._assistant_speaking:
                        continue
                    await self._send_openai({
                        "type": "input_audio_buffer.append",
                        "audio": msg["audio"],
                    })

                elif msg_type == "audio.commit":
                    await self._send_openai({
                        "type": "input_audio_buffer.commit",
                    })

                elif msg_type == "input.text":
                    # Inject a text message and request a response
                    await self._send_openai({
                        "type": "conversation.item.create",
                        "item": {
                            "type": "message",
                            "role": "user",
                            "content": [{"type": "input_text", "text": msg["text"]}],
                        },
                    })
                    await self._send_openai({"type": "response.create"})

        except Exception:
            self.is_running = False

    async def _openai_to_client(self):
        """Forward OpenAI messages to the client, intercepting function calls."""
        try:
            async for raw in self.openai_ws:
                if not self.is_running:
                    break

                data = json.loads(raw)
                msg_type = data.get("type", "")

                if msg_type == "session.created":
                    await self._send_session_update()
                    await self._send_client({"type": "session.created"})

                elif msg_type == "session.updated":
                    await self._send_client({"type": "session.ready"})

                elif msg_type == "response.audio.delta":
                    # Mark that assistant is speaking — suppress mic input
                    self._assistant_speaking = True
                    delta = data.get("delta", "")
                    if delta:
                        await self._send_client({"type": "audio.delta", "audio": delta})

                elif msg_type == "response.audio.done":
                    # Assistant finished speaking — flush any echo that
                    # accumulated in the input buffer, then re-enable mic
                    self._assistant_speaking = False
                    await self._flush_input_buffer()
                    await self._send_client({"type": "audio.done"})

                elif msg_type == "response.audio_transcript.delta":
                    delta = data.get("delta", "")
                    if delta:
                        await self._send_client({
                            "type": "transcript.delta",
                            "role": "assistant",
                            "delta": delta,
                        })

                elif msg_type == "response.audio_transcript.done":
                    transcript = data.get("transcript", "")
                    if transcript:
                        if self.memory:
                            self.memory.add_message("assistant", transcript)
                        await self._send_client({
                            "type": "transcript.done",
                            "role": "assistant",
                            "text": transcript,
                        })

                elif msg_type == "conversation.item.input_audio_transcription.completed":
                    transcript = data.get("transcript", "")
                    if transcript:
                        if self.memory:
                            self.memory.add_message("user", transcript)
                        await self._send_client({
                            "type": "transcript.done",
                            "role": "user",
                            "text": transcript,
                        })

                elif msg_type == "response.function_call_arguments.done":
                    name = data.get("name", "")
                    call_id = data.get("call_id", "")
                    try:
                        args = json.loads(data.get("arguments", "{}"))
                        await self._handle_function_call(name, call_id, args)
                    except json.JSONDecodeError:
                        logger.warning("Failed to parse function call arguments")

                elif msg_type == "error":
                    error = data.get("error", {})
                    await self._send_client({
                        "type": "error",
                        "message": error.get("message", "Unknown error"),
                    })

        except websockets.ConnectionClosed:
            logger.info("OpenAI WebSocket closed during receive")
        except Exception:
            self.is_running = False

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    async def _send_client(self, payload: dict):
        """Send a JSON message to the frontend client."""
        try:
            if self.client_ws.client_state == WebSocketState.CONNECTED:
                await self.client_ws.send_json(payload)
        except Exception:
            self.is_running = False

    async def _send_openai(self, payload: dict):
        """Send a JSON message to OpenAI, safely handling closed connections."""
        if not self.is_running or not self.openai_ws:
            return
        try:
            await self.openai_ws.send(json.dumps(payload))
        except websockets.ConnectionClosed:
            logger.info("OpenAI WebSocket closed during send")
            self.is_running = False

    async def _flush_input_buffer(self):
        """
        Clear the OpenAI input audio buffer.

        Called after assistant finishes speaking to discard any echo
        or ambient noise that was captured during playback.
        """
        await self._send_openai({"type": "input_audio_buffer.clear"})

    async def _send_session_update(self):
        """Configure the OpenAI Realtime session with system prompt, tools, and VAD."""
        await self._send_openai({
            "type": "session.update",
            "session": {
                "modalities": ["text", "audio"],
                "instructions": self._build_system_prompt(),
                "voice": "alloy",
                "input_audio_format": "pcm16",
                "output_audio_format": "pcm16",
                "input_audio_transcription": {"model": "whisper-1"},
                "turn_detection": {
                    "type": "server_vad",
                    "threshold": 0.65,
                    "prefix_padding_ms": 300,
                    "silence_duration_ms": 1000,
                },
                "tools": self._get_tools(),
                "tool_choice": "auto",
            },
        })

    async def _handle_function_call(self, name: str, call_id: str, arguments: dict):
        """Handle function calls from the model."""
        if name == "execute_browser_task":
            task = arguments.get("task", "")

            # ── Task guard: reject if a browser task is already running ──
            if self._browser_task_running:
                logger.warning(
                    f"Duplicate browser task rejected (already running): {task}"
                )
                await self._send_function_result(
                    call_id,
                    "A browser task is already in progress. Please wait for it to finish.",
                )
                return

            logger.info(f"Browser task requested: {task}")
            self._browser_task_running = True
            await self._send_client({
                "type": "task.started",
                "name": "execute_browser_task",
                "task": task,
            })
            # Run in background so the WebSocket receive loop stays responsive
            asyncio.create_task(self._run_browser_task(task, call_id))

        elif name == "remember_preference":
            preference = arguments.get("preference", "")
            if self.memory:
                self.memory.add_user_preference(preference)
            await self._send_function_result(call_id, f"Remembered: {preference}")

        else:
            await self._send_function_result(call_id, "Unknown function")

    async def _run_browser_task(self, task: str, call_id: str):
        """Execute a browser task in the background and send the result back."""
        try:
            context = self.memory.get_context() if self.memory else ""
            result = await self.browser_agent.execute(task, context)

            if self.memory:
                self.memory.store_browser_result(
                    task=result.task,
                    result=result.result,
                    success=result.success,
                )

            output = (
                f"Task completed successfully. {result.result}"
                if result.success
                else f"Task failed: {result.error}"
            )
            await self._send_function_result(call_id, output)

            await self._send_client({
                "type": "task.completed",
                "name": "execute_browser_task",
                "task": task,
                "success": result.success,
                "result": result.result if result.success else (result.error or ""),
            })

        except Exception as e:
            logger.error(f"Browser task error: {e}")
            # Safely attempt to report the failure — connection may be closed
            try:
                await self._send_function_result(call_id, f"Task failed: {e}")
                await self._send_client({
                    "type": "task.completed",
                    "name": "execute_browser_task",
                    "task": task,
                    "success": False,
                    "result": str(e),
                })
            except Exception:
                logger.warning("Could not report browser task failure to client")

        finally:
            # Always clear the task guard so new tasks can run
            self._browser_task_running = False

    async def _send_function_result(self, call_id: str, output: str):
        """Send a function call result back to OpenAI and trigger a new response."""
        await self._send_openai({
            "type": "conversation.item.create",
            "item": {
                "type": "function_call_output",
                "call_id": call_id,
                "output": output,
            },
        })
        await self._send_openai({"type": "response.create"})
