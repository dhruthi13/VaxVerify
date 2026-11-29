import React from 'react';
import { Shield, Lock, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ setActivePage, activeKey }) {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#090e17]/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand / Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActivePage('dashboard')}>
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-700 p-0.5 shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-[#0b1325] rounded-[10px] flex items-center justify-center">
              <Shield className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#090e17]"></div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
                VAXVERIFY
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/50">
                RSA-PSS
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
              National Immunization Cryptographic Trust Infrastructure
            </p>
          </div>
        </div>

        {/* Center / Security Indicator */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400">Cryptographic Engine:</span>
          <span className="text-cyan-300 font-mono font-medium">RSA-2048 / SHA-256</span>
          {activeKey?.fingerprint && (
            <span className="text-slate-400 border-l border-slate-700 pl-2 font-mono text-[11px] hidden lg:inline" title={`Active Key Fingerprint: ${activeKey.fingerprint}`}>
              FP: {activeKey.fingerprint.slice(0, 14)}...
            </span>
          )}
        </div>

        {/* Right Action / Auth Profile */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-slate-200">{user?.full_name || user?.username}</span>
                <span className="text-[10px] text-cyan-400 font-medium">{user?.role || 'Administrator'}</span>
              </div>
              <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-800/60 flex items-center justify-center text-cyan-300 font-bold text-xs">
                {user?.username?.slice(0, 2).toUpperCase() || 'AD'}
              </div>
              <button
                onClick={logout}
                title="Sign out of Administrator Portal"
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActivePage('login')}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs shadow-md shadow-cyan-600/20 transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Login</span>
            </button>
          )}
        </div>

      </div>
    </header>
  );
}

