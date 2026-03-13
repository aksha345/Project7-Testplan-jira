import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getSetting, queryAll, runSql } from '../db/database.js';
import { ollamaGenerate } from '../services/ollama-provider.js';
import { groqGenerate, GROQ_MODELS } from '../services/groq-provider.js';
import { DEFAULT_TEMPLATE_SECTIONS, type TemplateSection } from '../services/pdf-parser.js';

const router = Router();

const SYSTEM_PROMPT = `You are an expert QA Engineer and Test Architect. Your task is to generate a comprehensive, structured test plan based on the provided JIRA ticket details and following the exact structure of the template provided.

RULES:
1. Follow the template structure EXACTLY. Do not add or remove sections.
2. Map the JIRA ticket's acceptance criteria to specific test scenarios.
3. Include both positive and negative test cases for each scenario.
4. Prioritize test cases based on the ticket's priority level.
5. Include edge cases and boundary conditions where applicable.
6. Use clear, actionable language for test steps (Given/When/Then format preferred).
7. Mark high-risk areas based on the complexity described in the ticket.
8. Output in well-formatted Markdown.`;

router.post('/generate', async (req, res) => {
  try {
    const { ticketData, templateId, provider: reqProvider } = req.body;

    if (!ticketData) {
      return res.status(400).json({ error: 'Ticket data is required.' });
    }

    // Get LLM config
    const llmConfigStr = getSetting('llm_config');
    const llmConfig = llmConfigStr ? JSON.parse(llmConfigStr) : null;
    const provider = reqProvider || llmConfig?.provider || 'ollama';

    // Get template sections
    let sections: TemplateSection[] = DEFAULT_TEMPLATE_SECTIONS;
    if (templateId) {
      const rows = queryAll('SELECT sections FROM templates WHERE id = ?', [templateId]);
      if (rows.length > 0) {
        sections = JSON.parse(rows[0].sections as string);
      }
    }

    // Build the template structure string
    const templateStr = sections
      .map((s) => `### ${s.title}\n${s.content}`)
      .join('\n\n');

    // Build the user prompt
    const userPrompt = `TEMPLATE STRUCTURE:
${templateStr}

JIRA TICKET DATA:
- Key: ${ticketData.key}
- Summary: ${ticketData.summary}
- Description: ${ticketData.description || 'N/A'}
- Priority: ${ticketData.priority}
- Status: ${ticketData.status}
- Assignee: ${ticketData.assignee || 'Unassigned'}
- Labels: ${ticketData.labels?.join(', ') || 'None'}
- Acceptance Criteria: ${ticketData.acceptanceCriteria || 'Not specified'}

Generate the test plan now. Follow the template structure precisely. Output in Markdown format.`;

    let content: string;

    if (provider === 'groq') {
      const groqConfig = llmConfig?.groq;
      if (!groqConfig?.apiKey) {
        return res.status(400).json({ error: 'Groq API key is not configured.' });
      }
      content = await groqGenerate({
        apiKey: groqConfig.apiKey,
        model: groqConfig.model || 'llama-3.3-70b-versatile',
        prompt: userPrompt,
        system: SYSTEM_PROMPT,
        temperature: groqConfig.temperature ?? 0.3,
      });
    } else {
      const ollamaConfig = llmConfig?.ollama || { baseUrl: 'http://localhost:11434', model: '' };
      if (!ollamaConfig.model) {
        return res.status(400).json({ error: 'No Ollama model selected. Configure one in Settings.' });
      }
      content = await ollamaGenerate({
        baseUrl: ollamaConfig.baseUrl,
        model: ollamaConfig.model,
        prompt: userPrompt,
        system: SYSTEM_PROMPT,
      });
    }

    // Save to history
    const id = uuidv4();
    const model = provider === 'groq'
      ? llmConfig?.groq?.model || 'llama-3.3-70b-versatile'
      : llmConfig?.ollama?.model || 'unknown';

    runSql(
      'INSERT INTO history (id, ticket_key, template_id, provider, model, content) VALUES (?, ?, ?, ?, ?, ?)',
      [id, ticketData.key, templateId || null, provider, model, content]
    );

    res.json({
      success: true,
      testPlan: { id, ticketKey: ticketData.key, provider, model, content, generatedAt: new Date().toISOString() },
    });
  } catch (err: any) {
    console.error('Generation error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', (_req, res) => {
  const rows = queryAll('SELECT * FROM history ORDER BY generated_at DESC LIMIT 50');
  res.json({
    history: rows.map((r: any) => ({
      id: r.id,
      ticketKey: r.ticket_key,
      templateId: r.template_id,
      provider: r.provider,
      model: r.model,
      content: r.content,
      generatedAt: r.generated_at,
    })),
  });
});

router.get('/history/:id', (req, res) => {
  const rows = queryAll('SELECT * FROM history WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Not found.' });
  const r = rows[0];
  res.json({
    id: r.id,
    ticketKey: r.ticket_key,
    provider: r.provider,
    model: r.model,
    content: r.content,
    generatedAt: r.generated_at,
  });
});

router.delete('/history/:id', (req, res) => {
  runSql('DELETE FROM history WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

router.get('/models', (_req, res) => {
  res.json({ models: GROQ_MODELS });
});

export default router;
