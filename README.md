# 🤖 AgentForge

Multi-agent web research assistant. Type or speak a goal and three agents research it in parallel, each with a different strategy. Their findings are merged into one report with a TL;DR, a confidence score and sources.

Built for the **Anakin Forge Hackathon**.

## ✨ Features
- **3 parallel agents.** Agent A: India focus · Agent B: global focus · Agent C: nearest deadlines
- **Live web research** through the Anakin agentic-search API
- **Async job polling.** Every 5 s, up to 2 min
- **Structured output.** Summary plus sources (title, description, URL)
- **⚡ TL;DR** of the merged report
- **Confidence meter.** Heuristic score (40–95%), color-coded
- **🎙️ Voice input** through the Web Speech API (Chrome/Edge)
- **Live activity log** with per-agent status. If one agent fails, the others still return results
- **One command to run.** Express serves both the API and the UI

## 🏗️ Architecture
```mermaid
flowchart LR
  UI[Browser UI] -->|POST /api/agent x3, parallel| API[Express backend]
  API -->|submit job| AN[Anakin API]
  API -->|poll status| AN
  API -->|summary + sources| UI
  UI --> M[Merge → TL;DR → Confidence]
```
The API key stays on the server; the browser never sees it.

## 🛠️ Tech Stack
- **Frontend:** HTML, CSS, vanilla JavaScript, Web Speech API
- **Backend:** Node.js 18+, Express 5, CORS, dotenv, native `fetch`
- **Data:** Anakin Agentic Search API

## 🚀 Setup
1. Clone and install:
   ```bash
   git clone https://github.com/JitenLalchandani/AgentForge.git
   cd AgentForge
   npm install            # also installs backend/ deps
   ```
2. Create `backend/.env`:
   ```env
   ANAKIN_API_KEY=your_anakin_api_key
   PORT=3000
   ```
3. Run:
   ```bash
   npm start
   ```
   Open http://localhost:3000. To check the setup, `GET /api/health` returns `{"status":"online","anakinKeyConfigured":true}`.

## 📡 API
`POST /api/agent`
```json
{ "task": "Find AI hackathons open to Indian students in 2027" }
```
Returns:
```json
{ "success": true, "status": "completed", "jobId": "…", "agentSteps": ["…"], "summary": "…", "opportunities": [{ "title": "…", "description": "…", "url": "…" }] }
```
**Errors:** `400` missing task · `500` missing key, failed job or timeout. Error body: `{ "error": "…" }`.

| Env var | Required | Default | Purpose |
|---|---|---|---|
| `ANAKIN_API_KEY` | ✅ | — | Anakin API key |
| `PORT` | | `3000` | HTTP port |
| `ANAKIN_BASE_URL` | | `https://api.anakin.io` | Override for testing with a mock |

## 📁 Structure
```
package.json          root scripts (install / start)
backend/server.js     Express: static UI + /api/agent + /api/health
frontend/index.html   UI + multi-agent orchestration
frontend/style.css
```

## 🗺️ Roadmap
- Stream agent progress with Server-Sent Events
- Merge the three agents' results with an LLM
- Make the confidence score source-aware
- Deploy on Render

## 👤 Author
**Jiten Lalchandani** · B.E. IT, SVIT Vasad · [GitHub](https://github.com/JitenLalchandani)
