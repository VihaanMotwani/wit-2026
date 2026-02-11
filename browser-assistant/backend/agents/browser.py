"""
Browser Agent wrapper.

Wraps browser-use Agent to accept enriched task context from memory.
Tasks are serialized via an asyncio lock so concurrent voice requests
don't clobber each other on the shared browser instance.
"""

import asyncio
from dataclasses import dataclass
from typing import Optional
from browser_use import Agent, Browser, ChatOpenAI


@dataclass
class BrowserTaskResult:
    """Result from a browser task execution."""
    task: str
    success: bool
    result: str
    error: Optional[str] = None


class BrowserAgent:
    """
    Browser automation agent that wraps browser-use.
    
    Accepts tasks enriched with memory context and returns structured results.
    Uses keep_alive so the browser persists between tasks, and an asyncio lock
    to ensure only one task runs at a time.
    """
    
    def __init__(self):
        self.browser = Browser(keep_alive=True)
        self.llm = ChatOpenAI(model="gpt-4.1-mini")
        self.fallback_llm = ChatOpenAI(model="gpt-4.1-nano")
        self._lock = asyncio.Lock()
    
    async def execute(self, task: str, context: str = "") -> BrowserTaskResult:
        """
        Execute a browser task with optional memory context.
        
        Tasks are serialized — if a task is already running, the new one
        waits for it to finish before starting.
        
        Args:
            task: The task description to execute
            context: Memory context from Zep (user preferences, history, etc.)
        
        Returns:
            BrowserTaskResult with success status and outcome
        """
        async with self._lock:
            return await self._execute_locked(task, context)
    
    async def _execute_locked(self, task: str, context: str) -> BrowserTaskResult:
        """Run a browser task (caller must hold self._lock)."""
        # Build system message extension with user context
        system_context = ""
        if context:
            system_context = f"User context and preferences:\n{context}"
        
        try:
            agent = Agent(
                task=task,
                llm=self.llm,
                fallback_llm=self.fallback_llm,
                browser=self.browser,
                extend_system_message=system_context or None,
                max_failures=3,
                validate_output=False,  # Skip judge — shaves 2+ LLM calls off latency
            )
            
            history = await agent.run(max_steps=25)
            
            # Extract final result from history
            result_text = self._extract_result(history)
            
            return BrowserTaskResult(
                task=task,
                success=history.is_done(),
                result=result_text,
            )
            
        except Exception as e:
            return BrowserTaskResult(
                task=task,
                success=False,
                result="",
                error=str(e),
            )
    
    def _extract_result(self, history) -> str:
        """Extract a summary result from the agent history."""
        if not history:
            return "Task completed"
        
        # final_result() is a method on AgentHistoryList
        final = history.final_result()
        if final:
            return str(final)
        
        return "Task completed successfully"
    
    async def close(self):
        """Cleanup browser resources."""
        await self.browser.stop()