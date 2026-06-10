"""agent-playground backend — FastAPI server for Agent visualization and control."""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

app = FastAPI(title="Agent Playground", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Models ─────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    agent_config: dict[str, Any] | None = None


class AgentConfigRequest(BaseModel):
    model: str = "claude-sonnet-4-6"
    strategy: str = "react"
    max_steps: int = 30
    tools: list[str] = []


# ── In-memory state ────────────────────────────────────────────

class AppState:
    def __init__(self):
        self.sessions: dict[str, dict[str, Any]] = {}
        self.active_connections: list[WebSocket] = []
        self.step_history: list[dict[str, Any]] = []


state = AppState()


# ── REST API ───────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.get("/api/agent/status")
async def agent_status():
    return {
        "active_sessions": len(state.sessions),
        "connections": len(state.active_connections),
        "total_steps": len(state.step_history),
    }


@app.post("/api/agent/create")
async def create_agent(config: AgentConfigRequest):
    session_id = f"session_{int(time.time() * 1000)}"
    state.sessions[session_id] = {
        "config": config.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "idle",
        "steps": [],
    }
    return {"session_id": session_id, "status": "created"}


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """Send a message to the agent (placeholder — would use agent-core)."""
    return JSONResponse({
        "response": f"[Agent] Received: {request.message[:100]}",
        "steps": [],
        "tokens_used": 0,
    })


@app.get("/api/memory/stats")
async def memory_stats():
    return {
        "working_memory": {"messages": 12, "tokens_used": 8500, "limit": 100000},
        "episodic_memory": {"episodes": 45, "oldest": "2026-05-01"},
        "semantic_memory": {"entries": 230, "collection": "agent_memory"},
    }


@app.get("/api/tools/list")
async def tools_list():
    return {
        "tools": [
            {"name": "read_file", "calls": 45, "success_rate": 0.96},
            {"name": "write_file", "calls": 12, "success_rate": 1.0},
            {"name": "shell", "calls": 30, "success_rate": 0.87},
            {"name": "web_search", "calls": 8, "success_rate": 1.0},
            {"name": "execute_code", "calls": 15, "success_rate": 0.93},
        ]
    }


# ── WebSocket ──────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    state.active_connections.append(websocket)

    try:
        while True:
            data = await websocket.receive_json()

            msg_type = data.get("type", "ping")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong"})

            elif msg_type == "agent_step":
                # Broadcast agent step to all clients
                step_data = {
                    "type": "agent_step",
                    "data": data.get("data", {}),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
                state.step_history.append(step_data)
                for conn in state.active_connections:
                    try:
                        await conn.send_json(step_data)
                    except Exception:
                        pass

            elif msg_type == "subscribe":
                await websocket.send_json({
                    "type": "subscribed",
                    "sessions": list(state.sessions.keys()),
                })

    except WebSocketDisconnect:
        state.active_connections.remove(websocket)


# ── Run ────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")
