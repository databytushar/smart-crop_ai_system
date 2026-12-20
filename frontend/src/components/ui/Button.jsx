import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary:
    'bg-forest-700 text-white hover:bg-forest-800 shadow-sm hover:shadow-glow focus-visible:ring-forest-500',
  secondary:
    'bg-forest-50 text-forest-900 hover:bg-forest-100 border border-forest-200 focus-visible:ring-forest-400',
  dark:
    'bg-forest-950 text-white hover:bg-forest-900 shadow-sm focus-visible:ring-forest-500',
  outline:
    'bg-white text-slate-800 border border-slate-200 hover:border-forest-300 hover:bg-forest-50/50 focus-visible:ring-forest-400',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500',
  ghost:
    'bg-transparent text-slate-700 hover:bg-forest-50 hover:text-forest-900 focus-visible:ring-forest-400',
}

const SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-sm sm:text-base rounded-2xl gap-2.5',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
}
