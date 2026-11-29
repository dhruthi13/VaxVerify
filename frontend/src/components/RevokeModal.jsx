import React, { useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';
import { api } from '../api';

export default function RevokeModal({ cert, isOpen, onClose, onSuccess }) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !cert) return null;

  const handleRevoke = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide an official revocation reason.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.revokeCertificate(cert.certificate_id, reason.trim());
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to revoke certificate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-md rounded-2xl bg-[#0f172a] border border-amber-500/30 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-amber-950/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Revoke Certificate</h3>
              <p className="text-xs text-amber-400/90 font-mono">{cert.certificate_id}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleRevoke} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
            <div className="text-slate-400">Patient: <span className="text-slate-200 font-semibold">{cert.patient_name}</span></div>
            <div className="text-slate-400">Vaccine: <span className="text-slate-200">{cert.vaccine_name} (Dose {cert.dose_number})</span></div>
            <div className="text-slate-400">Issued On: <span className="text-slate-200">{cert.vaccination_date}</span></div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Official Reason for Revocation <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows="3"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Cold-chain breach, batch serial recall #AZ-4902, or data entry error"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              required
            />
          </div>

          <p className="text-[11px] text-amber-300/80 leading-relaxed">
            Warning: Revoking this certificate immediately invalidates its trust status across all public verification points and logs an immutable audit event.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/30 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? 'Revoking...' : 'Confirm Revocation'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

