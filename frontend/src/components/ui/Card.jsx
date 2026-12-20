export function Card({ children, className = '', hover = false, dark = false, ...props }) {
  const hasCustomBg = /\bbg-/.test(className)
  const hasCustomBorder = /\bborder-(?!l-|r-|t-|b-)/.test(className)

  const baseSurface = dark
    ? 'bg-forest-950 text-white border-forest-900'
    : `${hasCustomBg ? '' : 'bg-white'} ${hasCustomBorder ? '' : 'border-emerald-950/10'}`

  return (
    <div
      className={`rounded-2xl border shadow-soft ${baseSurface} ${
        hover
          ? 'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevated hover:border-forest-200'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
