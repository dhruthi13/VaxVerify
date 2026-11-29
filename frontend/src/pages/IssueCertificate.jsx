import React, { useState } from 'react';
import {
  PlusCircle,
  FileCheck2,
  Lock,
  Download,
  QrCode,
  FlaskConical,
  CheckCircle2,
  AlertCircle,
  Shield,
  Sparkles,
  KeyRound
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import CertificateBadge from '../components/CertificateBadge';

const POPULAR_VACCINES = [
  'Pfizer-BioNTech Comirnaty BNT162b2',
  'Moderna Spikevax mRNA-1273',
  'Novavax Nuvaxovid NVX-CoV2373',
  'AstraZeneca Vaxzevria ChAdOx1-S',
  'Johnson & Johnson Janssen JNJ-78436735'
];

export default function IssueCertificate({ setActivePage, setSelectedCertForCryptoLab }) {
  const { isAuthenticated } = useAuth();

  const [formData, setFormData] = useState(() => ({
    patient_name: '',
    patient_id: '',
    age: '',
    vaccine_name: POPULAR_VACCINES[0],
    dose_number: '1',
    vaccination_date: new Date().toISOString().slice(0, 10),
    healthcare_center: 'Metro Memorial Immunization Center, NY',
    healthcare_professional: 'Dr. Sarah Jenkins, MD'
  }));

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [issuedResult, setIssuedResult] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setActivePage('login');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.issueCertificate({
        ...formData,
        age: parseInt(formData.age, 10),
        dose_number: parseInt(formData.dose_number, 10)
      });
      setIssuedResult(res);
    } catch (err) {
      setError(err.message || 'Failed to issue cryptographic certificate');
    } finally {
      setLoading(false);
    }
  };

  const fillSampleData = () => {
    const randomId = Math.floor(100000 + Math.random() * 900000);
    setFormData({
      patient_name: 'Dr. Elena Rostova',
      patient_id: `ID-${randomId}`,
      age: '38',
      vaccine_name: POPULAR_VACCINES[1],
      dose_number: '2',
      vaccination_date: new Date().toISOString().slice(0, 10),
      healthcare_center: 'Saint Luke International BioVault',
      healthcare_professional: 'Dr. Marcus Sterling, MD'
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400 mb-4 shadow-xl">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
          Issuing cryptographically signed vaccination certificates requires access to the National RSA-2048 private signing vault.
        </p>
        <button
          onClick={() => setActivePage('login')}
          className="mt-6 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-lg shadow-cyan-500/20 cursor-pointer"
        >
          Sign in to Admin Portal &rarr;
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Issue Vaccination Certificate</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              RSA-PSS Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Authorize patient immunization record and digitally seal with RSA-2048 / SHA-256.
          </p>
        </div>

        <button
          onClick={fillSampleData}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Autofill Sample Data</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Form on Left, Cryptographic Preview or Success on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Issuance Form */}
        <div className="lg:col-span-7 cyber-card p-6 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              <span>Patient Identification</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Full Legal Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  name="patient_name"
                  value={formData.patient_name}
                  onChange={handleChange}
                  placeholder="e.g. Eleanor Vance"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Patient / Citizen ID <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  name="patient_id"
                  value={formData.patient_id}
                  onChange={handleChange}
                  placeholder="e.g. P-849201"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Age <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  placeholder="e.g. 34"
                  min="0"
                  max="125"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Dose Number <span className="text-rose-400">*</span>
                </label>
                <select
                  name="dose_number"
                  value={formData.dose_number}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  <option value="1">Dose 1 (Primary)</option>
                  <option value="2">Dose 2 (Completed Series)</option>
                  <option value="3">Dose 3 (Booster 1)</option>
                  <option value="4">Dose 4 (Booster 2)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4" />
              <span>Vaccination Administration Details</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Vaccine Name / Brand <span className="text-rose-400">*</span>
              </label>
              <select
                name="vaccine_name"
                value={formData.vaccine_name}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                {POPULAR_VACCINES.map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Vaccination Date <span className="text-rose-400">*</span>
                </label>
                <input
                  type="date"
                  name="vaccination_date"
                  value={formData.vaccination_date}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Medical Professional <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  name="healthcare_professional"
                  value={formData.healthcare_professional}
                  onChange={handleChange}
                  placeholder="e.g. Dr. Sarah Jenkins, MD"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Healthcare Center / Facility <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="healthcare_center"
                value={formData.healthcare_center}
                onChange={handleChange}
                placeholder="e.g. Metro Memorial Immunization Center, NY"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sealed with RSA-2048 private key</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span>Signing Cryptographically...</span>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>Issue & Sign Certificate</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

        {/* Right Column: Issued Certificate Card or Pipeline Preview */}
        <div className="lg:col-span-5 space-y-4">
          
          {issuedResult ? (
            <div className="cyber-card p-6 rounded-2xl border-emerald-500/40 cyber-glow-success animate-in fade-in space-y-4">
              
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Certificate Sealed & Saved</h3>
                    <p className="text-[11px] text-emerald-400 font-mono">{issuedResult.certificate.certificate_id}</p>
                  </div>
                </div>
                <CertificateBadge status="VALID" size="sm" />
              </div>

              {/* QR and Summary */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="w-24 h-24 bg-white p-1 rounded-lg shrink-0">
                  <img
                    src={api.getQrUrl(issuedResult.certificate.certificate_id)}
                    alt="QR Code"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-slate-200">{issuedResult.certificate.patient_name}</div>
                  <div className="text-slate-400">{issuedResult.certificate.vaccine_name}</div>
                  <div className="text-cyan-300 font-semibold">Dose {issuedResult.certificate.dose_number}</div>
                  <div className="text-[10px] text-slate-500 font-mono">Issued: {issuedResult.certificate.vaccination_date}</div>
                </div>
              </div>

              {/* SHA-256 Digest */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  SHA-256 Digest:
                </span>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-cyan-300 break-all">
                  {issuedResult.certificate.data_hash}
                </div>
              </div>

              {/* RSA-PSS Signature */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  RSA-PSS Digital Signature (Base64):
                </span>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400 break-all max-h-16 overflow-y-auto">
                  {issuedResult.certificate.signature}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col gap-2">
                <a
                  href={api.getPdfUrl(issuedResult.certificate.certificate_id)}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Official PDF Certificate</span>
                </a>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (setSelectedCertForCryptoLab) {
                        setSelectedCertForCryptoLab(issuedResult.certificate);
                      }
                      setActivePage('cryptolab');
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Audit in Lab</span>
                  </button>

                  <button
                    onClick={() => setActivePage('verify')}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Verify QR</span>
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="cyber-card p-6 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <Shield className="w-4 h-4" />
                <span>Cryptographic Issuance Pipeline</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                When you click "Issue & Sign Certificate", the backend executes four cryptographic steps:
              </p>

              <ol className="space-y-3 text-xs text-slate-300">
                <li className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                  <div>
                    <strong className="text-white block">Canonical JSON Serialization</strong>
                    <span className="text-slate-400 text-[11px]">Normalizes all 12 certificate fields with deterministic alphabetical sorting.</span>
                  </div>
                </li>

                <li className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                  <div>
                    <strong className="text-white block">SHA-256 Digest Computation</strong>
                    <span className="text-slate-400 text-[11px]">Produces a fixed 256-bit cryptographic hash representing exact content.</span>
                  </div>
                </li>

                <li className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                  <div>
                    <strong className="text-white block">RSA-2048 / RSA-PSS Signing</strong>
                    <span className="text-slate-400 text-[11px]">Signs the hash using the private key with PSS padding (MGF1 / SHA-256).</span>
                  </div>
                </li>

                <li className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">4</span>
                  <div>
                    <strong className="text-white block">ReportLab PDF & QR Generation</strong>
                    <span className="text-slate-400 text-[11px]">Renders official verifiable PDF certificate and privacy-preserving QR code.</span>
                  </div>
                </li>
              </ol>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}

