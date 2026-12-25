import React from 'react';

export function BrandLogo({ compact = false, subtitle = 'Simulation Platform' }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm shadow-blue-600/20">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l5-5 4 3 7-8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7h4v4" />
          <circle cx="4" cy="17" r="1.4" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold tracking-tight text-slate-900">DM Sim Labs</span>
            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 border border-blue-200">
              EDU
            </span>
          </div>
          {subtitle && <p className="text-[11px] font-medium text-slate-500">{subtitle}</p>}
        </div>
      )}
    </div>
  );
}
