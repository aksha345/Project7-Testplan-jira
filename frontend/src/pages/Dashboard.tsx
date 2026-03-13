import { useState, useEffect } from 'react';
import {
  Search, Loader2, AlertCircle, CheckCircle2, Sparkles,
  FileText, Copy, Download, Clock, Tag, User, Flag,
  ChevronRight, RefreshCw,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { jiraApi, testplanApi, templatesApi, settingsApi } from '../services/api';

interface TicketData {
  key: string;
  summary: string;
  description: string;
  priority: string;
  status: string;
  assignee: string | null;
  labels: string[];
  acceptanceCriteria: string | null;
  attachments: any[];
}

type Step = 'input' | 'display' | 'generating' | 'output';

export default function Dashboard() {
  const [step, setStep] = useState<Step>('input');
  const [ticketId, setTicketId] = useState('');
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [testPlan, setTestPlan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('default');
  const [llmConfig, setLlmConfig] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [generationTime, setGenerationTime] = useState(0);

  useEffect(() => {
    jiraApi.getRecent().then((r) => setRecentTickets(r.tickets || [])).catch(() => {});
    templatesApi.list().then((r) => setTemplates(r.templates || [])).catch(() => {});
    settingsApi.getLlm().then((r) => setLlmConfig(r)).catch(() => {});
  }, []);

  const fetchTicket = async () => {
    if (!ticketId.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await jiraApi.fetchTicket(ticketId.trim().toUpperCase());
      setTicketData(res.ticket);
      setStep('display');
      // Refresh recent
      jiraApi.getRecent().then((r) => setRecentTickets(r.tickets || [])).catch(() => {});
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateTestPlan = async () => {
    if (!ticketData) return;
    setStep('generating');
    setError('');
    const startTime = Date.now();
    try {
      const res = await testplanApi.generate({
        ticketData,
        templateId: selectedTemplate !== 'default' ? selectedTemplate : undefined,
      });
      setTestPlan(res.testPlan.content);
      setGenerationTime(Math.round((Date.now() - startTime) / 1000));
      setStep('output');
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
      setStep('display');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(testPlan);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMarkdown = () => {
    const blob = new Blob([testPlan], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `testplan-${ticketData?.key || 'output'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setStep('input');
    setTicketData(null);
    setTestPlan('');
    setError('');
    setTicketId('');
  };

  const selectRecentTicket = (ticket: any) => {
    setTicketData(ticket.data);
    setTicketId(ticket.key);
    setStep('display');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (step === 'input') fetchTicket();
      else if (step === 'display') generateTestPlan();
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Generate Test Plan
        </h1>
        <p className="text-surface-400 mt-1.5">
          Fetch a JIRA ticket, select a template, and let AI create your test plan.
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {(['input', 'display', 'generating', 'output'] as Step[]).map((s, i) => {
          const labels = ['Ticket Input', 'Review Data', 'Generating', 'Test Plan'];
          const icons = [Search, FileText, Sparkles, CheckCircle2];
          const Icon = icons[i];
          const isActive = step === s;
          const isDone = ['input', 'display', 'generating', 'output'].indexOf(step) > i;
          return (
            <div key={s} className="flex items-center gap-2">
              {i > 0 && (
                <ChevronRight className={`w-4 h-4 ${isDone ? 'text-brand-400' : 'text-surface-700'}`} />
              )}
              <div className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${isActive ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20' :
                  isDone ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  'bg-white/[0.03] text-surface-500 border border-white/[0.06]'}
              `}>
                <Icon className="w-3.5 h-3.5" />
                {labels[i]}
              </div>
            </div>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex items-start gap-3 px-5 py-4 bg-red-500/10 border border-red-500/20 rounded-xl animate-slide-up">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-red-300 text-sm font-medium">Error</p>
            <p className="text-red-400/80 text-sm mt-0.5">{error}</p>
          </div>
          <button onClick={() => setError('')} className="ml-auto text-red-400/60 hover:text-red-400 text-sm">✕</button>
        </div>
      )}

      {/* ═══ Step 1: Ticket Input ═══ */}
      {step === 'input' && (
        <div className="animate-slide-up">
          <div className="glass-card p-8">
            <h2 className="section-title mb-6">
              <Search className="w-5 h-5 text-brand-400" />
              Enter JIRA Ticket ID
            </h2>
            <div className="flex gap-3">
              <input
                id="ticket-input"
                className="input-field flex-1 text-lg font-mono"
                placeholder="e.g., VWO-123"
                value={ticketId}
                onChange={(e) => setTicketId(e.target.value.toUpperCase())}
                onKeyDown={handleKeyDown}
                autoFocus
              />
              <button
                id="fetch-ticket-btn"
                className="btn-primary flex items-center gap-2"
                onClick={fetchTicket}
                disabled={loading || !ticketId.trim()}
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                Fetch Ticket
              </button>
            </div>
            <p className="text-surface-600 text-xs mt-3">
              Format: PROJECT-NUMBER (e.g., VWO-123, PROJ-42). Press Enter to fetch.
            </p>
          </div>

          {/* Recent Tickets */}
          {recentTickets.length > 0 && (
            <div className="mt-6 glass-card p-6">
              <h3 className="section-title mb-4">
                <Clock className="w-5 h-5 text-surface-500" />
                Recent Tickets
              </h3>
              <div className="space-y-2">
                {recentTickets.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => selectRecentTicket(t)}
                    className="w-full flex items-center gap-4 px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.05] hover:border-white/[0.08] transition-all text-left"
                  >
                    <span className="text-brand-400 font-mono font-semibold text-sm">{t.key}</span>
                    <span className="text-surface-300 text-sm truncate flex-1">{t.data.summary}</span>
                    <ChevronRight className="w-4 h-4 text-surface-600" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ Step 2: Data Display ═══ */}
      {step === 'display' && ticketData && (
        <div className="animate-slide-up space-y-6">
          <div className="glass-card p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-brand-400 font-mono font-bold text-xl">{ticketData.key}</span>
                  <span className={`status-badge ${
                    ticketData.priority === 'Critical' || ticketData.priority === 'Highest' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                    ticketData.priority === 'High' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                    ticketData.priority === 'Medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  } border`}>
                    <Flag className="w-3 h-3" />
                    {ticketData.priority}
                  </span>
                  <span className="status-badge-info">{ticketData.status}</span>
                </div>
                <h2 className="text-2xl font-semibold text-white">{ticketData.summary}</h2>
              </div>
              <button onClick={reset} className="btn-secondary text-xs">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5 inline" />
                New Ticket
              </button>
            </div>

            {/* Ticket Details Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-surface-900/50 rounded-xl p-4 border border-white/[0.04]">
                <div className="flex items-center gap-2 text-xs text-surface-500 mb-1.5">
                  <User className="w-3.5 h-3.5" /> Assignee
                </div>
                <p className="text-surface-200 text-sm">{ticketData.assignee || 'Unassigned'}</p>
              </div>
              <div className="bg-surface-900/50 rounded-xl p-4 border border-white/[0.04]">
                <div className="flex items-center gap-2 text-xs text-surface-500 mb-1.5">
                  <Tag className="w-3.5 h-3.5" /> Labels
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ticketData.labels.length > 0 ? ticketData.labels.map((l) => (
                    <span key={l} className="text-xs px-2 py-0.5 bg-brand-500/10 text-brand-400 rounded-md">{l}</span>
                  )) : <span className="text-surface-500 text-sm">None</span>}
                </div>
              </div>
            </div>

            {/* Description */}
            {ticketData.description && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-surface-300 mb-2">Description</h3>
                <div className="bg-surface-900/50 rounded-xl p-4 border border-white/[0.04] text-surface-300 text-sm leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                  {ticketData.description}
                </div>
              </div>
            )}

            {/* Acceptance Criteria */}
            {ticketData.acceptanceCriteria && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-surface-300 mb-2">Acceptance Criteria</h3>
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 text-surface-300 text-sm leading-relaxed whitespace-pre-wrap">
                  {ticketData.acceptanceCriteria}
                </div>
              </div>
            )}
          </div>

          {/* Generation Controls */}
          <div className="glass-card p-6">
            <h3 className="section-title mb-4">
              <Sparkles className="w-5 h-5 text-brand-400" />
              Generation Settings
            </h3>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <label className="text-xs text-surface-400 font-medium mb-1.5 block">Template</label>
                <select
                  id="template-select"
                  className="input-field"
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="w-48">
                <label className="text-xs text-surface-400 font-medium mb-1.5 block">Provider</label>
                <div className="input-field text-sm">
                  {llmConfig?.provider === 'groq' ? '☁️ Groq Cloud' : '🏠 Ollama Local'}
                </div>
              </div>
              <button
                id="generate-btn"
                className="btn-primary flex items-center gap-2 whitespace-nowrap"
                onClick={generateTestPlan}
              >
                <Sparkles className="w-5 h-5" />
                Generate Test Plan
              </button>
            </div>
            <p className="text-surface-600 text-xs mt-3">
              Press Ctrl+Enter to generate. Change provider in Settings.
            </p>
          </div>
        </div>
      )}

      {/* ═══ Step 3: Generating ═══ */}
      {step === 'generating' && (
        <div className="animate-slide-up">
          <div className="glass-card p-12 flex flex-col items-center justify-center text-center">
            <div className="relative mb-6">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-2xl shadow-brand-500/30">
                <Sparkles className="w-10 h-10 text-white animate-pulse" />
              </div>
              <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-brand-500/20 animate-ping" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Generating Test Plan...</h2>
            <p className="text-surface-400 text-sm mb-6">
              AI is analyzing the ticket and building your test plan using the selected template.
            </p>
            <div className="flex items-center gap-4 text-xs text-surface-500">
              <span className="flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-400" />
                Processing with {llmConfig?.provider === 'groq' ? 'Groq' : 'Ollama'}
              </span>
              <span>•</span>
              <span>Timeout: {llmConfig?.provider === 'groq' ? '30s' : '120s'}</span>
            </div>
            {/* Shimmer bars */}
            <div className="w-full max-w-md mt-8 space-y-3">
              <div className="h-3 rounded-full loading-shimmer opacity-30" />
              <div className="h-3 rounded-full loading-shimmer opacity-20 w-3/4" />
              <div className="h-3 rounded-full loading-shimmer opacity-10 w-1/2" />
            </div>
          </div>
        </div>
      )}

      {/* ═══ Step 4: Output ═══ */}
      {step === 'output' && testPlan && (
        <div className="animate-slide-up space-y-6">
          {/* Controls bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Test Plan Generated</span>
              <span className="text-surface-600 text-sm">• {generationTime}s</span>
              {ticketData && (
                <span className="text-surface-500 text-sm font-mono">{ticketData.key}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={copyToClipboard} className="btn-secondary flex items-center gap-1.5 text-sm">
                {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button onClick={downloadMarkdown} className="btn-secondary flex items-center gap-1.5 text-sm">
                <Download className="w-4 h-4" />
                Download .md
              </button>
              <button onClick={reset} className="btn-primary text-sm">
                <RefreshCw className="w-4 h-4 mr-1.5 inline" />
                New Plan
              </button>
            </div>
          </div>

          {/* Markdown Output */}
          <div className="glass-card p-8 markdown-output">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {testPlan}
            </ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
