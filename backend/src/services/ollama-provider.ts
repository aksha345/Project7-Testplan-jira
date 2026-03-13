import { OLLAMA_TIMEOUT_MS, RETRY_ATTEMPTS, RETRY_DELAYS } from '../utils/validators.js';

const DEFAULT_OLLAMA_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

export interface OllamaGenerateOptions {
  baseUrl?: string;
  model: string;
  prompt: string;
  system?: string;
}

export async function ollamaGenerate(
  options: OllamaGenerateOptions
): Promise<string> {
  const baseUrl = options.baseUrl || DEFAULT_OLLAMA_URL;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);

      const res = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: options.model,
          prompt: options.prompt,
          system: options.system || '',
          stream: false,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Ollama error (${res.status}): ${body}`);
      }

      const data = await res.json();
      return data.response || '';
    } catch (err: any) {
      lastError = err;
      if (err.name === 'AbortError') {
        lastError = new Error(`Ollama timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`);
      }
      if (attempt < RETRY_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
      }
    }
  }

  throw lastError || new Error('Ollama generation failed after retries.');
}

export async function ollamaListModels(
  baseUrl?: string
): Promise<{ name: string; size: number; modified: string }[]> {
  const url = baseUrl || DEFAULT_OLLAMA_URL;
  try {
    const res = await fetch(`${url}/api/tags`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return (data.models || []).map((m: any) => ({
      name: m.name,
      size: m.size,
      modified: m.modified_at,
    }));
  } catch (err: any) {
    throw new Error(`Cannot reach Ollama at ${url}: ${err.message}`);
  }
}

export async function testOllamaConnection(
  baseUrl?: string
): Promise<{ success: boolean; message: string; models?: string[] }> {
  try {
    const models = await ollamaListModels(baseUrl);
    return {
      success: true,
      message: `Connected. ${models.length} model(s) available.`,
      models: models.map((m) => m.name),
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}
