# 🚀 Intelligent Test Plan Generator

A full-stack Next.js application that automates the creation of comprehensive software test plans by deeply integrating **JIRA ticket data** with **LLM-powered reasoning** across customizable **PDF templates**.

Built using the **B.L.A.S.T.** Architecture Protocol.

## 🌟 Key Features

*   **JIRA Seamless Integration**: Automagically fetches the summary, description, and acceptance criteria direct from your Atlassian ecosystem.
*   **Dual-Brain AI Options**: 
    *   **Local LLM (Ollama)**: Unparalleled security — ticket text never leaves your local network. 
    *   **Cloud LLM (Groq)**: Breathtakingly fast LLaMA-based generation.
*   **PDF Template Parsing**: Upload your own corporate PDF templates. The AI binds strictly to your structure instead of hallucinating its own.
*   **Local Data Store**: Persists settings and history cleanly inside `sql.js` (SQLite wrapper that natively skips `node-gyp` headaches on Windows).
*   **Stunning UI**: Handcrafted with TailwindCSS, Lucide Icons, and Framer Motion for a dark-mode, glassmorphic premium feel.

## 🛠️ Architecture

*   **Frontend**: React + Vite + TailwindCSS + shadcn/ui.
*   **Backend**: Node.js + Express.
*   **Database**: SQLite (`sql.js`).
*   **AI Integrations**: Ollama (native fetch) and Groq.
*   **PDF Extraction**: `pdf-parse`.

## 💻 Running Locally

### 1. Requirements
*   Node.js (v18+)
*   Ollama (optional, for local LLM generation — [Download Here](https://ollama.com))

### 2. Setup

First, install dependencies for both the frontend and backend:

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

*(Note: SQLite is preconfigured to use a WASM-based build via `sql.js` specifically to eliminate all C++ compiler setup headaches on Windows).*

### 3. Run Development Servers

Open two terminal tabs:

**Tab 1 (Backend API + Database Route):**
```bash
cd backend
npm run dev
```
*(The backend runs on `http://localhost:3001`)*

**Tab 2 (React Frontend CLI):**
```bash
cd frontend
npm run dev
```
*(The frontend runs on `http://localhost:5173`)*

Navigate to `http://localhost:5173` to use the UI!

## ⚙️ Workflow & Usage

1. **JIRA**: Go to the Settings page and add your JIRA URL (e.g., `https://my-company.atlassian.net`), Email, and an [API Token](https://id.atlassian.com/manage-profile/security/api-tokens).
2. **LLM**: Switch to the LLM settings tab. Either run an Ollama server locally (default url is `http://localhost:11434`), or provide a Groq API key.
3. **Template (Optional)**: Upload a company-approved PDF test-plan outline to strictly frame the AI's response.
4. **Generate**: Click over to **Generate**, type in your JIRA Ticket ID (e.g. `PROJ-102`), and hit Enter!
