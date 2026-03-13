import { useState, useEffect, useCallback } from 'react';
import {
  Settings as SettingsIcon, Globe, Key, Server, Cpu, Upload,
  CheckCircle2, XCircle, Loader2, Trash2, FileText, RefreshCw,
  Thermometer, AlertCircle,
} from 'lucide-react';
import { settingsApi, templatesApi } from '../services/api';

export default function Settings() {
  // ── State ──────────────────────────────────────
  const [activeTab, setActiveTab] = useState<'jira' | 'llm' | 'templates'>('jira');

  // JIRA
  const [jiraUrl, setJiraUrl] = useState('');
  const [jiraUser, setJiraUser] = useState('');
  const [jiraToken, setJiraToken] = useState('');
  const [jiraStatus, setJiraStatus] = useState<null | { success: boolean; message: string }>(null);
  const [jiraLoading, setJiraLoading] = useState(false);
  const [jiraSaving, setJiraSaving] = useState(false);
  const [jiraConfigured, setJiraConfigured] = useState(false);

  // LLM
  const [provider, setProvider] = useState<'ollama' | 'groq'>('ollama');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<null | { success: boolean; message: string }>(null);
  const [groqKey, setGroqKey] = useState('');
  const [groqModel, setGroqModel] = useState('llama-3.3-70b-versatile');
  const [groqTemp, setGroqTemp] = useState(0.3);
  const [groqStatus, setGroqStatus] = useState<null | { success: boolean; message: string }>(null);
  const [llmLoading, setLlmLoading] = useState(false);
  const [llmSaving, setLlmSaving] = useState(false);

  // Templates
  const [templates, setTemplates] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ── Load Existing Config ──────────────────────
  useEffect(() => {
    settingsApi.getJira().then((data) => {
      if (data.configured) {
        setJiraUrl(data.baseUrl || '');
        setJiraUser(data.username || '');
        setJiraConfigured(true);
      }
    }).catch(() => {});

    settingsApi.getLlm().then((data) => {
      if (data.provider) setProvider(data.provider);
      if (data.ollama?.baseUrl) setOllamaUrl(data.ollama.baseUrl);
      if (data.ollama?.model) setOllamaModel(data.ollama.model);
      if (data.groq?.model) setGroqModel(data.groq.model);
      if (data.groq?.temperature !== undefined) setGroqTemp(data.groq.temperature);
    }).catch(() => {});

    loadTemplates();
  }, []);

  const loadTemplates = () => {
    templatesApi.list().then((data) => setTemplates(data.templates || [])).catch(() => {});
  };

  // ── JIRA Handlers ──────────────────────
  const testJiraConnection = async () => {
    setJiraLoading(true);
    setJiraStatus(null);
    try {
      const result = await settingsApi.testJira({ baseUrl: jiraUrl, username: jiraUser, apiToken: jiraToken });
      setJiraStatus(result);
    } catch (err: any) {
      setJiraStatus({ success: false, message: err.message });
    }
    setJiraLoading(false);
  };

  const saveJira = async () => {
    setJiraSaving(true);
    try {
      await settingsApi.saveJira({ baseUrl: jiraUrl, username: jiraUser, apiToken: jiraToken });
      setJiraConfigured(true);
      showToast('JIRA configuration saved!');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save', 'error');
    }
    setJiraSaving(false);
  };

  // ── LLM Handlers ──────────────────────
  const testOllama = async () => {
    setLlmLoading(true);
    setOllamaStatus(null);
    try {
      const result = await settingsApi.testOllama(ollamaUrl);
      setOllamaStatus(result);
      if (result.models) {
        setOllamaModels(result.models);
        if (!ollamaModel && result.models.length > 0) setOllamaModel(result.models[0]);
      }
    } catch (err: any) {
      setOllamaStatus({ success: false, message: err.message });
    }
    setLlmLoading(false);
  };

  const testGroq = async () => {
    setLlmLoading(true);
    setGroqStatus(null);
    try {
      const result = await settingsApi.testGroq(groqKey);
      setGroqStatus(result);
    } catch (err: any) {
      setGroqStatus({ success: false, message: err.message });
    }
    setLlmLoading(false);
  };

  const saveLlm = async () => {
    setLlmSaving(true);
    try {
      await settingsApi.saveLlm({
        provider,
        ollama: { baseUrl: ollamaUrl, model: ollamaModel },
        groq: { apiKey: groqKey || undefined, model: groqModel, temperature: groqTemp },
      });
      showToast('LLM configuration saved!');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to save', 'error');
    }
    setLlmSaving(false);
  };

  // ── Template Handlers ──────────────────────
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setUploadError('Only PDF files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File too large. Max 5MB.');
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      await templatesApi.upload(file);
      showToast('Template uploaded!');
      loadTemplates();
    } catch (err: any) {
      setUploadError(err.response?.data?.error || 'Upload failed');
    }
    setUploading(false);
    e.target.value = '';
  };

  const deleteTemplate = async (id: string) => {
    try {
      await templatesApi.delete(id);
      loadTemplates();
      showToast('Template deleted.');
    } catch {
      showToast('Failed to delete template.', 'error');
    }
  };

  const TABS = [
    { id: 'jira' as const, label: 'JIRA', icon: Globe },
    { id: 'llm' as const, label: 'LLM Provider', icon: Cpu },
    { id: 'templates' as const, label: 'Templates', icon: FileText },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-brand-400" />
          Settings
        </h1>
        <p className="text-surface-400 mt-1.5">Configure your integrations and preferences.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
              ${activeTab === tab.id
                ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                : 'text-surface-400 hover:bg-white/[0.04] border border-transparent'
              }
            `}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══ JIRA Tab ═══ */}
      {activeTab === 'jira' && (
        <div className="glass-card p-8 animate-slide-up">
          <h2 className="section-title mb-6">
            <Globe className="w-5 h-5 text-brand-400" />
            JIRA Configuration
            {jiraConfigured && <span className="status-badge-success ml-2">Configured</span>}
          </h2>

          <div className="space-y-5">
            <div>
              <label className="text-sm text-surface-300 font-medium mb-1.5 block">JIRA Base URL</label>
              <input
                id="jira-url"
                className="input-field"
                placeholder="https://your-company.atlassian.net"
                value={jiraUrl}
                onChange={(e) => setJiraUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-surface-300 font-medium mb-1.5 block">Username / Email</label>
              <input
                id="jira-username"
                className="input-field"
                placeholder="your-email@company.com"
                value={jiraUser}
                onChange={(e) => setJiraUser(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-surface-300 font-medium mb-1.5 block">
                <Key className="w-3.5 h-3.5 inline mr-1" />
                API Token
              </label>
              <input
                id="jira-token"
                className="input-field"
                type="password"
                placeholder="••••••••••••••••"
                value={jiraToken}
                onChange={(e) => setJiraToken(e.target.value)}
              />
              <p className="text-[11px] text-surface-600 mt-1">
                Get your token at: id.atlassian.com → Security → API Tokens
              </p>
            </div>

            {jiraStatus && (
              <div className={`flex items-center gap-2 px-4 py-3 rounded-xl ${
                jiraStatus.success ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
              }`}>
                {jiraStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                <span className={`text-sm ${jiraStatus.success ? 'text-emerald-400' : 'text-red-400'}`}>
                  {jiraStatus.message}
                </span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button id="test-jira-btn" className="btn-secondary flex items-center gap-2" onClick={testJiraConnection} disabled={jiraLoading || !jiraUrl || !jiraUser || !jiraToken}>
                {jiraLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Test Connection
              </button>
              <button id="save-jira-btn" className="btn-primary flex items-center gap-2" onClick={saveJira} disabled={jiraSaving || !jiraUrl || !jiraUser || !jiraToken}>
                {jiraSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ LLM Tab ═══ */}
      {activeTab === 'llm' && (
        <div className="animate-slide-up space-y-6">
          {/* Provider Toggle */}
          <div className="glass-card p-6">
            <h2 className="section-title mb-4">
              <Cpu className="w-5 h-5 text-brand-400" />
              LLM Provider
            </h2>
            <div className="flex gap-3">
              <button
                onClick={() => setProvider('ollama')}
                className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                  provider === 'ollama'
                    ? 'bg-brand-500/10 border-brand-500/30 shadow-lg shadow-brand-500/10'
                    : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]'
                }`}
              >
                <Server className={`w-5 h-5 mb-2 ${provider === 'ollama' ? 'text-brand-400' : 'text-surface-500'}`} />
                <h3 className={`font-semibold text-sm ${provider === 'ollama' ? 'text-brand-300' : 'text-surface-300'}`}>
                  🏠 Ollama (Local)
                </h3>
                <p className="text-xs text-surface-500 mt-1">Private, runs on your machine. No API key needed.</p>
              </button>
              <button
                onClick={() => setProvider('groq')}
                className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                  provider === 'groq'
                    ? 'bg-brand-500/10 border-brand-500/30 shadow-lg shadow-brand-500/10'
                    : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]'
                }`}
              >
                <Globe className={`w-5 h-5 mb-2 ${provider === 'groq' ? 'text-brand-400' : 'text-surface-500'}`} />
                <h3 className={`font-semibold text-sm ${provider === 'groq' ? 'text-brand-300' : 'text-surface-300'}`}>
                  ☁️ Groq (Cloud)
                </h3>
                <p className="text-xs text-surface-500 mt-1">Fast inference, requires API key. Free tier available.</p>
              </button>
            </div>
          </div>

          {/* Ollama Config */}
          {provider === 'ollama' && (
            <div className="glass-card p-6">
              <h3 className="section-title mb-4">
                <Server className="w-5 h-5 text-surface-400" />
                Ollama Configuration
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-surface-300 font-medium mb-1.5 block">Base URL</label>
                  <input
                    id="ollama-url"
                    className="input-field"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm text-surface-300 font-medium mb-1.5 block">Model</label>
                  {ollamaModels.length > 0 ? (
                    <select id="ollama-model" className="input-field" value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)}>
                      <option value="">Select a model...</option>
                      {ollamaModels.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  ) : (
                    <input
                      id="ollama-model-input"
                      className="input-field"
                      placeholder="e.g., llama3.2"
                      value={ollamaModel}
                      onChange={(e) => setOllamaModel(e.target.value)}
                    />
                  )}
                </div>

                {ollamaStatus && (
                  <div className={`flex items-center gap-2 px-4 py-3 rounded-xl ${
                    ollamaStatus.success ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
                  }`}>
                    {ollamaStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                    <span className={`text-sm ${ollamaStatus.success ? 'text-emerald-400' : 'text-red-400'}`}>
                      {ollamaStatus.message}
                    </span>
                  </div>
                )}

                <div className="flex gap-3">
                  <button className="btn-secondary flex items-center gap-2" onClick={testOllama} disabled={llmLoading}>
                    {llmLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Test Connection
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Groq Config */}
          {provider === 'groq' && (
            <div className="glass-card p-6">
              <h3 className="section-title mb-4">
                <Globe className="w-5 h-5 text-surface-400" />
                Groq Configuration
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-surface-300 font-medium mb-1.5 block">
                    <Key className="w-3.5 h-3.5 inline mr-1" />
                    API Key
                  </label>
                  <input
                    id="groq-key"
                    className="input-field"
                    type="password"
                    placeholder="gsk_..."
                    value={groqKey}
                    onChange={(e) => setGroqKey(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm text-surface-300 font-medium mb-1.5 block">Model</label>
                  <select id="groq-model" className="input-field" value={groqModel} onChange={(e) => setGroqModel(e.target.value)}>
                    <option value="llama-3.3-70b-versatile">Llama 3.3 70B Versatile</option>
                    <option value="llama-3.1-8b-instant">Llama 3.1 8B Instant</option>
                    <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                    <option value="gemma2-9b-it">Gemma 2 9B</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-surface-300 font-medium mb-1.5 flex items-center gap-2">
                    <Thermometer className="w-3.5 h-3.5" />
                    Temperature: {groqTemp.toFixed(1)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={groqTemp}
                    onChange={(e) => setGroqTemp(parseFloat(e.target.value))}
                    className="w-full accent-brand-500"
                  />
                  <div className="flex justify-between text-[10px] text-surface-600">
                    <span>Precise (0.0)</span>
                    <span>Creative (1.0)</span>
                  </div>
                </div>

                {groqStatus && (
                  <div className={`flex items-center gap-2 px-4 py-3 rounded-xl ${
                    groqStatus.success ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
                  }`}>
                    {groqStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                    <span className={`text-sm ${groqStatus.success ? 'text-emerald-400' : 'text-red-400'}`}>
                      {groqStatus.message}
                    </span>
                  </div>
                )}

                <div className="flex gap-3">
                  <button className="btn-secondary flex items-center gap-2" onClick={testGroq} disabled={llmLoading || !groqKey}>
                    {llmLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    Test Connection
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Save LLM */}
          <button id="save-llm-btn" className="btn-primary flex items-center gap-2" onClick={saveLlm} disabled={llmSaving}>
            {llmSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Save LLM Configuration
          </button>
        </div>
      )}

      {/* ═══ Templates Tab ═══ */}
      {activeTab === 'templates' && (
        <div className="animate-slide-up space-y-6">
          <div className="glass-card p-6">
            <h2 className="section-title mb-4">
              <Upload className="w-5 h-5 text-brand-400" />
              Upload Template (PDF)
            </h2>
            <label
              htmlFor="template-upload"
              className="flex flex-col items-center justify-center gap-3 py-10 border-2 border-dashed border-white/[0.08] rounded-xl cursor-pointer hover:border-brand-500/30 hover:bg-brand-500/5 transition-all"
            >
              <Upload className="w-8 h-8 text-surface-500" />
              <span className="text-surface-400 text-sm">
                {uploading ? 'Uploading...' : 'Click to upload or drag & drop a PDF (max 5MB)'}
              </span>
              <input
                id="template-upload"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
            {uploadError && (
              <div className="mt-3 flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                {uploadError}
              </div>
            )}
          </div>

          <div className="glass-card p-6">
            <h3 className="section-title mb-4">
              <FileText className="w-5 h-5 text-surface-400" />
              Available Templates
            </h3>
            <div className="space-y-2">
              {templates.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-brand-400" />
                    <div>
                      <p className="text-surface-200 text-sm font-medium">{t.name}</p>
                      <p className="text-surface-600 text-xs">
                        {t.sections?.length || 0} sections
                        {t.uploadedAt && ` • ${new Date(t.uploadedAt).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                  {t.id !== 'default' && (
                    <button
                      onClick={() => deleteTemplate(t.id)}
                      className="text-surface-600 hover:text-red-400 transition-colors p-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 toast-enter flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl ${
          toast.type === 'success'
            ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
            : 'bg-red-500/20 border border-red-500/30 text-red-300'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
