import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 150_000, // 150s to account for Ollama's 120s timeout + overhead
});

// ── Settings ──────────────────────────────────────
export const settingsApi = {
  getJira: () => api.get('/settings/jira').then((r) => r.data),
  saveJira: (data: { baseUrl: string; username: string; apiToken: string }) =>
    api.post('/settings/jira', data).then((r) => r.data),
  testJira: (data: { baseUrl: string; username: string; apiToken: string }) =>
    api.post('/settings/jira/test', data).then((r) => r.data),

  getLlm: () => api.get('/settings/llm').then((r) => r.data),
  saveLlm: (data: any) => api.post('/settings/llm', data).then((r) => r.data),
  testOllama: (baseUrl?: string) =>
    api.post('/settings/llm/test-ollama', { baseUrl }).then((r) => r.data),
  testGroq: (apiKey: string) =>
    api.post('/settings/llm/test-groq', { apiKey }).then((r) => r.data),
  getOllamaModels: () => api.get('/settings/llm/models').then((r) => r.data),
};

// ── JIRA ──────────────────────────────────────
export const jiraApi = {
  fetchTicket: (ticketId: string) =>
    api.post('/jira/fetch', { ticketId }).then((r) => r.data),
  getRecent: () => api.get('/jira/recent').then((r) => r.data),
};

// ── Test Plans ──────────────────────────────────────
export const testplanApi = {
  generate: (data: { ticketData: any; templateId?: string; provider?: string }) =>
    api.post('/testplan/generate', data).then((r) => r.data),
  getHistory: () => api.get('/testplan/history').then((r) => r.data),
  getById: (id: string) => api.get(`/testplan/history/${id}`).then((r) => r.data),
  deleteById: (id: string) => api.delete(`/testplan/history/${id}`).then((r) => r.data),
  getModels: () => api.get('/testplan/models').then((r) => r.data),
};

// ── Templates ──────────────────────────────────────
export const templatesApi = {
  list: () => api.get('/templates').then((r) => r.data),
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('template', file);
    return api.post('/templates/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  delete: (id: string) => api.delete(`/templates/${id}`).then((r) => r.data),
};

// ── Health ──────────────────────────────────────
export const healthApi = {
  check: () => api.get('/health').then((r) => r.data),
};
