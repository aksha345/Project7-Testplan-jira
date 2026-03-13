# 📜 Project Constitution — Project 7: Intelligent Test Plan Generator

> **Status:** 🟢 ACTIVE — Discovery Complete
> **Last Updated:** 2026-03-13

---

## Data Schemas

### 1. JIRA Ticket (Input)
```typescript
interface JiraTicket {
  key: string;              // e.g., "VWO-123"
  summary: string;          // Ticket title
  description: string;      // Full description (may contain markdown/ADF)
  priority: string;         // "High", "Medium", "Low", "Critical"
  status: string;           // "To Do", "In Progress", "Done"
  assignee: string | null;  // Email or display name
  labels: string[];         // e.g., ["regression", "smoke"]
  acceptanceCriteria: string | null; // Parsed from description or custom field
  attachments: Attachment[];
}

interface Attachment {
  filename: string;
  url: string;
  mimeType: string;
  size: number;             // bytes
}
```

### 2. Template (Uploaded PDF → Parsed)
```typescript
interface TestPlanTemplate {
  id: string;               // UUID
  name: string;             // Original filename
  uploadedAt: string;       // ISO 8601
  sections: TemplateSection[];
  rawText: string;          // Full extracted text
}

interface TemplateSection {
  title: string;            // e.g., "1. Test Objectives"
  content: string;          // Placeholder/guide text from template
  order: number;
}
```

### 3. LLM Provider Config
```typescript
interface LLMConfig {
  provider: 'groq' | 'ollama';
  groq?: {
    apiKey: string;         // Encrypted, never exposed to frontend
    model: string;          // e.g., "llama3-70b", "mixtral-8x7b"
    temperature: number;    // 0.0 - 1.0
  };
  ollama?: {
    baseUrl: string;        // default: "http://localhost:11434"
    model: string;          // e.g., "llama3.2"
  };
}
```

### 4. JIRA Config
```typescript
interface JiraConfig {
  baseUrl: string;          // e.g., "https://company.atlassian.net"
  username: string;         // Email
  apiToken: string;         // Encrypted, never exposed to frontend
}
```

### 5. Generated Test Plan (Output)
```typescript
interface GeneratedTestPlan {
  id: string;               // UUID
  ticketKey: string;        // JIRA ticket key
  templateId: string;       // Template used
  provider: 'groq' | 'ollama';
  model: string;            // Model used
  content: string;          // Markdown content
  generatedAt: string;      // ISO 8601
}
```

### 6. Settings Storage (SQLite)
```sql
-- Settings table (key-value for configs)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,       -- JSON-encoded, encrypted for secrets
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Templates table
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  raw_text TEXT NOT NULL,
  sections TEXT NOT NULL,    -- JSON array of TemplateSection
  uploaded_at TEXT DEFAULT (datetime('now'))
);

-- History table
CREATE TABLE IF NOT EXISTS history (
  id TEXT PRIMARY KEY,
  ticket_key TEXT NOT NULL,
  template_id TEXT,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  content TEXT NOT NULL,     -- Generated markdown
  generated_at TEXT DEFAULT (datetime('now'))
);

-- Recent tickets cache
CREATE TABLE IF NOT EXISTS recent_tickets (
  ticket_key TEXT PRIMARY KEY,
  data TEXT NOT NULL,        -- JSON-encoded JiraTicket
  fetched_at TEXT DEFAULT (datetime('now'))
);
```

---

## Behavioral Rules

These are the deterministic rules that govern how the system behaves. **LLMs are probabilistic; business logic must be deterministic.**

1. **Template-First Generation:** If a template is uploaded, its structure MUST be used as the skeleton for generation. The LLM fills in content, it does NOT invent structure.
2. **Fallback Template:** If no template is uploaded, use a built-in default test plan structure.
3. **Provider Toggle:** User selects Groq OR Ollama. Never call both simultaneously.
4. **Timeout Rules:** Groq = 30s, Ollama = 120s. On timeout, return a structured error.
5. **Retry Logic:** 3 attempts with exponential backoff (1s, 2s, 4s).
6. **Input Validation:** JIRA IDs MUST match regex `^[A-Z]+-\d+$`. Reject all others.
7. **Security:** API keys are stored server-side only. Never sent to frontend. Never in localStorage.
8. **PDF Size Limit:** Max 5MB per uploaded template.
9. **History Limit:** Store last 5 recently fetched tickets for quick re-selection.
10. **Export Formats:** Markdown (native), PDF (rendered), Clipboard (raw markdown).

---

## Architectural Invariants

These are the non-negotiable constraints of the system.

1. **Frontend and Backend are separate processes** — React (Vite) frontend, Node/Python backend.
2. **All LLM calls go through the backend** — Frontend never talks directly to Groq/Ollama.
3. **All JIRA calls go through the backend** — Credentials never leave the server.
4. **SQLite is the only persistence layer** — No external database dependencies.
5. **The system runs 100% locally** — No cloud hosting required (Groq is optional cloud LLM).
6. **PDF parsing is server-side only** — Never parse PDFs in the browser.

---

## System Prompt Template

```
SYSTEM:
You are an expert QA Engineer and Test Architect. Your task is to generate a comprehensive, 
structured test plan based on the provided JIRA ticket details and following the exact structure 
of the template provided.

RULES:
1. Follow the template structure EXACTLY. Do not add or remove sections.
2. Map the JIRA ticket's acceptance criteria to specific test scenarios.
3. Include both positive and negative test cases for each scenario.
4. Prioritize test cases based on the ticket's priority level.
5. Include edge cases and boundary conditions where applicable.
6. Use clear, actionable language for test steps (Given/When/Then format preferred).
7. Mark high-risk areas based on the complexity described in the ticket.

TEMPLATE STRUCTURE:
{template_sections}

JIRA TICKET DATA:
- Key: {ticket_key}
- Summary: {ticket_summary}
- Description: {ticket_description}
- Priority: {ticket_priority}
- Acceptance Criteria: {acceptance_criteria}
- Labels: {ticket_labels}

Generate the test plan now. Follow the template structure precisely.
```

---
