"""
Pydantic models for the Wit API.

Shared request/response schemas used by the FastAPI endpoints.
"""

from pydantic import BaseModel, Field
from typing import Optional


# --- Browser ---

class BrowserTaskRequest(BaseModel):
    """Request body for direct browser task execution."""
    task: str = Field(..., description="Description of the browser task to execute")


class BrowserTaskResponse(BaseModel):
    """Response from a browser task execution."""
    task: str
    success: bool
    result: str
    error: Optional[str] = None


# --- Chat ---

class ChatMessage(BaseModel):
    """A single message in a conversation."""
    role: str = Field(..., description="Message role: user, assistant, or system")
    content: str = Field(..., description="Message content")


class ChatRequest(BaseModel):
    """Request body for the text chat endpoint."""
    message: str = Field(..., description="The user's message")
    history: list[ChatMessage] = Field(
        default_factory=list,
        description="Previous conversation messages for context",
    )


class ChatResponse(BaseModel):
    """Response body for the text chat endpoint."""
    reply: str = Field(..., description="The assistant's reply")
    browser_action: Optional[BrowserTaskResponse] = Field(
        None, description="Browser task result, if one was triggered"
    )


# --- Memory ---

class PreferenceRequest(BaseModel):
    """Request body for saving a user preference."""
    preference: str = Field(..., description="The preference to remember")


class MemoryContextResponse(BaseModel):
    """Response containing the user's memory context."""
    context: str


# --- Health ---

class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "ok"
    memory_enabled: bool
    browser_ready: bool
