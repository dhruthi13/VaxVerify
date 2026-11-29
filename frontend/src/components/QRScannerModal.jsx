import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Upload, X, AlertCircle, RefreshCw } from 'lucide-react';

export default function QRScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [activeTab, setActiveTab] = useState('camera'); // 'camera' | 'file'
  const [errorMsg, setErrorMsg] = useState('');
  const [cameraStarted, setCameraStarted] = useState(false);
  const [isScanningFile, setIsScanningFile] = useState(false);
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        console.warn("Camera stop error:", e);
      }
    }
    setCameraStarted(false);
  };

  const startCamera = async () => {
    setErrorMsg('');
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop().catch(() => {});
      }

      const html5QrCode = new Html5Qrcode("interactive-qr-reader");
      scannerRef.current = html5QrCode;

      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setErrorMsg('No camera device detected on this system. Please use the Upload QR Image option.');
        return;
      }

      const cameraId = cameras[0].id;

      await html5QrCode.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          stopCamera();
          onScanSuccess(decodedText);
          onClose();
        },
        () => {
          // Ignore scanning frame errors
        }
      );
      setCameraStarted(true);
    } catch (err) {
      console.warn("Camera start failed:", err);
      setErrorMsg(err.message || 'Unable to access camera. Please check permissions or upload a QR image.');
      setCameraStarted(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setIsScanningFile(true);

    try {
      const html5QrCode = new Html5Qrcode("file-qr-reader-temp");
      const decodedText = await html5QrCode.scanFile(file, true);
      html5QrCode.clear();
      setIsScanningFile(false);
      onScanSuccess(decodedText);
      onClose();
    } catch (err) {
      console.error("File scan failed:", err);
      setIsScanningFile(false);
      setErrorMsg('No valid QR code detected in this image. Please upload a clear photo or screenshot of the certificate QR code.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0f172a] border border-cyan-500/20 shadow-2xl shadow-cyan-950/50 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#131d2e]/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">QR Code Optical Scanner</h3>
              <p className="text-xs text-slate-400">Scan digital certificate via camera or image upload</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-800 px-6 pt-3 gap-4">
          <button
            onClick={() => setActiveTab('camera')}
            className={`flex items-center gap-2 pb-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'camera'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Live Camera</span>
          </button>
          <button
            onClick={() => setActiveTab('file')}
            className={`flex items-center gap-2 pb-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'file'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload QR Image</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'camera' ? (
            <div>
              <div
                id="interactive-qr-reader"
                className="w-full h-64 rounded-xl overflow-hidden bg-black/60 border border-slate-800 relative flex items-center justify-center"
              >
                {!cameraStarted && !errorMsg && (
                  <div className="flex flex-col items-center gap-2 text-slate-400 text-xs">
                    <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                    <span>Requesting camera access...</span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-center text-xs text-slate-400">
                Point your camera steadily at the VaxVerify certificate QR code.
              </p>
            </div>
          ) : (
            <div>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-56 rounded-xl border-2 border-dashed border-slate-700 hover:border-cyan-500/50 bg-slate-900/40 hover:bg-slate-900/80 transition-all flex flex-col items-center justify-center p-6 cursor-pointer text-center group"
              >
                <div className="p-3 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 group-hover:scale-110 transition-transform mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-slate-200">
                  {isScanningFile ? 'Scanning cryptographic payload...' : 'Click to select or drop QR code image'}
                </h4>
                <p className="text-xs text-slate-400 mt-1">Supports PNG, JPG, JPEG, WebP</p>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Hidden element for file scanning */}
              <div id="file-qr-reader-temp" className="hidden"></div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-500">
          <span>Cryptographic Engine: SHA-256 + RSA-PSS</span>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-xs text-slate-400 hover:text-white"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
}

