import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
import { BrandLogo } from '../BrandLogo'
import { Button } from '../ui/Button'
import { useAuth } from '../../contexts/AuthContext'

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/crops', label: 'Crop Library' },
  { to: '/weather', label: 'Weather' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
]

export function PublicNavbar() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-950/10 glass-nav">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-[72px]">
        <Link to="/" className="focus:outline-none">
          <BrandLogo size="md" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-forest-50 text-forest-800'
                    : 'text-slate-600 hover:text-forest-900 hover:bg-forest-50/60'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {user ? (
            <Button onClick={() => navigate('/dashboard')} size="md" className="whitespace-nowrap">
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => navigate('/login')} size="md" className="whitespace-nowrap">
                Sign In
              </Button>
              <Button onClick={() => navigate('/register')} size="md" className="whitespace-nowrap">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden rounded-xl p-2 text-slate-700 hover:bg-forest-50 border border-slate-200"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-2 animate-fade-in">
          {LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-xl text-sm font-semibold ${
                  isActive ? 'bg-forest-50 text-forest-800' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <Button
                className="w-full"
                onClick={() => {
                  setOpen(false)
                  navigate('/dashboard')
                }}
              >
                Open Dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setOpen(false)
                    navigate('/login')
                  }}
                >
                  Sign In
                </Button>
                <Button
                  className="w-full"
                  onClick={() => {
                    setOpen(false)
                    navigate('/register')
                  }}
                >
                  Get Started Free
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
