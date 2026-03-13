import { useState, useEffect } from 'react';
import {
  History as HistoryIcon, Trash2, Eye, X, Copy, Download,
  CheckCircle2, Clock, Cpu, FileText,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { testplanApi } from '../services/api';

interface HistoryItem {
  id: string;
  ticketKey: string;
  provider: string;
  model: string;
  content: string;
  generatedAt: string;
}

export default function History() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await testplanApi.getHistory();
      setHistory(data.history || []);
    } catch {
      // Ignore
    }
    setLoading(false);
  };

  const deleteItem = async (id: string) => {
    try {
      await testplanApi.deleteById(id);
      setHistory((prev) => prev.filter((h) => h.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch {
      // Ignore
    }
  };

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMarkdown = (item: HistoryItem) => {
    const blob = new Blob([item.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `testplan-${item.ticketKey}-${item.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
          <HistoryIcon className="w-8 h-8 text-brand-400" />
          History
        </h1>
        <p className="text-surface-400 mt-1.5">
          View and manage your previously generated test plans.
        </p>
      </div>

      {loading ? (
        <div className="glass-card p-12 flex flex-col items-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-surface-400 text-sm">Loading history...</p>
        </div>
      ) : history.length === 0 ? (
        <div className="glass-card p-12 flex flex-col items-center text-center">
          <FileText className="w-12 h-12 text-surface-700 mb-4" />
          <h2 className="text-lg font-semibold text-surface-300 mb-2">No test plans yet</h2>
          <p className="text-surface-500 text-sm">
            Generated test plans will appear here. Go to Generate to create your first one!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="glass-card-hover p-5 flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-brand-400 font-mono font-semibold text-sm">{item.ticketKey}</span>
                  <span className={`status-badge text-[10px] ${
                    item.provider === 'groq' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                    'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  }`}>
                    <Cpu className="w-3 h-3" />
                    {item.provider === 'groq' ? 'Groq' : 'Ollama'}
                  </span>
                  <span className="text-surface-600 text-xs">{item.model}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-surface-500">
                  <Clock className="w-3 h-3" />
                  {formatDate(item.generatedAt)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSelectedItem(item)}
                  className="p-2 rounded-lg hover:bg-white/[0.06] text-surface-400 hover:text-brand-400 transition-all"
                  title="View"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => copyToClipboard(item.content)}
                  className="p-2 rounded-lg hover:bg-white/[0.06] text-surface-400 hover:text-surface-200 transition-all"
                  title="Copy"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => downloadMarkdown(item)}
                  className="p-2 rounded-lg hover:bg-white/[0.06] text-surface-400 hover:text-surface-200 transition-all"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteItem(item.id)}
                  className="p-2 rounded-lg hover:bg-red-500/10 text-surface-500 hover:text-red-400 transition-all"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-4xl max-h-[85vh] glass-card flex flex-col mx-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <span className="text-brand-400 font-mono font-bold">{selectedItem.ticketKey}</span>
                <span className="text-surface-500 text-xs">
                  {selectedItem.provider} • {selectedItem.model}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copyToClipboard(selectedItem.content)}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  onClick={() => downloadMarkdown(selectedItem)}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="p-2 rounded-lg hover:bg-white/[0.08] text-surface-400 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-8 markdown-output">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {selectedItem.content}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
