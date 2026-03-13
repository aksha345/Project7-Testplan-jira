# 📋 Task Plan — Project 7: Intelligent Test Plan Generator

> **Status:** 🟢 BLUEPRINT COMPLETE — Ready for Phase 2
> **Created:** 2026-03-13
> **Last Updated:** 2026-03-13

---

## 🎯 North Star

> Build a full-stack web app that automates test plan creation by integrating **JIRA ticket data** with **LLM-powered analysis** (Groq Cloud + Ollama Local) using customizable **PDF templates**.

---

## 🏗️ Architecture Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React (Vite) + TypeScript + TailwindCSS + shadcn/ui |
| Backend | Node.js (Express) + TypeScript |
| Storage | SQLite (`better-sqlite3`) |
| LLM Cloud | Groq API SDK |
| LLM Local | Ollama REST API |
| JIRA | REST API v3 (Cloud) |
| PDF Parser | `pdf-parse` |

---

## 📌 Phases & Checklist

### Phase 0: Initialization ✅
- [x] Create `task_plan.md`
- [x] Create `findings.md`
- [x] Create `progress.md`
- [x] Create `gemini.md` (Project Constitution)
- [x] Answer Discovery Questions
- [x] Define Data Schema in `gemini.md`
- [x] Define Behavioral Rules (10 rules)
- [x] Define Architectural Invariants (6 invariants)
- [x] Define System Prompt Template

### Phase 1: B — Blueprint (Vision & Logic) ✅
- [x] Discovery: North Star, Integrations, Source of Truth, Delivery Payload, Behavioral Rules
- [x] Data-First Rule: All schemas defined in `gemini.md`
- [x] Research: Stack decision, API catalog, security model, key libraries
- [x] Blueprint approved

### Phase 2: L — Link (Connectivity) ✅
- [x] Verify Ollama connectivity (local LLM)
- [x] Verify Groq API connectivity (cloud LLM)
- [x] Verify JIRA API connectivity (ticket fetch)
- [x] Create verification scripts in `tools/`

### Phase 3: A — Architect (3-Layer Build) ✅
- [x] **Layer 1: Architecture SOPs**
  - [x] SOP: JIRA Ticket Fetch
  - [x] SOP: Template Upload & Parse
  - [x] SOP: Test Plan Generation
  - [x] SOP: Settings Management
- [x] **Layer 2: Navigation (Backend API)**
  - [x] Setup Express server with TypeScript
  - [x] Implement API routes (JIRA, LLM, Templates, Settings)
  - [x] Implement SQLite database initialization (using `sql.js` for Windows support)
  - [x] Implement error handling middleware
- [x] **Layer 3: Tools (Frontend)**
  - [x] Setup Vite + React + TypeScript project
  - [x] Build Settings page (JIRA + LLM + Templates)
  - [x] Build Main Workflow page (Ticket Input → Data Display → Generate → Export)
  - [x] Build History page

### Phase 4: S — Stylize (Refinement & UI) ✅
- [x] Premium UI polish (glassmorphism, animations, dark mode)
- [x] Responsive layout optimization (1024px+)
- [x] Toast notifications & loading skeletons
- [x] Keyboard shortcuts (Ctrl+Enter, Ctrl+Shift+S)
- [x] Markdown preview with syntax highlighting

### Phase 5: T — Trigger (Launch & Deploy) ✅
- [x] End-to-end testing (browser subagent)
- [x] Setup environment file template `.env.example`
- [x] Final cleanup & validation

---

## 📁 Target File Structure

```
/Project7-Testplan-jira
├── /frontend
│   ├── src/
│   │   ├── components/ (ui/, forms/, jira-display/)
│   │   ├── pages/ (Dashboard, Settings, History)
│   │   ├── hooks/ (useJira, useLLM, useTemplates)
│   │   └── services/ (api.ts, storage.ts)
│   ├── package.json
│   └── vite.config.ts
├── /backend
│   ├── src/
│   │   ├── routes/ (jira.ts, llm.ts, templates.ts, settings.ts)
│   │   ├── services/ (jira-client.ts, llm-providers/, pdf-parser.ts)
│   │   ├── db/ (database.ts, schema.ts)
│   │   └── utils/ (encryption.ts, validators.ts)
│   ├── package.json
│   └── tsconfig.json
├── /templates (default testplan.pdf storage)
├── /tools (verification scripts)
├── /architecture (SOPs)
├── /Prompt (original spec)
│   └── prompt.md
├── BLAST.md
├── gemini.md
├── task_plan.md
├── findings.md
├── progress.md
└── README.md
```

---

## 🚧 Current Status
> **Project 7 is COMPLETE.** The system is live at `http://localhost:5173`. All backend and frontend tests passed successfully during launch.
