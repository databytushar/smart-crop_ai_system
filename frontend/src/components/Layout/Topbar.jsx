import { useNavigate } from 'react-router-dom'
import { Database, Menu, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { useAuth } from '../../contexts/AuthContext'

export function Topbar({ title, subtitle, onMenuClick }) {
  const { authMode } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-emerald-950/10 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-xl p-2 text-slate-700 hover:bg-forest-50 border border-slate-200"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg sm:text-xl font-bold text-forest-950">
            {title}
          </h1>
          {subtitle && <p className="hidden sm:block truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Badge tone={authMode === 'firebase' ? 'green' : 'amber'} className="hidden md:inline-flex">
          {authMode === 'firebase' ? (
            <>
              <ShieldCheck className="h-3.5 w-3.5" />
              Firebase Live
            </>
          ) : (
            <>
              <Database className="h-3.5 w-3.5" />
              Local Demo DB
            </>
          )}
        </Badge>
        <Button size="sm" onClick={() => navigate('/crop-recommendation')}>
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Predict Crop</span>
        </Button>
      </div>
    </header>
  )
}
