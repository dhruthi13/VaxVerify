import React, { useState, useEffect } from 'react';
import {
  Search,
  RefreshCw,
  ShieldAlert,
  FileCheck2,
  Camera,
  Upload,
  Cpu,
  ArrowRight
} from 'lucide-react';
import { api } from '../api';
import CertificateBadge from '../components/CertificateBadge';

export default function VerificationHistory({ setActivePage, setDirectVerifyId }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [resultFilter, setResultFilter] = useState('ALL');
  const [error, setError] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getVerifications(150);
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch verification audit trail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesFilter = resultFilter === 'ALL' || log.result === resultFilter;
    const matchesSearch = !searchTerm ||
      (log.certificate_id && log.certificate_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.method && log.method.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.notes && log.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const getMethodBadge = (method) => {
    switch (method) {
      case 'CAMERA_QR':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40 text-[10px] font-mono">
            <Camera className="w-3 h-3" /> Camera QR
          </span>
        );
      case 'IMAGE_UPLOAD':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-800/40 text-[10px] font-mono">
            <Upload className="w-3 h-3" /> Image Upload
          </span>
        );
      case 'ISSUANCE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 text-[10px] font-mono">
            <FileCheck2 className="w-3 h-3" /> Issuance
          </span>
        );
      case 'REVOCATION_ACTION':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/40 text-[10px] font-mono">
            <ShieldAlert className="w-3 h-3" /> Revoke Event
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
            <Cpu className="w-3 h-3" /> {method || 'MANUAL'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Verification Audit Trail</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              Immutable Logs
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Forensic audit record of every certificate validation attempt, optical scan, and cryptographic outcome.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-cyan-400" />
          <span>Refresh Audit Logs</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="cyber-card p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search certificate ID, method, notes..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 self-start md:self-auto text-xs">
          {['ALL', 'VALID', 'INVALID', 'REVOKED'].map((f) => (
            <button
              key={f}
              onClick={() => setResultFilter(f)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                resultFilter === f
                  ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

      </div>

      {/* History Log Table */}
      <div className="cyber-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b1322] border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Event ID / Time</th>
                <th className="py-3 px-4">Target Certificate</th>
                <th className="py-3 px-4">Verification Method</th>
                <th className="py-3 px-4">Verdict</th>
                <th className="py-3 px-4">Recalculated SHA-256</th>
                <th className="py-3 px-4">Audit Log Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-cyan-400" />
                    <span>Loading verification records...</span>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    No verification records match your filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40 transition-colors">
                    
                    <td className="py-3 px-4">
                      <div className="font-mono text-cyan-400 font-semibold">LOG-#{log.id}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {log.timestamp ? log.timestamp.replace('T', ' ').slice(0, 19) : ''}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {log.certificate_id ? (
                        <button
                          onClick={() => {
                            if (setDirectVerifyId) {
                              setDirectVerifyId(log.certificate_id);
                            }
                            setActivePage('verify');
                          }}
                          className="font-mono font-bold text-slate-200 hover:text-cyan-300 text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <span>{log.certificate_id}</span>
                          <ArrowRight className="w-3 h-3 text-slate-500" />
                        </button>
                      ) : (
                        <span className="font-mono text-slate-500">N/A</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {getMethodBadge(log.method)}
                    </td>

                    <td className="py-3 px-4">
                      <CertificateBadge status={log.result} size="sm" />
                    </td>

                    <td className="py-3 px-4 font-mono text-[10px] text-cyan-300/80 max-w-[140px] truncate" title={log.recalculated_hash}>
                      {log.recalculated_hash || 'SHA-256 Calculated'}
                    </td>

                    <td className="py-3 px-4 text-slate-400 max-w-xs truncate text-[11px]" title={log.notes}>
                      {log.notes || 'Cryptographic audit recorded'}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

