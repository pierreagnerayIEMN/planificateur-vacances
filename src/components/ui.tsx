import type { ReactNode } from 'react';

export const input = 'w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm';
export const button = 'rounded-md border border-slate-300 bg-white px-2 py-1 text-sm hover:bg-slate-100';
export const primary = 'rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700';

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-xs font-medium text-slate-600">
    {label}
    <div className="mt-0.5">{children}</div>
  </label>
);

export const Section = ({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) => (
  <details open={open} className="border-b border-slate-200 p-3">
    <summary className="cursor-pointer text-sm font-semibold">{title}</summary>
    <div className="mt-3 space-y-2">{children}</div>
  </details>
);
