# 🔍 Findings — Project 7: Intelligent Test Plan Generator

> **Last Updated:** 2026-03-13

---

## Research & Discoveries

### 1. Stack Decision (from prompt.md)

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | React (Vite) + TypeScript + TailwindCSS + shadcn/ui | Modern, fast bundler (Vite), type-safe, rich component library |
| **Backend** | Node.js (Express) — **chosen** | Already familiar from Project 5/6, same language as frontend (TypeScript everywhere), simpler deployment |
| **Storage** | SQLite (via `better-sqlite3`) | Zero-config, file-based, perfect for local-first tool |
| **LLM (Cloud)** | Groq API SDK | Fast inference, free tier available, supports Llama 3 models |
| **LLM (Local)** | Ollama REST API (`/api/generate`) | Offline/private mode, local LLM inference |
| **JIRA** | JIRA REST API v3 | Standard integration, Basic Auth with API token |
| **PDF Parsing** | `pdf-parse` (Node.js library) | Server-side PDF text extraction |

### 2. Architecture: Split Frontend + Backend

The project uses a **split architecture** (Architectural Invariant #1):
- **Frontend** (`/frontend`): React + Vite app on `http://localhost:5173`
- **Backend** (`/backend`): Express API server on `http://localhost:3001`

This differs from the previous project (Project 5) which used Next.js with built-in API routes. The split gives us:
- Clear separation of concerns
- Backend credentials never bundled with frontend
- Easier to scale/deploy independently

### 3. API Endpoints Catalog

```
POST /api/settings/jira        → Save JIRA credentials (encrypted)
GET  /api/settings/jira        → Get JIRA connection status
POST /api/settings/llm         → Save LLM config
GET  /api/settings/llm/models  → List Ollama models

POST /api/jira/fetch           → Fetch ticket by ID { ticketId: "VWO-123" }
GET  /api/jira/recent          → Get last 5 fetched tickets

POST /api/testplan/generate    → Generate test plan { ticketId, templateId, provider }
GET  /api/testplan/stream      → SSE endpoint for streaming (optional)

POST /api/templates/upload     → Upload PDF template (multipart)
GET  /api/templates            → List uploaded templates
```

### 4. Security Model
- API keys stored in backend environment variables + encrypted SQLite
- CORS restricted to `localhost` only
- JIRA credentials use Basic Auth (email:apiToken → base64)
- Frontend never sees raw API keys (backend proxies all external calls)
- PDF uploads scanned for size (<5MB limit)

### 5. Key Libraries (Planned)

**Frontend:**
- `react`, `react-dom`, `react-router-dom`
- `@radix-ui/react-*` (via shadcn/ui)
- `tailwindcss`, `class-variance-authority`, `clsx`
- `lucide-react` (icons)
- `react-markdown`, `react-syntax-highlighter`
- `axios` or `ky` (HTTP client)

**Backend:**
- `express`, `cors`, `helmet`
- `better-sqlite3` (SQLite)
- `multer` (file uploads)
- `pdf-parse` (PDF text extraction)
- `groq-sdk` (Groq API)
- `uuid` (ID generation)
- `dotenv` (env vars)

---

## Constraints

1. **Ollama must be running locally** for local LLM mode to work
2. **Groq API key required** for cloud LLM mode
3. **JIRA Cloud only** — API v3 is for Atlassian Cloud, not Server/Data Center
4. **Desktop-first** — Optimized for 1024px+ screens (not mobile)
5. **Local deployment only** — No cloud hosting required

---

## Key Decisions

| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| 1 | Node.js Express over Python FastAPI for backend | TypeScript across full stack, simpler setup, same ecosystem | 2026-03-13 |
| 2 | Vite over Next.js for frontend | Lighter, faster, no SSR needed for a local tool | 2026-03-13 |
| 3 | SQLite over PostgreSQL/MongoDB | Zero-config, single-file database, perfect for local-first | 2026-03-13 |
| 4 | shadcn/ui over custom components | Production-ready, accessible components, saves time | 2026-03-13 |
| 5 | Split frontend/backend over monolith | Security (credentials isolation), clean separation | 2026-03-13 |
