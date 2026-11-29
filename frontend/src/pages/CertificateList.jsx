import React, { useState, useEffect } from 'react';
import {
  Search,
  Download,
  ShieldAlert,
  FlaskConical,
  RefreshCw,
  PlusCircle,
  Eye
} from 'lucide-react';
import { api } from '../api';
import CertificateBadge from '../components/CertificateBadge';
import CertificateDetailModal from '../components/CertificateDetailModal';
import RevokeModal from '../components/RevokeModal';
import { useAuth } from '../context/AuthContext';

export default function CertificateList({ setActivePage, setSelectedCertForCryptoLab }) {
  const { isAuthenticated } = useAuth();

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState('');

  // Modals state
  const [inspectCert, setInspectCert] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);

  const fetchCertificates = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getCertificates({
        search: searchTerm,
        status: statusFilter === 'ALL' ? '' : statusFilter
      });
      setCertificates(res.certificates || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCertificates();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Certificate Registry</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              {certificates.length} Records
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Search, inspect cryptographic signatures, download PDF certificates, and manage revocation status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActivePage('issue')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/20 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Issue New Certificate</span>
          </button>
          <button
            onClick={fetchCertificates}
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

      {/* Filter and Search Bar */}
      <div className="cyber-card p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Search input */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search patient, ID, certificate, vaccine..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </form>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 self-start md:self-auto text-xs">
          {['ALL', 'VALID', 'REVOKED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

      </div>

      {/* Table of Certificates */}
      <div className="cyber-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b1322] border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Certificate ID</th>
                <th className="py-3 px-4">Patient Details</th>
                <th className="py-3 px-4">Vaccine & Dose</th>
                <th className="py-3 px-4">Date Administered</th>
                <th className="py-3 px-4">Cryptographic Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-cyan-400" />
                    <span>Querying cryptographic immunization registry...</span>
                  </td>
                </tr>
              ) : certificates.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    No certificates found matching your criteria.
                  </td>
                </tr>
              ) : (
                certificates.map((cert) => (
                  <tr key={cert.certificate_id} className="hover:bg-slate-900/40 transition-colors">
                    
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                      {cert.certificate_id}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{cert.patient_name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">ID: {cert.patient_id} ({cert.age}y)</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-slate-300 font-medium">{cert.vaccine_name}</div>
                      <div className="text-[11px] text-cyan-300">Dose {cert.dose_number}</div>
                    </td>

                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {cert.vaccination_date}
                    </td>

                    <td className="py-3 px-4">
                      <CertificateBadge status={cert.status} size="sm" />
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* View modal button */}
                        <button
                          onClick={() => setInspectCert(cert)}
                          title="Inspect Details & QR"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Download PDF button */}
                        <a
                          href={api.getPdfUrl(cert.certificate_id)}
                          target="_blank"
                          rel="noreferrer"
                          download
                          title="Download PDF Certificate"
                          className="p-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 text-cyan-400 border border-cyan-800/60 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </a>

                        {/* Test in Crypto Lab button */}
                        <button
                          onClick={() => {
                            if (setSelectedCertForCryptoLab) {
                              setSelectedCertForCryptoLab(cert);
                            }
                            setActivePage('cryptolab');
                          }}
                          title="Test in Cryptography Playground"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 transition-colors cursor-pointer"
                        >
                          <FlaskConical className="w-4 h-4" />
                        </button>

                        {/* Revoke button (for admins) */}
                        {cert.status !== 'REVOKED' && (
                          <button
                            onClick={() => {
                              if (!isAuthenticated) {
                                setActivePage('login');
                              } else {
                                setRevokeTarget(cert);
                              }
                            }}
                            title="Revoke Certificate"
                            className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400 border border-rose-800/40 transition-colors cursor-pointer"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Certificate Detail Inspection Modal */}
      <CertificateDetailModal
        cert={inspectCert}
        isOpen={!!inspectCert}
        onClose={() => setInspectCert(null)}
        onRevokeClick={(c) => {
          setInspectCert(null);
          setRevokeTarget(c);
        }}
        onOpenCryptoLab={(c) => {
          if (setSelectedCertForCryptoLab) {
            setSelectedCertForCryptoLab(c);
          }
          setActivePage('cryptolab');
        }}
      />

      {/* Revocation Confirmation Modal */}
      <RevokeModal
        cert={revokeTarget}
        isOpen={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onSuccess={() => {
          fetchCertificates();
        }}
      />

    </div>
  );
}

