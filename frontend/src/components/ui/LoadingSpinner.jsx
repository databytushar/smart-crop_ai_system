import { Loader2 } from 'lucide-react'

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 border border-forest-200">
        <Loader2 className="h-6 w-6 animate-spin text-forest-700" />
      </div>
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  )

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6FAF7]">{inner}</div>
    )
  }
  return inner
}
