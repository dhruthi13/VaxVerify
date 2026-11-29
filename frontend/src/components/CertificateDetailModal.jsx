import React, { useState } from 'react';
import { X, Download, FileText, FlaskConical, ShieldAlert, Copy, Check } from 'lucide-react';
import CertificateBadge from './CertificateBadge';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function CertificateDetailModal({ cert, isOpen, onClose, onRevokeClick, onOpenCryptoLab }) {
  const { isAuthenticated } = useAuth();
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedSig, setCopiedSig] = useState(false);

  if (!isOpen || !cert) return null;

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'hash') {
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } else {
      setCopiedSig(true);
      setTimeout(() => setCopiedSig(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0f172a] border border-cyan-500/20 shadow-2xl">
        
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#131d2e]/95 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-mono">{cert.certificate_id}</h3>
                <CertificateBadge status={cert.status} size="sm" />
              </div>
              <p className="text-xs text-slate-400">Cryptographically Signed Immunization Record</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">

          {/* Revocation notice if revoked */}
          {cert.status === 'REVOKED' && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-1">
              <div className="flex items-center gap-2 font-semibold text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>REVOKED BY IMMUNIZATION AUTHORITY</span>
              </div>
              <p className="text-xs text-amber-200/90 pl-6">
                Reason: {cert.revocation_reason || 'Certificate revoked by administrator'}
              </p>
              {cert.revoked_at && (
                <p className="text-[11px] text-amber-400/70 pl-6">
                  Revoked on: {cert.revoked_at} (by {cert.revoked_by || 'Admin'})
                </p>
              )}
            </div>
          )}

          {/* Patient & Vaccine Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Patient Card */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">
                Patient Credentials
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Legal Name:</span>
                  <span className="font-semibold text-slate-200">{cert.patient_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Patient / Citizen ID:</span>
                  <span className="font-mono text-cyan-300">{cert.patient_id}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Age:</span>
                  <span className="text-slate-200">{cert.age} years</span>
                </div>
              </div>
            </div>

            {/* Vaccine Card */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">
                Vaccination Record
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Vaccine / Brand:</span>
                  <span className="font-semibold text-slate-200">{cert.vaccine_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Dose Administered:</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 text-[11px] font-semibold">
                    Dose {cert.dose_number}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">Administration Date:</span>
                  <span className="text-slate-200">{cert.vaccination_date}</span>
                </div>
              </div>
            </div>

          </div>

          {/* Administration Facility */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2">
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Healthcare Center:</span>
              <span className="text-slate-200">{cert.healthcare_center}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800/60">
              <span className="text-slate-400">Healthcare Professional:</span>
              <span className="text-slate-200">{cert.healthcare_professional}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Issuing Trust Authority:</span>
              <span className="text-slate-200">{cert.issuer}</span>
            </div>
          </div>

          {/* Cryptographic Security Details */}
          <div className="p-4 rounded-xl bg-slate-950 border border-cyan-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <span>Cryptographic Proof</span>
                <span className="text-[10px] text-slate-500 font-mono">(RSA-PSS + SHA-256)</span>
              </h4>
              <span className="text-[11px] text-slate-400 font-mono">Key: {cert.key_id}</span>
            </div>

            {/* SHA-256 Digest */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>SHA-256 Digest:</span>
                <button
                  onClick={() => copyToClipboard(cert.data_hash, 'hash')}
                  className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[10px]"
                >
                  {copiedHash ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedHash ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-300 break-all">
                {cert.data_hash}
              </div>
            </div>

            {/* RSA Signature */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>RSA-PSS Digital Signature (Base64):</span>
                <button
                  onClick={() => copyToClipboard(cert.signature, 'sig')}
                  className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[10px]"
                >
                  {copiedSig ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSig ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400 break-all max-h-16 overflow-y-auto">
                {cert.signature}
              </div>
            </div>

            {/* QR Code Preview */}
            <div className="flex items-center gap-4 pt-2 border-t border-slate-800/80">
              <div className="w-20 h-20 bg-white p-1 rounded-lg shrink-0">
                <img
                  src={api.getQrUrl(cert.certificate_id)}
                  alt="QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-xs text-slate-400 space-y-1">
                <div className="font-semibold text-slate-300">Optical Cryptographic Seal</div>
                <p className="text-[11px] leading-relaxed">
                  Embedded with deterministic verification parameters. Zero sensitive PII exposed in plain QR text.
                </p>
              </div>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <a
                href={api.getPdfUrl(cert.certificate_id)}
                target="_blank"
                rel="noreferrer"
                download
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Certificate</span>
              </a>

              {onOpenCryptoLab && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenCryptoLab(cert);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4 text-cyan-400" />
                  <span>Test in Crypto Lab</span>
                </button>
              )}
            </div>

            {isAuthenticated && cert.status !== 'REVOKED' && onRevokeClick && (
              <button
                onClick={() => {
                  onClose();
                  onRevokeClick(cert);
                }}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900/90 text-rose-300 border border-rose-800/60 text-xs font-semibold transition-all cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Revoke Certificate</span>
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

