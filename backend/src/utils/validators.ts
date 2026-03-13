/**
 * Input validators — Deterministic business logic (never LLM-dependent)
 */

const JIRA_ID_REGEX = /^[A-Z]+-\d+$/;

export function isValidJiraId(id: string): boolean {
  return JIRA_ID_REGEX.test(id.trim());
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

export const MAX_PDF_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_RECENT_TICKETS = 5;
export const GROQ_TIMEOUT_MS = 30_000;
export const OLLAMA_TIMEOUT_MS = 120_000;
export const RETRY_ATTEMPTS = 3;
export const RETRY_DELAYS = [1000, 2000, 4000]; // exponential backoff
