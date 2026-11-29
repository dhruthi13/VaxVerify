import React from 'react';
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

export default function CertificateBadge({ status, size = 'md' }) {
  const isLarge = size === 'lg';
  const isSmall = size === 'sm';

  const baseClasses = isLarge
    ? 'px-4 py-1.5 text-sm gap-2'
    : isSmall
    ? 'px-2 py-0.5 text-xs gap-1'
    : 'px-2.5 py-1 text-xs gap-1.5';

  switch (status?.toUpperCase()) {
    case 'VALID':
      return (
        <span className={`inline-flex items-center font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.2)] ${baseClasses}`}>
          <ShieldCheck className={isLarge ? "w-4 h-4" : "w-3.5 h-3.5"} />
          <span>AUTHENTIC & VALID</span>
        </span>
      );
    case 'REVOKED':
      return (
        <span className={`inline-flex items-center font-semibold rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.2)] ${baseClasses}`}>
          <ShieldAlert className={isLarge ? "w-4 h-4" : "w-3.5 h-3.5"} />
          <span>REVOKED</span>
        </span>
      );
    case 'INVALID':
      return (
        <span className={`inline-flex items-center font-semibold rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.2)] ${baseClasses}`}>
          <ShieldX className={isLarge ? "w-4 h-4" : "w-3.5 h-3.5"} />
          <span>INVALID / FORGED</span>
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center font-medium rounded-full bg-slate-800 text-slate-300 border border-slate-700 ${baseClasses}`}>
          <span>{status || 'UNKNOWN'}</span>
        </span>
      );
  }
}

