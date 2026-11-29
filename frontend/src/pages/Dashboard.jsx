import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  FileCheck2,
  Activity,
  PlusCircle,
  QrCode,
  FlaskConical,
  RefreshCw,
  KeyRound,
  ArrowUpRight,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { api } from '../api';
import CertificateBadge from '../components/CertificateBadge';

const VACCINE_COLORS = ['#38bdf8', '#0284c7', '#14b8a6', '#6366f1', '#f59e0b', '#ec4899'];

export default function Dashboard({ setActivePage, setSelectedCertForModal }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await api.getStats();
      setStats(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function loadInitial() {
      try {
        const data = await api.getStats();
        if (isMounted) {
          setStats(data);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load dashboard statistics');
          setLoading(false);
        }
      }
    }
    loadInitial();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-xs text-slate-400 font-mono">Loading Cryptographic Trust Telemetry...</p>
      </div>
    );
  }

  const successRate = stats?.total_verifications > 0
    ? Math.round((stats.successful_verifications / stats.total_verifications) * 100)
    : 100;

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Security & Trust Telemetry</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              Live Monitor
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time verification metrics, cryptographic audit trail, and immunization ledger.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActivePage('verify')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Verify Certificate</span>
          </button>
          <button
            onClick={() => setActivePage('issue')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-cyan-400" />
            <span>Issue New</span>
          </button>
          <button
            onClick={fetchStats}
            title="Refresh Metrics"
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {error}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Issued */}
        <div className="cyber-card p-5 rounded-2xl relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Certificates Issued</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.total_issued ?? 0}
            </span>
            <span className="text-xs text-emerald-400 font-semibold flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" /> 100% Signed
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Active: <span className="text-cyan-300 font-semibold">{stats?.total_active ?? 0}</span> verifiable
          </p>
        </div>

        {/* Verifications Executed */}
        <div className="cyber-card p-5 rounded-2xl relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Verifications</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.total_verifications ?? 0}
            </span>
            <span className="text-xs text-cyan-400 font-semibold">
              {successRate}% Success
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Valid: <span className="text-emerald-400 font-semibold">{stats?.successful_verifications ?? 0}</span> | Failed: <span className="text-rose-400 font-semibold">{stats?.failed_verifications ?? 0}</span>
          </p>
        </div>

        {/* Revoked Certificates */}
        <div className="cyber-card p-5 rounded-2xl relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Revoked Credentials</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white tracking-tight font-mono">
              {stats?.total_revoked ?? 0}
            </span>
            <span className="text-xs text-amber-400 font-semibold">
              Revocation Active
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Queried in Real-Time CRL Cache
          </p>
        </div>

        {/* Cryptographic Engine Status */}
        <div className="cyber-card p-5 rounded-2xl relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Root Key</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm font-bold text-white font-mono truncate block" title={stats?.active_key?.key_id}>
              {stats?.active_key?.key_id || 'KEY-PRIMARY-01'}
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>RSA-2048 / RSA-PSS</span>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-slate-400 font-mono truncate" title={stats?.active_key?.fingerprint}>
            FP: {stats?.active_key?.fingerprint || 'AUTHENTIC'}
          </p>
        </div>

      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Verification Activity Chart (2 columns) */}
        <div className="lg:col-span-2 cyber-card p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Cryptographic Verification Trends</h3>
              <p className="text-xs text-slate-400">Daily verification distribution and integrity verdicts</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> Valid
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span> Invalid
              </span>
              <span className="flex items-center gap-1.5 text-amber-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Revoked
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {stats?.verification_timeline && stats.verification_timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.verification_timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="validGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="invalidGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                    itemStyle={{ color: '#f1f5f9' }}
                  />
                  <Area type="monotone" dataKey="valid" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#validGradient)" name="Valid" />
                  <Area type="monotone" dataKey="invalid" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#invalidGradient)" name="Invalid" />
                  <Area type="monotone" dataKey="revoked" stroke="#f59e0b" strokeWidth={2} fillOpacity={0} name="Revoked" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                Timeline telemetry syncing...
              </div>
            )}
          </div>
        </div>

        {/* Vaccine Distribution Chart (1 column) */}
        <div className="cyber-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Vaccine Distribution</h3>
            <p className="text-xs text-slate-400">Vaccine brands across registered certificates</p>
          </div>

          <div className="h-52 w-full my-auto flex items-center justify-center">
            {stats?.vaccine_distribution && stats.vaccine_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.vaccine_distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="count"
                  >
                    {stats.vaccine_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={VACCINE_COLORS[index % VACCINE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-slate-500 text-xs">No distribution records</p>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs">
            {stats?.vaccine_distribution?.slice(0, 3).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: VACCINE_COLORS[idx % VACCINE_COLORS.length] }}></span>
                  <span className="text-slate-300 truncate max-w-[150px]">{item.name}</span>
                </div>
                <span className="font-mono text-slate-400 font-semibold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Recent Activity Dual Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Certificates Issued */}
        <div className="cyber-card p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Recently Issued Certificates</h3>
              <p className="text-xs text-slate-400">Cryptographically sealed patient credentials</p>
            </div>
            <button
              onClick={() => setActivePage('certificates')}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="pb-2">Certificate ID</th>
                  <th className="pb-2">Patient</th>
                  <th className="pb-2">Vaccine</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.recent_certificates?.map((c) => (
                  <tr
                    key={c.certificate_id}
                    onClick={() => setSelectedCertForModal && setSelectedCertForModal(c)}
                    className="hover:bg-slate-900/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 font-mono text-cyan-400 font-semibold">{c.certificate_id}</td>
                    <td className="py-2.5 text-slate-200 font-medium">{c.patient_name}</td>
                    <td className="py-2.5 text-slate-400">{c.vaccine_name} (D{c.dose_number})</td>
                    <td className="py-2.5 text-right">
                      <CertificateBadge status={c.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Verifications Log */}
        <div className="cyber-card p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Live Verification Stream</h3>
              <p className="text-xs text-slate-400">Tamper detection and optical scan audit events</p>
            </div>
            <button
              onClick={() => setActivePage('history')}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>Audit Trail</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="pb-2">Target</th>
                  <th className="pb-2">Method</th>
                  <th className="pb-2">Verdict</th>
                  <th className="pb-2 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {stats?.recent_verifications?.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-2.5 font-mono text-slate-200">{v.certificate_id || 'UNKNOWN'}</td>
                    <td className="py-2.5 text-slate-400">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono">
                        {v.method}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <CertificateBadge status={v.result} size="sm" />
                    </td>
                    <td className="py-2.5 text-right text-slate-500 text-[11px] font-mono">
                      {v.timestamp ? v.timestamp.slice(11, 19) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Interactive Cryptography Lab Promo Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-950/70 via-slate-900 to-cyan-950/70 border border-cyan-500/30 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shrink-0">
            <FlaskConical className="w-7 h-7" />
          </div>
          <div>
            <h4 className="text-base font-bold text-white">Interactive Cryptography Demonstration Lab</h4>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Inspect how SHA-256 Avalanche Effect and RSA-PSS digital signatures protect certificates.
              Mutate bytes in real-time to watch mathematical signature verification fail.
            </p>
          </div>
        </div>
        <button
          onClick={() => setActivePage('cryptolab')}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/25 transition-all shrink-0 cursor-pointer"
        >
          Launch Crypto Playground &rarr;
        </button>
      </div>

    </div>
  );
}

