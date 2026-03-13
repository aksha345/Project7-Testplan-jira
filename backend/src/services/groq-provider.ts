import { GROQ_TIMEOUT_MS, RETRY_ATTEMPTS, RETRY_DELAYS } from '../utils/validators.js';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqGenerateOptions {
  apiKey: string;
  model: string;
  prompt: string;
  system?: string;
  temperature?: number;
}

export async function groqGenerate(options: GroqGenerateOptions): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < RETRY_ATTEMPTS; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

      const messages = [];
      if (options.system) {
        messages.push({ role: 'system', content: options.system });
      }
      messages.push({ role: 'user', content: options.prompt });

      const res = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          messages,
          temperature: options.temperature ?? 0.3,
          max_tokens: 4096,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const body = await res.text();
        if (res.status === 401) throw new Error('Invalid Groq API key.');
        if (res.status === 429) throw new Error('Groq rate limit exceeded. Try again later.');
        throw new Error(`Groq error (${res.status}): ${body}`);
      }

      const data = await res.json();
      return data.choices?.[0]?.message?.content || '';
    } catch (err: any) {
      lastError = err;
      if (err.name === 'AbortError') {
        lastError = new Error(`Groq timed out after ${GROQ_TIMEOUT_MS / 1000}s`);
      }
      if (attempt < RETRY_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
      }
    }
  }

  throw lastError || new Error('Groq generation failed after retries.');
}

export async function testGroqConnection(
  apiKey: string
): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return { success: false, message: `Authentication failed (${res.status})` };
    }
    return { success: true, message: 'Connected to Groq successfully.' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export const GROQ_MODELS = [
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B Versatile' },
  { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant' },
  { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B' },
  { id: 'gemma2-9b-it', name: 'Gemma 2 9B' },
];
