import React, { useState, useEffect, useRef } from 'react';
import {
  FlaskConical,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Zap,
  Binary,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { api } from '../api';

export default function CryptoLab({ preloadedCert, certificates = [] }) {
  const [selectedCertId, setSelectedCertId] = useState(preloadedCert?.certificate_id || '');
  const [certList, setCertList] = useState(certificates);
  const [originalCert, setOriginalCert] = useState(preloadedCert || null);
    const [tamperedData, setTamperedData] = useState(() => {
      if (preloadedCert) {
        return {
          patient_name: preloadedCert.patient_name || '',
          patient_id: preloadedCert.patient_id || '',
          age: preloadedCert.age ?? '',
          vaccine_name: preloadedCert.vaccine_name || '',
          dose_number: preloadedCert.dose_number ?? '',
          vaccination_date: preloadedCert.vaccination_date || '',
          healthcare_center: preloadedCert.healthcare_center || '',
          healthcare_professional: preloadedCert.healthcare_professional || '',
          certificate_id: preloadedCert.certificate_id,
          issuer: preloadedCert.issuer,
          issued_at: preloadedCert.issued_at,
          key_id: preloadedCert.key_id
        };
      }
      return {
        patient_name: '',
        patient_id: '',
        age: '',
        vaccine_name: '',
        dose_number: '',
        vaccination_date: '',
        healthcare_center: '',
        healthcare_professional: ''
      };
    });

    const [auditResult, setAuditResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [auditLoading, setAuditLoading] = useState(false);
    const [error, setError] = useState('');

    // Keep a ref to latest originalCert to avoid stale closures in debounced/event handlers
    const originalCertRef = useRef(originalCert);
    originalCertRef.current = originalCert;

    const runAudit = async (orig, mod) => {
      if (!orig) return;
      setAuditLoading(true);
      try {
        const res = await api.auditTamper({
          certificate_id: orig.certificate_id,
          modified_data: mod,
          signature: orig.signature,
          key_id: orig.key_id
        });
        setAuditResult(res);
        setError('');
      } catch (err) {
        console.error("Audit tamper failed:", err);
        setError(err.message || 'Cryptographic audit request failed');
      } finally {
        setAuditLoading(false);
      }
    };

    const initCertificate = (cert) => {
      if (!cert) return;
      setOriginalCert(cert);
      setSelectedCertId(cert.certificate_id);
        const initialData = {
          patient_name: cert.patient_name || '',
          patient_id: cert.patient_id || '',
          age: cert.age ?? '',
          vaccine_name: cert.vaccine_name || '',
          dose_number: cert.dose_number ?? '',
          vaccination_date: cert.vaccination_date || '',
          healthcare_center: cert.healthcare_center || '',
          healthcare_professional: cert.healthcare_professional || '',
          certificate_id: cert.certificate_id,
          issuer: cert.issuer,
          issued_at: cert.issued_at,
          key_id: cert.key_id
        };
    setTamperedData(initialData);
    runAudit(cert, initialData);
      };

      const loadCertificate = async (certId) => {
        if (!certId) return;
        setLoading(true);
        setError('');
        try {
          const res = await api.getCertificate(certId);
          if (res && res.certificate) {
            initCertificate(res.certificate);
          } else {
            setError(`Certificate ${certId} could not be retrieved.`);
          }
        } catch (err) {
          setError(err.message || 'Failed to load certificate from database');
        } finally {
          setLoading(false);
        }
      };

      // Initial data load: fetch certificate list from database and load first certificate
      useEffect(() => {
        let isMounted = true;
          async function loadInitialData() {
            setLoading(true);
            setError('');
            try {
              const res = await api.getCertificates({ limit: 50 });
              if (isMounted) {
                  const list = res.certificates || [];
                  setCertList(list);

                  if (preloadedCert) {
                    initCertificate(preloadedCert);
                  } else if (list.length > 0) {
                    const firstId = list[0].certificate_id;
                    const certRes = await api.getCertificate(firstId);
                    if (isMounted && certRes && certRes.certificate) {
                      initCertificate(certRes.certificate);
                    }
                  }
                }
              } catch (err) {
                if (isMounted) {
                  console.error("Failed to load certificates registry:", err);
                  setError(err.message || 'Failed to query certificate registry');
                }
              } finally {
                if (isMounted) {
                  setLoading(false);
                }
              }
            }

            loadInitialData();

            return () => {
              isMounted = false;
            };
          }, []);

      // Update when preloadedCert prop changes
      useEffect(() => {
        if (preloadedCert) {
          initCertificate(preloadedCert);
        }
      }, [preloadedCert]);

      // Handle typing in any field
      const handleFieldChange = (field, value) => {
        const updated = { ...tamperedData, [field]: value };
        setTamperedData(updated);
        const activeCert = originalCertRef.current || originalCert;
        if (activeCert) {
          runAudit(activeCert, updated);
        }
      };

      // Preset tampering attacks
      const handlePresetTamper = (type) => {
        const activeCert = originalCertRef.current || originalCert;
        if (!activeCert) return;

        let modified = { ...tamperedData };

        if (type === 'dose') {
          const origDose = Number(activeCert.dose_number);
          const currDose = Number(modified.dose_number);
          // Toggle to a dose different from original
          modified.dose_number = (currDose === origDose)
            ? (origDose === 2 ? 3 : 2)
            : (currDose === 2 ? 3 : 2);
        } else if (type === 'name') {
          const origName = activeCert.patient_name;
          modified.patient_name = (modified.patient_name === origName)
            ? 'Fraudulent Patient Name'
            : (modified.patient_name === 'Fraudulent Patient Name' ? 'Dr. Victor Frankenstein' : 'Fraudulent Patient Name');
        } else if (type === 'date') {
          const origDate = activeCert.vaccination_date;
          modified.vaccination_date = (modified.vaccination_date === origDate)
            ? '2026-12-31'
            : (modified.vaccination_date === '2026-12-31' ? '2027-01-01' : '2026-12-31');
        } else if (type === 'center') {
          const origCenter = activeCert.healthcare_center;
          modified.healthcare_center = (modified.healthcare_center === origCenter)
            ? 'Uncertified Black-Market Clinic'
            : (modified.healthcare_center === 'Uncertified Black-Market Clinic' ? 'Unregistered Underground BioVault' : 'Uncertified Black-Market Clinic');
        }

        setTamperedData(modified);
        runAudit(activeCert, modified);
      };

      // Reset payload to original authentic record
      const handleReset = () => {
          const activeCert = originalCertRef.current || originalCert;
          if (activeCert) {
            initCertificate(activeCert);
          }
        };

        return (
          <div className="space-y-6 max-w-6xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                  <h1 className="text-2xl font-extrabold text-white tracking-tight">
                    Interactive Cryptography & Tamper Demonstration
                  </h1>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Observe the SHA-256 Avalanche Effect and real RSA-PSS signature verification failure when modifying certificate data.
                </p>
              </div>

              {/* Certificate Target Selector */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-semibold whitespace-nowrap">Select Target:</label>
                <select
                  value={selectedCertId}
                  onChange={(e) => loadCertificate(e.target.value)}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400 cursor-pointer disabled:opacity-50"
                >
                  {certList.map((c) => (
                    <option key={c.certificate_id} value={c.certificate_id}>
                      {c.certificate_id} - {c.patient_name}
                    </option>
                  ))}
                </select>
                {loading && <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin ml-1" />}
              </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
      )}

                {/* Preset Tamper Experiment Buttons */}
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>One-Click Tampering Attacks:</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePresetTamper('dose')}
                      disabled={!originalCert || auditLoading}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Alter Dose Number
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePresetTamper('name')}
                      disabled={!originalCert || auditLoading}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Forge Patient Name
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePresetTamper('date')}
                      disabled={!originalCert || auditLoading}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Modify Administration Date
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePresetTamper('center')}
                      disabled={!originalCert || auditLoading}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                    >
                      Falsify Healthcare Center
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={!originalCert || auditLoading}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Payload</span>
                    </button>
                  </div>
                </div>

                {/* Side-by-Side Dual Editor & Live Cryptography View */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                  {/* Left: Authentic Stored Certificate */}
                  <div className="cyber-card p-5 rounded-2xl border-emerald-500/30 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                        <h3 className="text-sm font-bold text-white">1. Authentic Stored Record</h3>
                      </div>
                        <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                          ORIGINAL (SQLite)
                        </span>
                    </div>

                      {
                        originalCert?(
            <div className = "space-y-3 text-xs" >
                              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Certificate ID:</span>
                                  <span className="font-mono text-cyan-300 font-bold">{originalCert.certificate_id}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Patient Name:</span>
                                  <strong className="text-white">{originalCert.patient_name}</strong>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Citizen / Patient ID:</span>
                                  <span className="font-mono text-slate-200">{originalCert.patient_id}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Age:</span>
                                  <span className="text-slate-200">{originalCert.age} years</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Vaccine Brand:</span>
                                  <span className="text-slate-200">{originalCert.vaccine_name}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Dose Administered:</span>
                                  <span className="text-emerald-400 font-bold">Dose {originalCert.dose_number}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-800/60 pb-1">
                                  <span className="text-slate-400">Administration Date:</span>
                                  <span className="text-slate-200 font-mono">{originalCert.vaccination_date}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-400">Healthcare Facility:</span>
                                  <span className="text-slate-200 truncate max-w-[220px]" title={originalCert.healthcare_center}>
                                    {originalCert.healthcare_center}
                                  </span>
                                </div>
                              </div>

                              {/* Original Hash */}
                              <div>
                                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                                  Original SHA-256 Digest:
                                </span>
                                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-400 break-all select-all">
                                    {auditResult?.original?.sha256 || originalCert.data_hash}
                                  </div>
                                </div>

                                {/* Original RSA Signature Status */}
                                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                                    <div>
                                      <div className="text-xs font-bold text-emerald-300">RSA-PSS Signature Valid</div>
                                      <div className="text-[10px] text-slate-400">Public Key: {originalCert.key_id}</div>
                                    </div>
                                  </div>
                                  <span className="text-xs font-bold text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                    PASS
                                  </span>
                                </div>
                              </div>
                              ) : (
                              <div className="p-12 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
                                <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                                <span>Loading authentic certificate from database...</span>
                              </div>
          )}
                            </div>

        {/* Right: Interactive Tamper Playground */ }
        <div className = "cyber-card p-5 rounded-2xl border-rose-500/30 space-y-4" >
                            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                              <div className="flex items-center gap-2">
                                <span className={`w-2.5 h-2.5 rounded-full ${auditResult?.comparison?.hashes_match ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`}></span>
                                <h3 className="text-sm font-bold text-white">2. Tampered Payload (Live Editor)</h3>
                              </div>
              auditResult
                ? (auditResult.comparison?.hashes_match
                              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                              : 'text-rose-400 bg-rose-500/10 border-rose-500/30 font-bold')
                              : 'text-slate-400 bg-slate-800 border-slate-700'
            }`}>
                              {auditResult
                                ? (auditResult.comparison?.hashes_match
                                  ? 'UNMODIFIED'
                                  : `${auditResult.comparison?.tampered_fields_count ?? 0} FIELD(S) ALTERED`)
                                : (loading ? 'LOADING...' : 'READY')}
                            </span>
          </div>

                  <div className="space-y-3 text-xs">

                    {/* Editable Fields */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                          Patient Legal Name
                        </label>
                        <input
                          type="text"
                          value={tamperedData.patient_name || ''}
                          onChange={(e) => handleFieldChange('patient_name', e.target.value)}
                          placeholder="Patient Name"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                          Dose Number
                        </label>
                        <input
                          type="number"
                          value={tamperedData.dose_number ?? ''}
                          onChange={(e) => handleFieldChange('dose_number', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                          placeholder="Dose Number"
                          min="1"
                          max="10"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                          Vaccine Brand / Formulation
                        </label>
                        <input
                          type="text"
                          value={tamperedData.vaccine_name || ''}
                          onChange={(e) => handleFieldChange('vaccine_name', e.target.value)}
                          placeholder="Vaccine Brand"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                          Administration Date
                        </label>
                        <input
                          type="date"
                          value={tamperedData.vaccination_date || ''}
                          onChange={(e) => handleFieldChange('vaccination_date', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                        Healthcare Center / Administration Site
                      </label>
                      <input
                        type="text"
                        value={tamperedData.healthcare_center || ''}
                        onChange={(e) => handleFieldChange('healthcare_center', e.target.value)}
                        placeholder="Healthcare Center"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    {/* Recalculated Hash */}
                    <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Recalculated SHA-256 Digest:
                </span>
                {auditResult && (
                  <span className={`text-[10px] font-mono font-bold ${
                    auditResult.comparison?.hashes_match ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {auditResult.comparison?.hashes_match ? 'MATCHES ORIGINAL' : 'DIGEST DIVERGED'}
                  </span>
                )}
              </div>
              <div className={`p-2.5 rounded-xl bg-slate-950 border font-mono text-[11px] break-all select-all ${
                auditResult?.comparison?.hashes_match
                  ? 'border-slate-800 text-emerald-400'
                  : 'border-rose-500/40 text-rose-400 bg-rose-950/20'
              }`}>
                {auditResult?.modified?.sha256 || (auditLoading ? 'Calculating SHA-256...' : originalCert?.data_hash || 'Calculating...')}
              </div>
            </div>

                    {/* Tampered Signature Verification Result */}
              auditResult
                ? (auditResult.modified?.signature_valid
                    ? 'bg-emerald-950/20 border-emerald-500/30'
                    : 'bg-rose-950/30 border-rose-500/40 cyber-glow-danger')
                    : 'bg-slate-900/40 border-slate-800'
            }`}>
                    <div className="flex items-center gap-2">
                      {auditResult?.modified?.signature_valid ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : (
                  <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                      )}
                      <div>
                          <div className={`text-xs font-bold ${auditResult?.modified?.signature_valid ? 'text-emerald-300' : 'text-rose-300'
                            }`}>
                            {auditResult?.modified?.signature_valid
                              ? 'RSA-PSS Signature Valid'
                              : 'RSA-PSS Verification FAILS'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {auditResult?.modified?.status_message || (auditLoading ? 'Verifying with public key...' : '')}
                          </div>
                        </div>
                      </div>
                        <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${auditResult?.modified?.signature_valid
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                            : 'text-rose-400 bg-rose-500/10 border-rose-500/30'
                          }`}>
                          {auditResult?.modified?.signature_valid ? 'PASS' : 'FAIL'}
                        </span>
                    </div>

                  </div>
                </div>

              </div>

      {/* Cryptographic Science & Avalanche Effect Breakdown */}
                {auditResult && !auditResult.comparison?.hashes_match && (
                  <div className="cyber-card p-6 rounded-2xl border-cyan-500/30 space-y-4 animate-in fade-in">
                    <div className="flex items-center gap-2.5 text-cyan-400 font-bold text-sm">
                      <Binary className="w-5 h-5" />
                      <span>The Cryptographic Avalanche Effect & Non-Repudiation</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                      <div className="text-slate-400 font-mono text-[11px]">
                        Altered Attributes Detected ({auditResult.comparison.tampered_fields_count}):
                      </div>
                      <div className="flex flex-wrap gap-2">
                          {
                            auditResult.comparison.tampered_fields?.map((diff, i) => (
                              <span key={i} className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 text-xs">
                                <strong>{diff.field}:</strong> "{diff.original}" &rarr; <span className="font-bold underline text-white">{diff.modified}</span>
                              </span>
                            ))
                          }
            </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {auditResult.comparison.explanation}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1.5">
                        <strong className="text-white block">Why couldn't an attacker update the signature?</strong>
                        <p className="text-slate-400 leading-relaxed text-[11px]">
                          Generating a valid RSA-PSS digital signature requires the mathematical RSA-2048 private key exponent <span className="font-mono text-cyan-300">d</span>, which is strictly guarded inside the backend security vault and never exposed to the client or browser.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1.5">
                        <strong className="text-white block">Why RSA-PSS instead of PKCS#1 v1.5?</strong>
                        <p className="text-slate-400 leading-relaxed text-[11px]">
                          RSA-PSS (Probabilistic Signature Scheme) includes random salt padding and Mask Generation Function (MGF1). This guarantees resistance against Bleichenbacher padding oracle attacks and prevents signature malleability.
                        </p>
                      </div>
                    </div>

                  </div>
                )}

              </div>
            );
}
