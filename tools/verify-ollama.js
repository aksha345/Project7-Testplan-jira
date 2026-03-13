/**
 * Phase 2: Link — Verify Ollama connectivity
 * Run: node tools/verify-ollama.js
 */
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

async function verifyOllama() {
  console.log('🔗 Phase 2: Link — Verifying Ollama connectivity...\n');

  // Step 1: Check if Ollama is running
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    console.log('✅ Ollama is RUNNING at', OLLAMA_BASE_URL);
    console.log(`📦 Available models (${data.models?.length || 0}):`);
    if (data.models?.length) {
      data.models.forEach((m) => console.log(`   - ${m.name} (${(m.size / 1e9).toFixed(1)}GB)`));
    } else {
      console.log('   ⚠️  No models found. Pull one with: ollama pull llama3.2');
    }
  } catch (err) {
    console.log('❌ Ollama is NOT running at', OLLAMA_BASE_URL);
    console.log('   Error:', err.message);
    console.log('   → Start Ollama and try again.');
  }
}

verifyOllama();
