import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Camera,
  Upload,
  Search,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Download,
  FlaskConical,
  RefreshCw,
  CheckCircle2,
  KeyRound
} from 'lucide-react';
import { api } from '../api';
import QRScannerModal from '../components/QRScannerModal';
import CertificateBadge from '../components/CertificateBadge';

export default function VerifyCertificate({ initialCertId = '', setActivePage, setSelectedCertForCryptoLab }) {
  const [certInput, setCertInput] = useState(initialCertId);
  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const performVerification = async (payload) => {
    setLoading(true);
    setErrorMsg('');
    setVerificationResult(null);

    try {
      const res = await api.verify(payload);
      setVerificationResult(res);

      if (res.result === 'VALID') {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 }
        });
      }
    } catch (err) {
      if (err.data) {
        setVerificationResult(err.data);
      } else {
        setErrorMsg(err.message || 'Verification service unreachable');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId) {
      performVerification({ certificate_id: initialCertId, method: 'DIRECT_LINK' });
    }
  }, [initialCertId]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!certInput.trim()) return;
    performVerification({ certificate_id: certInput.trim(), method: 'MANUAL_ID' });
  };

  const handleQRScanned = (decodedText) => {
    setCertInput(decodedText);
    performVerification({ qr_payload: decodedText, method: 'CAMERA_QR' });
  };

  const triggerTestScenario = (type) => {
    if (type === 'valid') {
      setCertInput('VAX-2026-A0019');
      performVerification({ certificate_id: 'VAX-2026-A0019', method: 'PRESET_TEST' });
    } else if (type === 'revoked') {
      setCertInput('VAX-2026-A0069');
      performVerification({ certificate_id: 'VAX-2026-A0069', method: 'PRESET_TEST' });
    } else if (type === 'forged') {
      setCertInput('VAX-FORGED-99999');
      performVerification({ certificate_id: 'VAX-FORGED-99999', method: 'PRESET_TEST' });
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Cryptographic Authentication Terminal</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Verify Immunization Certificate
        </h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          Authenticate public QR codes, recalculate SHA-256 hashes, and verify 2048-bit RSA-PSS digital signatures in real-time.
        </p>
      </div>

      {/* Verification Input Hub */}
      <div className="cyber-card p-6 rounded-2xl space-y-4">
        
        {/* Top Scan Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center justify-center gap-3 p-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/25 transition-all cursor-pointer group"
          >
            <Camera className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <div>Scan QR with Camera</div>
              <div className="text-[10px] text-cyan-200 font-normal">Use live device webcam or mobile camera</div>
            </div>
          </button>

          <button
            onClick={() => setIsScannerOpen(true)}
            className="flex items-center justify-center gap-3 p-4 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-bold text-xs transition-all cursor-pointer group"
          >
            <Upload className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <div>Upload QR Image File</div>
              <div className="text-[10px] text-slate-400 font-normal">PNG, JPG or Screenshot upload</div>
            </div>
          </button>
        </div>

        {/* Divider */}
        <div className="relative flex items-center justify-center my-2">
          <div className="w-full border-t border-slate-800"></div>
          <span className="absolute px-3 bg-[#131d2e] text-[11px] font-semibold text-slate-500 uppercase">
            Or Enter Certificate Identifier
          </span>
        </div>

        {/* Manual ID Input Form */}
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={certInput}
              onChange={(e) => setCertInput(e.target.value)}
              placeholder="e.g. VAX-2026-A0019 or paste scanned QR token"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !certInput.trim()}
            className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-600/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <span>Verify Now</span>
            )}
          </button>
        </form>

        {/* Quick Test Scenario Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
          <span className="text-slate-500 text-[11px] font-semibold">Instant Test Presets:</span>
          <button
            type="button"
            onClick={() => triggerTestScenario('valid')}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium transition-colors cursor-pointer"
          >
            Valid Certificate (Eleanor Vance)
          </button>
          <button
            type="button"
            onClick={() => triggerTestScenario('revoked')}
            className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-medium transition-colors cursor-pointer"
          >
            Revoked Batch (Gabriel Rossi)
          </button>
          <button
            type="button"
            onClick={() => triggerTestScenario('forged')}
            className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[11px] font-medium transition-colors cursor-pointer"
          >
            Forged / Invalid Identifier
          </button>
        </div>

      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Verification Result Card */}
      {verificationResult && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Main Result Banner */}
          {verificationResult.result === 'VALID' && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/40 cyber-glow-success space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-500/20">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-white">AUTHENTIC CERTIFICATE VERIFIED</h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        TRUSTED
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300/90 mt-0.5">
                      RSA-PSS 2048-bit digital signature is cryptographically valid. Zero tampering detected.
                    </p>
                  </div>
                </div>
                <CertificateBadge status="VALID" size="lg" />
              </div>

              {/* Patient and Vaccine Verified Details */}
              {verificationResult.certificate && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2">
                    <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block">
                      Patient Identity Verified
                    </span>
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">Full Name:</span>
                      <span className="font-bold text-slate-100">{verificationResult.certificate.patient_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">Citizen ID:</span>
                      <span className="font-mono text-cyan-300">{verificationResult.certificate.patient_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Age:</span>
                      <span className="text-slate-200">{verificationResult.certificate.age} years</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-2">
                    <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block">
                      Immunization Data
                    </span>
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">Vaccine Brand:</span>
                      <span className="font-bold text-slate-100">{verificationResult.certificate.vaccine_name}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">Dose Administered:</span>
                      <span className="font-bold text-emerald-400">Dose {verificationResult.certificate.dose_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Date Administered:</span>
                      <span className="text-slate-200">{verificationResult.certificate.vaccination_date}</span>
                    </div>
                  </div>

                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={api.getPdfUrl(verificationResult.certificate_id)}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/20 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Verified PDF</span>
                </a>

                <button
                  onClick={() => {
                    if (setSelectedCertForCryptoLab && verificationResult.certificate) {
                      setSelectedCertForCryptoLab(verificationResult.certificate);
                    }
                    setActivePage('cryptolab');
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
                >
                  <FlaskConical className="w-4 h-4 text-cyan-400" />
                  <span>Test in Tamper Lab</span>
                </button>
              </div>

            </div>
          )}

          {/* Revoked Result Banner */}
          {verificationResult.result === 'REVOKED' && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-950/60 to-slate-900 border border-amber-500/40 cyber-glow-warning space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-amber-500/20">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-white">CERTIFICATE HAS BEEN REVOKED</h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        REVOKED STATUS
                      </span>
                    </div>
                    <p className="text-xs text-amber-300/90 mt-0.5">
                      This certificate carries a valid RSA signature, but has been invalidated by health authorities.
                    </p>
                  </div>
                </div>
                <CertificateBadge status="REVOKED" size="lg" />
              </div>

              {/* Revocation Details Box */}
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs space-y-1.5">
                <div className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">
                  Official Revocation Reason:
                </div>
                <p className="text-slate-100 font-medium">
                  {verificationResult.revocation?.reason || 'Certificate revoked by health authority'}
                </p>
                <div className="text-[11px] text-amber-400/80 font-mono pt-1">
                  Revoked on: {verificationResult.revocation?.revoked_at || 'Recorded'} by {verificationResult.revocation?.revoked_by || 'Admin'}
                </div>
              </div>

              {verificationResult.certificate && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 space-y-1">
                  <div>Originally issued to: <span className="text-slate-200 font-semibold">{verificationResult.certificate.patient_name}</span> ({verificationResult.certificate.patient_id})</div>
                  <div>Vaccine: <span className="text-slate-200">{verificationResult.certificate.vaccine_name} (Dose {verificationResult.certificate.dose_number})</span></div>
                  <div>Administration Date: <span className="text-slate-200">{verificationResult.certificate.vaccination_date}</span></div>
                </div>
              )}
            </div>
          )}

          {/* Invalid / Forged Result Banner */}
          {verificationResult.result === 'INVALID' && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-950/60 to-slate-900 border border-rose-500/40 cyber-glow-danger space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-rose-500/20">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                    <ShieldX className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-white">FAILED CRYPTOGRAPHIC VERIFICATION</h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                        INVALID / FORGED
                      </span>
                    </div>
                    <p className="text-xs text-rose-300/90 mt-0.5">
                      {verificationResult.message || 'Signature mismatch or unregistered certificate identifier.'}
                    </p>
                  </div>
                </div>
                <CertificateBadge status="INVALID" size="lg" />
              </div>

              <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/20 text-xs text-rose-200/90 space-y-1.5 leading-relaxed">
                <div className="font-bold uppercase tracking-wider text-[11px] text-rose-400">
                  Security Warning
                </div>
                <p>
                  Do not accept this certificate. The mathematical RSA-PSS signature verification has failed or this ID does not exist in the national trust registry. This certificate may have been modified or generated outside authorized channels.
                </p>
              </div>
            </div>
          )}

          {/* Cryptographic Audit Breakdown Panel */}
          {verificationResult.crypto_audit && (
            <div className="cyber-card p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <KeyRound className="w-4 h-4 text-cyan-400" />
                  <span>Cryptographic Verification Audit Trail</span>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  {verificationResult.crypto_audit.algorithm || 'RSA-2048 / RSA-PSS / SHA-256'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Hash verification */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">SHA-256 Integrity:</span>
                    <span className="flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Digest Matches
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-cyan-300 p-2 bg-slate-950 rounded-lg break-all">
                    {verificationResult.crypto_audit.recalculated_hash}
                  </div>
                </div>

                {/* Signature verification */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-semibold">RSA-PSS Signature:</span>
                    <span className="flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mathematically Valid
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 space-y-1">
                    <div>Key ID: <span className="font-mono text-cyan-300">{verificationResult.crypto_audit.key_id}</span></div>
                    <div className="text-[10px] font-mono text-slate-400 truncate" title={verificationResult.crypto_audit.fingerprint}>
                      FP: {verificationResult.crypto_audit.fingerprint}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* Optical QR Scanner Modal */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleQRScanned}
      />

    </div>
  );
}

