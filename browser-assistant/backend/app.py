"""
Wit API Server.

FastAPI application exposing the voice browser assistant via REST and WebSocket
endpoints for frontend integration.

Endpoints:
    GET  /health                  Health check
    POST /api/chat                Text-based chat (with automatic tool use)
    POST /api/browser/task        Direct browser task execution
    GET  /api/memory/context      Retrieve user memory context
    POST /api/memory/preferences  Save a user preference
    WS   /ws/realtime             Realtime voice session (WebSocket proxy)
"""

import os
import json
import logging
from contextlib import asynccontextmanager
from typing import Optional

from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from openai import AsyncOpenAI

from models import (
    ChatRequest,
    ChatResponse,
    BrowserTaskRequest,
    BrowserTaskResponse,
    PreferenceRequest,
    MemoryContextResponse,
    HealthResponse,
)
from memory import ZepMemory
from agents.browser import BrowserAgent
from agents.realtime import RealtimeSession

load_dotenv()

logger = logging.getLogger("wit")

# ---------------------------------------------------------------------------
# Chat tools (OpenAI Chat Completions format — different from Realtime format)
# ---------------------------------------------------------------------------

CHAT_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "execute_browser_task",
            "description": (
                "Execute a task in a real web browser. Use this for ANY browser "
                "interaction: searching, navigating, clicking, playing videos, "
                "filling forms, ordering, scrolling, signing in, etc."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "task": {
                        "type": "string",
                        "description": "What to do in the browser",
                    }
                },
                "required": ["task"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "remember_preference",
            "description": "Save a user preference for future reference.",
            "parameters": {
                "type": "object",
                "properties": {
                    "preference": {
                        "type": "string",
                        "description": "The preference to remember",
                    }
                },
                "required": ["preference"],
            },
        },
    },
]


def _build_chat_system_prompt(memory: Optional[ZepMemory]) -> str:
    """Build system prompt for text chat mode."""
    context = memory.get_context() if memory else ""

    base = (
        "You are Wit, a helpful assistant that controls a real web browser on "
        "the user's behalf.\n\n"
        "You have access to the execute_browser_task tool for ANY browser interaction. "
        "Always use it instead of telling the user to do things themselves.\n\n"
        "You also have a remember_preference tool to save user preferences.\n\n"
        "Be concise and helpful."
    )

    if context:
        return f"{base}\n\n--- USER CONTEXT ---\n{context}\n--- END CONTEXT ---"
    return base


# ---------------------------------------------------------------------------
# App lifespan — shared resources
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialise and tear down shared resources."""
    # Browser agent (always available)
    app.state.browser_agent = BrowserAgent()

    # Memory (optional — only if ZEP_API_KEY is configured)
    try:
        if os.environ.get("ZEP_API_KEY"):
            app.state.memory = ZepMemory()
            logger.info("Zep memory enabled")
        else:
            app.state.memory = None
            logger.info("Zep memory disabled (no ZEP_API_KEY)")
    except Exception as e:
        app.state.memory = None
        logger.warning(f"Failed to initialise Zep memory: {e}")

    # OpenAI async client for text chat
    app.state.openai = AsyncOpenAI()

    yield

    # Cleanup
    await app.state.browser_agent.close()


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Wit API",
    description="Voice-controlled browser assistant with persistent memory",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Tighten for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# GET /health
# ---------------------------------------------------------------------------


@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health():
    """Health check."""
    return HealthResponse(
        status="ok",
        memory_enabled=app.state.memory is not None,
        browser_ready=True,
    )


@app.get("/test", include_in_schema=False)
async def test_client():
    """Serve the audio test page (microphone requires http://, not file://)."""
    return FileResponse(
        Path(__file__).parent / "test_client.html",
        media_type="text/html",
    )


# ---------------------------------------------------------------------------
# POST /api/chat
# ---------------------------------------------------------------------------


@app.post("/api/chat", response_model=ChatResponse, tags=["chat"])
async def chat(request: ChatRequest):
    """
    Text-based chat with the assistant.

    Supports tool use — if the model decides a browser task is needed it will be
    executed automatically and the result included in the response.

    **Note:** Browser tasks can take 30–120 s. The frontend should show a loading
    state while awaiting the response.
    """
    memory: Optional[ZepMemory] = app.state.memory
    browser_agent: BrowserAgent = app.state.browser_agent
    openai_client: AsyncOpenAI = app.state.openai

    # Build conversation
    messages: list[dict] = [
        {"role": "system", "content": _build_chat_system_prompt(memory)}
    ]
    for msg in request.history:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": request.message})

    # Store user message in memory
    if memory:
        memory.add_message("user", request.message)

    browser_result: Optional[BrowserTaskResponse] = None

    # Tool-use loop (max 5 rounds to prevent infinite loops)
    for _ in range(5):
        response = await openai_client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=messages,
            tools=CHAT_TOOLS,
            tool_choice="auto",
        )

        choice = response.choices[0]

        # If no tool calls, we have the final answer
        if choice.finish_reason != "tool_calls" or not choice.message.tool_calls:
            reply = choice.message.content or ""
            if memory:
                memory.add_message("assistant", reply)
            return ChatResponse(reply=reply, browser_action=browser_result)

        # Process tool calls
        messages.append(choice.message)

        for tool_call in choice.message.tool_calls:
            fn = tool_call.function
            args = json.loads(fn.arguments) if fn.arguments else {}

            if fn.name == "execute_browser_task":
                task = args.get("task", "")
                context = memory.get_context() if memory else ""
                result = await browser_agent.execute(task, context)

                if memory:
                    memory.store_browser_result(
                        task=result.task,
                        result=result.result,
                        success=result.success,
                    )

                browser_result = BrowserTaskResponse(
                    task=result.task,
                    success=result.success,
                    result=result.result,
                    error=result.error,
                )

                tool_output = (
                    f"Task completed: {result.result}"
                    if result.success
                    else f"Task failed: {result.error}"
                )

            elif fn.name == "remember_preference":
                preference = args.get("preference", "")
                if memory:
                    memory.add_user_preference(preference)
                tool_output = f"Remembered: {preference}"

            else:
                tool_output = "Unknown tool"

            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": tool_output,
            })

    # Fallback if loop exhausted
    return ChatResponse(
        reply="I encountered an issue processing your request. Please try again.",
        browser_action=browser_result,
    )


