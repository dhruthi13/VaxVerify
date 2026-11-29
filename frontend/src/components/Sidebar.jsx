import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  QrCode,
  FlaskConical,
  FileText,
  History,
  KeyRound,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activePage, setActivePage }) {
  const { isAuthenticated } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Security Dashboard', icon: LayoutDashboard, badge: null, adminOnly: false },
    { id: 'verify', label: 'QR Verification', icon: QrCode, badge: 'Live', adminOnly: false },
    { id: 'issue', label: 'Issue Certificate', icon: PlusCircle, badge: null, adminOnly: true },
    { id: 'cryptolab', label: 'Cryptography Lab', icon: FlaskConical, badge: 'Interactive', adminOnly: false },
    { id: 'certificates', label: 'Certificate Registry', icon: FileText, badge: null, adminOnly: false },
    { id: 'history', label: 'Audit History', icon: History, badge: null, adminOnly: false },
    { id: 'keys', label: 'RSA Key Management', icon: KeyRound, badge: null, adminOnly: true }
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col border-r border-slate-800/80 bg-[#090e17]/80 min-h-[calc(100vh-4rem)] p-4">
      {/* Navigation section */}
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Core Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const requiresLoginNotice = item.adminOnly && !isAuthenticated;

          return (
            <button
              key={item.id}
              onClick={() => {
                if (requiresLoginNotice) {
                  setActivePage('login');
                } else {
                  setActivePage(item.id);
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all cursor-pointer group ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-950/80 to-blue-950/40 text-cyan-300 border border-cyan-800/60 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-lg transition-colors ${
                  isActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800/60 text-slate-400 group-hover:text-slate-200'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                    item.badge === 'Live'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  }`}>
                    {item.badge}
                  </span>
                )}
                {requiresLoginNotice && (
                  <Lock className="w-3 h-3 text-slate-500" title="Admin Auth Required" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Security Info Card in Sidebar */}
      <div className="mt-auto pt-6">
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-1">
            <KeyRound className="w-4 h-4 text-cyan-400" />
            <span>Digital Signature Standard</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Certificates are sealed using RSA-2048 with PSS padding (MGF1 / SHA-256) per RFC 8017.
          </p>
          <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
            <span>Integrity: SHA-256</span>
            <span className="text-emerald-400 font-medium">Secured</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

