import React from 'react';

const STATUS_MAP = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  graded: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'on track': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  added: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  paused: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'pending review': 'bg-amber-50 text-amber-700 border-amber-200',
  'near cap': 'bg-amber-50 text-amber-700 border-amber-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  'needs review': 'bg-amber-50 text-amber-700 border-amber-200',
  'needs coaching': 'bg-amber-50 text-amber-700 border-amber-200',
  invited: 'bg-amber-50 text-amber-700 border-amber-200',

  running: 'bg-blue-50 text-blue-700 border-blue-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  'opportunity: add': 'bg-blue-50 text-blue-700 border-blue-200',

  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  idle: 'bg-slate-100 text-slate-600 border-slate-200',
  'paused / draft': 'bg-slate-100 text-slate-600 border-slate-200',

  'opportunity: exclude': 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  error: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ status, dot = true }) {
  const key = String(status || '').toLowerCase();
  const classes = STATUS_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {status}
    </span>
  );
}
