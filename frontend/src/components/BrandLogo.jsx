import { Sprout } from 'lucide-react'

export function BrandLogo({ dark = false, size = 'md' }) {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', text: 'text-base' },
    md: { box: 'h-9 w-9 rounded-xl', icon: 'h-5 w-5', text: 'text-lg' },
    lg: { box: 'h-11 w-11 rounded-2xl', icon: 'h-6 w-6', text: 'text-xl' },
  }
  const s = sizes[size] || sizes.md

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${s.box} flex items-center justify-center bg-gradient-to-br from-forest-500 to-forest-800 shadow-glow text-white`}
      >
        <Sprout className={s.icon} strokeWidth={2.2} />
      </div>
      <div className="leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${s.text} ${
            dark ? 'text-white' : 'text-forest-950'
          }`}
        >
          SmartCrop<span className={dark ? 'text-forest-400' : 'text-forest-600'}>AI</span>
        </span>
        <span
          className={`block text-[10px] font-semibold tracking-[0.14em] uppercase mt-0.5 ${
            dark ? 'text-emerald-200/70' : 'text-slate-500'
          }`}
        >
          Precision Ag Platform
        </span>
      </div>
    </div>
  )
}
