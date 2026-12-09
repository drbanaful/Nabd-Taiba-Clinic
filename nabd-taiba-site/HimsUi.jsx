import React from 'react';

// Small shared pieces for the HIMS panels: helpers, status chips, cards and charts.

export const tx = (isRtl, en, ar) => (isRtl ? ar : en);

export const ymd = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const money = (n) =>
  `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} SAR`;

export const TONES = {
  green: 'bg-emerald-100 text-emerald-800',
  teal: 'bg-[#087F8C]/10 text-[#087F8C]',
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-blue-100 text-blue-800',
  red: 'bg-red-100 text-red-800',
  slate: 'bg-slate-200 text-slate-700'
};

export const APPT_STATUS = {
  pending: { en: 'Pending', ar: 'قيد الانتظار', tone: 'amber', color: '#F59E0B' },
  confirmed: { en: 'Confirmed', ar: 'مؤكد', tone: 'teal', color: '#087F8C' },
  in_progress: { en: 'In Progress', ar: 'قيد الكشف', tone: 'blue', color: '#3B82F6' },
  completed: { en: 'Completed', ar: 'مكتمل', tone: 'green', color: '#10B981' },
  cancelled: { en: 'Cancelled', ar: 'ملغي', tone: 'red', color: '#EF4444' }
};

export function Chip({ tone = 'slate', children }) {
  return (
    <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${TONES[tone] || TONES.slate}`}>
      {children}
    </span>
  );
}

export function StatusChip({ status, isRtl }) {
  const s = APPT_STATUS[status] || { en: status, ar: status, tone: 'slate' };
  return <Chip tone={s.tone}>{tx(isRtl, s.en, s.ar)}</Chip>;
}

export function Card({ title, right, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm ${className}`}>
      {(title || right) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="font-bold text-base text-[#123B50]">{title}</h3>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function EmptyNote({ text }) {
  return <p className="text-sm text-slate-500 py-6 text-center">{text}</p>;
}

// Ring chart. segments: [{ label, value, color }]
export function Donut({ segments, center, sub }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 52;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div dir="ltr" className="flex items-center gap-5 flex-wrap">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx="70" cy="70" r={r} fill="none" stroke="#E5EDF0" strokeWidth="16" />
          {total > 0 &&
            segments.map((s, i) => {
              const len = (s.value / total) * C;
              const el = (
                <circle
                  key={i}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="16"
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-2xl font-bold text-[#123B50] leading-none">{center}</div>
          {sub && <div className="text-[11px] text-slate-500 mt-1">{sub}</div>}
        </div>
      </div>
      <ul className="space-y-2 text-sm flex-1 min-w-[130px]">
        {segments.map((s, i) => (
          <li key={i} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="font-bold text-[#123B50]">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Horizontal bars. rows: [{ label, value }]
export function HBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const colors = ['#087F8C', '#36A89B', '#3B82F6', '#F59E0B', '#EC4899', '#8B5CF6'];
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-3 text-xs">
          <div className="w-28 shrink-0 text-slate-700 truncate" title={r.label}>{r.label}</div>
          <div className="flex-1 h-3.5 rounded-full bg-slate-100 overflow-hidden" dir="ltr">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(3, (r.value / max) * 100)}%`, background: colors[i % colors.length] }}
            />
          </div>
          <div className="w-8 text-end font-bold text-[#123B50]">{r.value}</div>
        </div>
      ))}
    </div>
  );
}

// Area line chart. points: [{ label, value }]
export function AreaLine({ points }) {
  const W = 420;
  const H = 170;
  const pad = { l: 30, r: 12, t: 12, b: 26 };
  const rawMax = Math.max(1, ...points.map((p) => p.value));
  const step = rawMax <= 4 ? 1 : rawMax <= 10 ? 2 : rawMax <= 20 ? 5 : 10;
  const max = Math.ceil(rawMax / step) * step;
  const x = (i) => pad.l + (points.length <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (points.length - 1));
  const y = (v) => H - pad.b - (v / max) * (H - pad.t - pad.b);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const area = `${x(0)},${H - pad.b} ${line} ${x(points.length - 1)},${H - pad.b}`;
  const ticks = [0, 1, 2, 3, 4].map((k) => Math.round((max / 4) * k * 10) / 10);
  return (
    <svg dir="ltr" viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#E5EDF0" strokeWidth="1" />
          <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#64748B">{t}</text>
        </g>
      ))}
      <polygon points={area} fill="#087F8C" opacity="0.14" />
      <polyline points={line} fill="none" stroke="#087F8C" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="3.5" fill="#fff" stroke="#087F8C" strokeWidth="2" />
          <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#64748B">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
