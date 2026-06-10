# agent-playground

<div align="center">

**Interactive visualization and debugging platform for AI Agent behavior.**

[![React](https://img.shields.io/badge/react-18.x-61dafb.svg)](https://reactjs.org/)
[![FastAPI](https://img.shields.io/badge/fastapi-0.x-009688.svg)](https://fastapi.tiangolo.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

</div>

## 📖 Overview

`agent-playground` provides a web-based interface for visualizing, debugging, and analyzing AI Agent behavior. It makes the agent's "thought process" transparent and observable.

### Features

- 💬 **Chat Panel** — Real-time conversation with step-by-step thought visualization
- 🧠 **Memory Viewer** — Visualize working/episodic/semantic memory, forgetting curves
- 🔧 **Tool Monitor** — Track tool calls, success rates, and latency
- 🔗 **Multi-Agent View** — Observe agent team coordination in real-time
- 📊 **Performance Dashboard** — Token usage, step counts, and efficiency metrics
- 🔌 **WebSocket** — Real-time streaming of agent steps

## 🚀 Quick Start

```bash
# Backend
cd backend
pip install fastapi uvicorn
python main.py

# Frontend
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Frontend (React 18)                    │
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐ │
│  │ChatPanel │ │MemoryView│ │ToolMonitor│ │MultiAgent │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬─────┘ │
│       └─────────────┴────────────┴─────────────┘       │
│                         │ WebSocket                     │
└─────────────────────────┼──────────────────────────────┘
                          │
┌─────────────────────────┼──────────────────────────────┐
│                   Backend (FastAPI)                     │
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐ │
│  │REST API  │ │WebSocket │ │Agent Svc │ │Trace Svc  │ │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘ │
└─────────────────────────────────────────────────────────┘
```

## 📄 License

MIT © chengfudiao
