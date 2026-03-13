import { NavLink, useLocation } from 'react-router-dom';
import {
  FlaskConical,
  Settings,
  History,
  Zap,
  Activity,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { healthApi } from '../services/api';

const NAV_ITEMS = [
  { to: '/generate', label: 'Generate', icon: FlaskConical, description: 'Create test plans' },
  { to: '/settings', label: 'Settings', icon: Settings, description: 'Configure integrations' },
  { to: '/history', label: 'History', icon: History, description: 'View past plans' },
];

export default function Sidebar() {
  const location = useLocation();
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    healthApi.check()
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'));

    const interval = setInterval(() => {
      healthApi.check()
        .then(() => setBackendStatus('online'))
        .catch(() => setBackendStatus('offline'));
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-72 bg-surface-950/80 backdrop-blur-2xl border-r border-white/[0.06] flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">TestPlan AI</h1>
            <p className="text-xs text-surface-500 font-medium">Intelligent Generator</p>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`
                group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                ${isActive
                  ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20 shadow-lg shadow-brand-500/10'
                  : 'text-surface-400 hover:bg-white/[0.04] hover:text-surface-200 border border-transparent'
                }
              `}
            >
              <item.icon className={`w-5 h-5 transition-colors ${isActive ? 'text-brand-400' : 'text-surface-500 group-hover:text-surface-300'}`} />
              <div>
                <div className={`text-sm font-medium ${isActive ? 'text-brand-300' : ''}`}>{item.label}</div>
                <div className="text-[11px] text-surface-600">{item.description}</div>
              </div>
            </NavLink>
          );
        })}
      </nav>

      {/* Backend status */}
      <div className="p-5 border-t border-white/[0.06]">
        <div className="flex items-center gap-2.5 px-3 py-2.5 glass-card rounded-xl">
          <Activity className="w-4 h-4 text-surface-500" />
          <span className="text-xs text-surface-400 flex-1">Backend</span>
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${
              backendStatus === 'online' ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]' :
              backendStatus === 'offline' ? 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.6)]' :
              'bg-amber-400 animate-pulse'
            }`} />
            <span className={`text-xs font-medium ${
              backendStatus === 'online' ? 'text-emerald-400' :
              backendStatus === 'offline' ? 'text-red-400' :
              'text-amber-400'
            }`}>
              {backendStatus === 'online' ? 'Online' : backendStatus === 'offline' ? 'Offline' : '...'}
            </span>
          </div>
        </div>
        <p className="text-[10px] text-surface-700 text-center mt-3">
          TestPlan AI v1.0 • B.L.A.S.T. Protocol
        </p>
      </div>
    </aside>
  );
}
