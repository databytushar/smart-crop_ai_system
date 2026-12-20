const TONES = {
  green: 'bg-forest-100 text-forest-800 border-forest-200',
  dark: 'bg-forest-950 text-emerald-100 border-forest-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  sky: 'bg-sky-50 text-sky-800 border-sky-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
}

export function Badge({ children, tone = 'green', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap ${
        TONES[tone] || TONES.green
      } ${className}`}
    >
      {children}
    </span>
  )
}
