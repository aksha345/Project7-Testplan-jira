import { Router } from 'express';
import { getSetting, setSetting } from '../db/database.js';
import { testJiraConnection } from '../services/jira-client.js';
import { testOllamaConnection } from '../services/ollama-provider.js';
import { testGroqConnection } from '../services/groq-provider.js';
import { isValidUrl } from '../utils/validators.js';

const router = Router();

// ── JIRA Settings ──────────────────────────────────────

router.get('/jira', (_req, res) => {
  const config = getSetting('jira_config');
  if (!config) {
    return res.json({ configured: false });
  }
  const parsed = JSON.parse(config);
  // Never return the API token to the frontend
  res.json({
    configured: true,
    baseUrl: parsed.baseUrl,
    username: parsed.username,
    hasToken: !!parsed.apiToken,
  });
});

router.post('/jira', async (req, res) => {
  const { baseUrl, username, apiToken } = req.body;
  if (!baseUrl || !username || !apiToken) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (!isValidUrl(baseUrl)) {
    return res.status(400).json({ error: 'Invalid JIRA URL.' });
  }

  setSetting('jira_config', JSON.stringify({ baseUrl, username, apiToken }));
  res.json({ success: true, message: 'JIRA configuration saved.' });
});

router.post('/jira/test', async (req, res) => {
  const { baseUrl, username, apiToken } = req.body;
  if (!baseUrl || !username || !apiToken) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  const result = await testJiraConnection(baseUrl, username, apiToken);
  res.json(result);
});

// ── LLM Settings ──────────────────────────────────────

router.get('/llm', (_req, res) => {
  const config = getSetting('llm_config');
  if (!config) {
    return res.json({
      configured: false,
      provider: 'ollama',
      ollama: { baseUrl: 'http://localhost:11434', model: '' },
      groq: { model: 'llama-3.3-70b-versatile', temperature: 0.3 },
    });
  }
  const parsed = JSON.parse(config);
  // Never return the Groq API key to frontend
  res.json({
    configured: true,
    provider: parsed.provider,
    ollama: parsed.ollama,
    groq: {
      model: parsed.groq?.model || 'llama-3.3-70b-versatile',
      temperature: parsed.groq?.temperature ?? 0.3,
      hasKey: !!parsed.groq?.apiKey,
    },
  });
});

router.post('/llm', (req, res) => {
  const { provider, ollama, groq } = req.body;
  if (!provider || !['groq', 'ollama'].includes(provider)) {
    return res.status(400).json({ error: 'Provider must be "groq" or "ollama".' });
  }

  // Merge with existing config to preserve API key if not re-sent
  const existing = getSetting('llm_config');
  let merged = { provider, ollama, groq };
  if (existing) {
    const prev = JSON.parse(existing);
    if (groq && !groq.apiKey && prev.groq?.apiKey) {
      groq.apiKey = prev.groq.apiKey;
    }
    merged = { provider, ollama: ollama || prev.ollama, groq: groq || prev.groq };
  }

  setSetting('llm_config', JSON.stringify(merged));
  res.json({ success: true, message: 'LLM configuration saved.' });
});

router.get('/llm/models', async (_req, res) => {
  const config = getSetting('llm_config');
  const ollamaUrl = config
    ? JSON.parse(config).ollama?.baseUrl || 'http://localhost:11434'
    : 'http://localhost:11434';

  const result = await testOllamaConnection(ollamaUrl);
  res.json(result);
});

router.post('/llm/test-groq', async (req, res) => {
  const { apiKey } = req.body;
  if (!apiKey) return res.status(400).json({ error: 'API key is required.' });
  const result = await testGroqConnection(apiKey);
  res.json(result);
});

router.post('/llm/test-ollama', async (req, res) => {
  const { baseUrl } = req.body;
  const result = await testOllamaConnection(baseUrl || 'http://localhost:11434');
  res.json(result);
});

export default router;
