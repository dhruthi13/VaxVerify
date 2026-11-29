import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  RotateCcw,
  Lock,
  FileKey
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function KeyManagement({ setActivePage }) {
  const { isAuthenticated } = useAuth();

  const [keys, setKeys] = useState([]);
  const [activeKeyId, setActiveKeyId] = useState(null);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [showRotateModal, setShowRotateModal] = useState(false);

  const fetchKeys = async () => {
    setError('');
    try {
      const res = await api.getKeys();
      setKeys(res.keys || []);
      setActiveKeyId(res.active_key_id);
    } catch (err) {
      setError(err.message || 'Failed to load cryptographic keys');
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleRotateKey = async () => {
    if (!isAuthenticated) {
      setActivePage('login');
      return;
    }

    setRotating(true);
    setError('');
    setSuccessMsg('');
    setShowRotateModal(false);

    try {
      const res = await api.rotateKey();
      setSuccessMsg(`Key rotated successfully! New active key: ${res.new_key.key_id}`);
      fetchKeys();
    } catch (err) {
      setError(err.message || 'Failed to rotate RSA keypair');
    } finally {
      setRotating(false);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKeyId(id);
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  const activeKey = keys.find(k => k.key_id === activeKeyId) || keys[0];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">RSA Key Management & PKI Trust</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              RSA-2048 Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage asymmetric keypairs, inspect public key SHA-256 fingerprints, and execute key rotation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              if (!isAuthenticated) {
                setActivePage('login');
              } else {
                setShowRotateModal(true);
              }
            }}
            disabled={rotating}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 ${rotating ? 'animate-spin' : ''}`} />
            <span>{rotating ? 'Generating Keypair...' : 'Rotate Root RSA Key'}</span>
          </button>

          <button
            onClick={fetchKeys}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Security Isolation Notice */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-slate-200">Asymmetric Cryptographic Security Guarantee</h4>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            In strict compliance with cryptographic best practices, <strong>only public keys and fingerprints</strong> are exposed here.
            The corresponding RSA-2048 private key exponent <span className="font-mono text-cyan-300">d</span> remains exclusively within the backend hardware/filesystem vault and is never exposed to the frontend or transmitted over the network.
          </p>
        </div>
      </div>

      {/* Active Root Key Spotlight Card */}
      {activeKey && (
        <div className="cyber-card p-6 rounded-2xl border-cyan-500/40 cyber-glow space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <FileKey className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white font-mono">{activeKey.key_id}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    CURRENT SIGNING KEY
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{activeKey.algorithm}</p>
              </div>
            </div>

            <div className="text-xs text-slate-400">
              Created: <span className="text-slate-200 font-mono">{activeKey.created_at ? activeKey.created_at.slice(0, 19).replace('T', ' ') : 'Active'}</span>
            </div>
          </div>

          {/* Fingerprint block */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-400 font-semibold">SHA-256 Public Key Fingerprint:</span>
              <button
                onClick={() => copyToClipboard(activeKey.fingerprint, 'fp')}
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[11px] cursor-pointer"
              >
                {copiedKeyId === 'fp' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKeyId === 'fp' ? 'Copied' : 'Copy Fingerprint'}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300 break-all">
              {activeKey.fingerprint}
            </div>
          </div>

          {/* Public Key PEM */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-400 font-semibold">Public Key (SubjectPublicKeyInfo PEM):</span>
              <button
                onClick={() => copyToClipboard(activeKey.public_key_pem, 'pem')}
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[11px] cursor-pointer"
              >
                {copiedKeyId === 'pem' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKeyId === 'pem' ? 'Copied PEM' : 'Copy PEM'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[10px] text-slate-400 overflow-x-auto max-h-36 selection:bg-cyan-500/30">
              {activeKey.public_key_pem}
            </pre>
          </div>

        </div>
      )}

      {/* Historical Keys Trust Store Table */}
      <div className="cyber-card rounded-2xl overflow-hidden space-y-2 p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-white">Public Key Trust Store</h3>
            <p className="text-xs text-slate-400">All registered public keys used for historical certificate verification</p>
          </div>
          <span className="text-xs font-mono text-slate-500">{keys.length} Keypairs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b1322] border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Key ID</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">SHA-256 Fingerprint</th>
                <th className="py-2.5 px-3">Created</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {keys.map((k) => (
                <tr key={k.key_id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-200">
                    {k.key_id}
                  </td>
                  <td className="py-2.5 px-3 font-sans">
                    {k.is_active ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400">
                        RETIRED
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-cyan-300 text-[11px] max-w-xs truncate" title={k.fingerprint}>
                    {k.fingerprint.slice(0, 24)}...
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                    {k.created_at ? k.created_at.slice(0, 10) : ''}
                  </td>
                  <td className="py-2.5 px-3 text-right font-sans">
                    <button
                      onClick={() => copyToClipboard(k.public_key_pem, k.key_id)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] transition-colors cursor-pointer"
                    >
                      {copiedKeyId === k.key_id ? 'Copied' : 'Copy PEM'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal for Key Rotation */}
      {showRotateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md rounded-2xl bg-[#0f172a] border border-cyan-500/30 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-cyan-400">
              <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Confirm RSA Key Rotation</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This action will generate a new 2048-bit RSA keypair. All future immunization certificates will be digitally signed using the new key.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Existing certificates will automatically continue to verify against their respective historical public keys in the trust store.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowRotateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleRotateKey}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/30 transition-all cursor-pointer"
              >
                Proceed with Rotation
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

