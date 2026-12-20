import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  CloudSun,
  FlaskConical,
  History,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  ScanLine,
  Sprout,
  TestTube2,
  X,
} from 'lucide-react'
import { BrandLogo } from '../BrandLogo'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

const GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/history', label: 'Prediction History', icon: History },
    ],
  },
  {
    title: 'AI Agronomist',
    items: [
      { to: '/crop-recommendation', label: 'Crop Recommendation', icon: Sprout },
      { to: '/disease-detection', label: 'Disease Detection', icon: ScanLine },
      { to: '/soil-analysis', label: 'Soil Analysis', icon: TestTube2 },
      { to: '/fertilizer', label: 'Fertilizer Guide', icon: FlaskConical },
    ],
  },
  {
    title: 'Field Intel',
    items: [
      { to: '/weather', label: 'Weather Forecast', icon: CloudSun },
      { to: '/crops', label: 'Crop Information', icon: BookOpen },
    ],
  },
  {
    title: 'Platform',
    items: [
      { to: '/', label: 'Home Page', icon: Home, end: true },
      { to: '/about', label: 'About Us', icon: Info },
      { to: '/contact', label: 'Contact Us', icon: Mail },
    ],
  },
]

export function Sidebar({ open, onClose }) {
  const { user, logout, authMode } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    notify('Signed out successfully.', 'info')
    navigate('/')
  }

  const content = (
    <div className="flex h-full flex-col bg-forest-950 text-emerald-50">
      <div className="flex items-center justify-between px-5 h-[72px] border-b border-forest-900">
        <Link to="/" onClick={onClose}>
          <BrandLogo dark size="sm" />
        </Link>
        <button
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-emerald-200 hover:bg-forest-900"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300/50">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-forest-700 text-white shadow-sm'
                          : 'text-emerald-100/75 hover:bg-forest-900 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-forest-900 p-4">
        <div className="rounded-2xl bg-forest-900/80 border border-forest-800/80 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 text-sm font-bold text-white">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name || 'Guest'}</p>
              <p className="truncate text-[11px] text-emerald-200/60">
                {authMode === 'firebase' ? 'Firebase Auth' : 'Local Demo Auth'}
              </p>
            </div>
          </div>
          {user ? (
            <button
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-forest-950/70 hover:bg-rose-950/60 border border-forest-800 hover:border-rose-700/50 py-2 text-xs font-semibold text-emerald-100 hover:text-rose-200 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              onClick={onClose}
              className="mt-3 flex w-full items-center justify-center rounded-xl bg-forest-600 hover:bg-forest-500 py-2 text-xs font-semibold text-white transition-colors"
            >
              Sign In to Save History
            </Link>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px]">
        {content}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-forest-950/60 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}
