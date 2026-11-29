import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import IssueCertificate from './pages/IssueCertificate';
import VerifyCertificate from './pages/VerifyCertificate';
import CryptoLab from './pages/CryptoLab';
import CertificateList from './pages/CertificateList';
import VerificationHistory from './pages/VerificationHistory';
import KeyManagement from './pages/KeyManagement';
import Login from './pages/Login';
import CertificateDetailModal from './components/CertificateDetailModal';
import RevokeModal from './components/RevokeModal';
import { api } from './api';

function AppContent() {
  const [directVerifyId, setDirectVerifyId] = useState(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('id') || '';
    }
    return '';
  });
  const [activePage, setActivePage] = useState(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('id')) return 'verify';
    }
    return 'dashboard';
  });
  const [selectedCertForLab, setSelectedCertForLab] = useState(null);
  const [activeKey, setActiveKey] = useState(null);

  // Modals
  const [inspectCert, setInspectCert] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchActiveKey() {
      try {
        const res = await api.getKeys();
        const current = res.keys?.find(k => k.key_id === res.active_key_id) || res.keys?.[0];
        if (current && isMounted) setActiveKey(current);
      } catch (e) {
        console.warn("Could not fetch active key:", e);
      }
    }
    fetchActiveKey();

    return () => {
      isMounted = false;
    };
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard
            setActivePage={setActivePage}
            setSelectedCertForModal={(cert) => setInspectCert(cert)}
            setSelectedCertForCryptoLab={(cert) => {
              setSelectedCertForLab(cert);
              setActivePage('cryptolab');
            }}
          />
        );
      case 'issue':
        return (
          <IssueCertificate
            setActivePage={setActivePage}
            setSelectedCertForCryptoLab={(cert) => {
              setSelectedCertForLab(cert);
              setActivePage('cryptolab');
            }}
          />
        );
      case 'verify':
        return (
          <VerifyCertificate
            initialCertId={directVerifyId}
            setActivePage={setActivePage}
            setSelectedCertForCryptoLab={(cert) => {
              setSelectedCertForLab(cert);
              setActivePage('cryptolab');
            }}
          />
        );
      case 'cryptolab':
        return (
          <CryptoLab
            preloadedCert={selectedCertForLab}
          />
        );
      case 'certificates':
        return (
          <CertificateList
            setActivePage={setActivePage}
            setSelectedCertForCryptoLab={(cert) => {
              setSelectedCertForLab(cert);
              setActivePage('cryptolab');
            }}
          />
        );
      case 'history':
        return (
          <VerificationHistory
            setActivePage={setActivePage}
            setDirectVerifyId={(id) => {
              setDirectVerifyId(id);
              setActivePage('verify');
            }}
          />
        );
      case 'keys':
        return (
          <KeyManagement
            setActivePage={setActivePage}
          />
        );
      case 'login':
        return (
          <Login
            setActivePage={setActivePage}
          />
        );
      default:
        return <Dashboard setActivePage={setActivePage} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#090e17] text-slate-100 flex flex-col font-sans">
      
      {/* Top Navigation */}
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        activeKey={activeKey}
      />

      {/* Main Body */}
      <div className="flex-1 flex">
        {/* Sidebar for Desktop */}
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
        />

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {renderPage()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden sticky bottom-0 z-40 bg-[#0b1322]/95 backdrop-blur-lg border-t border-slate-800 px-3 py-2 flex items-center justify-around text-[10px]">
        {[
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'verify', label: 'Verify' },
          { id: 'issue', label: 'Issue' },
          { id: 'cryptolab', label: 'Lab' },
          { id: 'certificates', label: 'Registry' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActivePage(item.id)}
            className={`flex flex-col items-center py-1 px-2 rounded-lg font-medium transition-colors ${
              activePage === item.id ? 'text-cyan-400 font-bold' : 'text-slate-400'
            }`}
          >
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Global Modals */}
      <CertificateDetailModal
        cert={inspectCert}
        isOpen={!!inspectCert}
        onClose={() => setInspectCert(null)}
        onRevokeClick={(c) => {
          setInspectCert(null);
          setRevokeTarget(c);
        }}
        onOpenCryptoLab={(c) => {
          setSelectedCertForLab(c);
          setActivePage('cryptolab');
        }}
      />

      <RevokeModal
        cert={revokeTarget}
        isOpen={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onSuccess={() => {
          setRevokeTarget(null);
        }}
      />

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