# ---------------------------------------------------------------------------
# POST /api/browser/task
# ---------------------------------------------------------------------------


@app.post("/api/browser/task", response_model=BrowserTaskResponse, tags=["browser"])
async def execute_browser_task(request: BrowserTaskRequest):
    """
    Execute a browser task directly (bypass the chat model).

    Useful when the frontend already knows the exact task to run.
    """
    browser_agent: BrowserAgent = app.state.browser_agent
    memory: Optional[ZepMemory] = app.state.memory

    context = memory.get_context() if memory else ""
    result = await browser_agent.execute(request.task, context)

    if memory:
        memory.store_browser_result(
            task=result.task, result=result.result, success=result.success
        )

    return BrowserTaskResponse(
        task=result.task,
        success=result.success,
        result=result.result,
        error=result.error,
    )


# ---------------------------------------------------------------------------
# GET /api/memory/context
# ---------------------------------------------------------------------------


@app.get(
    "/api/memory/context",
    response_model=MemoryContextResponse,
    tags=["memory"],
)
async def get_memory_context():
    """Retrieve the current user's memory context from Zep."""
    memory: Optional[ZepMemory] = app.state.memory
    if not memory:
        raise HTTPException(status_code=503, detail="Memory is not enabled")
    return MemoryContextResponse(context=memory.get_context())


# ---------------------------------------------------------------------------
# POST /api/memory/preferences
# ---------------------------------------------------------------------------


@app.post("/api/memory/preferences", status_code=201, tags=["memory"])
async def add_preference(request: PreferenceRequest):
    """Save a user preference to memory."""
    memory: Optional[ZepMemory] = app.state.memory
    if not memory:
        raise HTTPException(status_code=503, detail="Memory is not enabled")
    memory.add_user_preference(request.preference)
    return {"status": "saved", "preference": request.preference}


# ---------------------------------------------------------------------------
# WS /ws/realtime
# ---------------------------------------------------------------------------


@app.websocket("/ws/realtime")
async def realtime_voice(ws: WebSocket):
    """
    WebSocket endpoint for realtime voice sessions.

    Proxies audio between the frontend client and the OpenAI Realtime API,
    handling function calls (browser tasks, memory) entirely server-side.

    See agents/realtime.py for the full client/server protocol documentation.
    """
    await ws.accept()

    session = RealtimeSession(
        client_ws=ws,
        memory=app.state.memory,
        browser_agent=app.state.browser_agent,
    )

    try:
        await session.run()
    except WebSocketDisconnect:
        logger.info("Client disconnected from realtime session")
    except Exception as e:
        logger.error(f"Realtime session error: {e}")


# ---------------------------------------------------------------------------
# Static frontend (production build)
# ---------------------------------------------------------------------------

FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"


@app.get("/", include_in_schema=False)
async def serve_frontend():
    """Serve the frontend SPA index.html (production build)."""
    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return FileResponse(index, media_type="text/html")
    # Fallback: show API docs if no frontend build exists
    from fastapi.responses import RedirectResponse
    return RedirectResponse("/docs")


if FRONTEND_DIST.exists():
    app.mount(
        "/assets",
        StaticFiles(directory=FRONTEND_DIST / "assets"),
        name="frontend-assets",
    )
