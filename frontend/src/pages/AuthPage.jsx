import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

function getPasswordStrength(pw) {
  let score = 0
  if (pw.length >= 6) score += 1
  if (pw.length >= 10) score += 1
  if (/[A-Z]/.test(pw) || /[0-9]/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1
  return score
}

export function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const [showPw, setShowPw] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    farmLocation: '',
  })

  const { login, register, loginWithGoogle, isFirebaseConfigured } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const strength = getPasswordStrength(form.password)
  const strengthLabels = ['Too short', 'Weak', 'Fair', 'Strong', 'Very strong']
  const strengthColors = ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-forest-500', 'bg-forest-700']

  const update = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }))
    setFormError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    if (mode === 'register' && form.name.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).')
      return
    }
    if (!form.email.includes('@')) {
      setFormError('Please enter a valid email address.')
      return
    }
    if (form.password.length < 6) {
      setFormError('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password })
        notify('Welcome back to Smart Crop AI!', 'success')
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          farmLocation: form.farmLocation.trim(),
        })
        notify('Account created! Welcome to Smart Crop AI.', 'success')
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setFormError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setFormError('')
    try {
      await loginWithGoogle()
      notify('Signed in with Google!', 'success')
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setFormError(err.message)
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6FAF7]">
      {/* Left Branded Visual Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden bg-forest-950 text-white p-10 flex-col justify-between">
        <img
          src="/images/auth-botanical.jpg"
          alt="Dewy emerald crop leaves"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-forest-950/90 via-forest-950/60 to-forest-950/95" />

        <div className="relative z-10">
          <Link to="/">
            <BrandLogo dark size="md" />
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <Badge tone="dark" className="mb-4">
            Private Agronomic Workspace
          </Badge>
          <h2 className="font-display text-3xl font-extrabold leading-tight">
            Save every soil check, crop forecast, and leaf scan in one place.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-emerald-100/85">
            {[
              'Protected user-specific prediction history & CSV export',
              'Real Scikit-learn crop model accuracy & probability charts',
              'Seamless Cloud Firestore sync when Firebase keys are added',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-forest-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-emerald-200/60">
          © {new Date().getFullYear()} Smart Crop AI System
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Link to="/">
              <BrandLogo size="md" />
            </Link>
          </div>

          <div className="rounded-3xl border border-emerald-950/10 bg-white p-7 sm:p-9 shadow-elevated">
            <div className="flex items-center justify-between gap-2 mb-6">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-forest-950">
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {mode === 'login'
                    ? 'Sign in to access your Smart Crop dashboard.'
                    : 'Start saving predictions and soil analyses.'}
                </p>
              </div>
              <Badge tone={isFirebaseConfigured ? 'green' : 'amber'}>
                {isFirebaseConfigured ? (
                  <>
                    <ShieldCheck className="h-3 w-3" />
                    Firebase
                  </>
                ) : (
                  <>
                    <Database className="h-3 w-3" />
                    Demo DB
                  </>
                )}
              </Badge>
            </div>

            {!isFirebaseConfigured && (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 leading-relaxed">
                <strong>Local Demo Auth Mode:</strong> Firebase keys are not configured in{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">frontend/.env</code>, so
                accounts are stored securely in the local FastAPI SQLite database with hashed
                passwords. Add Firebase keys anytime to enable Cloud Auth &amp; Firestore.
              </div>
            )}

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 rounded-2xl bg-forest-50 p-1 mb-6 border border-forest-100">
              {[
                { key: 'login', label: 'Sign In' },
                { key: 'register', label: 'Register' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setMode(tab.key)
                    setFormError('')
                  }}
                  className={`rounded-xl py-2 text-sm font-semibold transition-all ${
                    mode === tab.key
                      ? 'bg-white text-forest-900 shadow-sm'
                      : 'text-slate-500 hover:text-forest-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <Input
                  label="Full Name"
                  icon={User}
                  placeholder="e.g. Aarav Patel"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  required
                />
              )}

              <Input
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                required
              />

              <div>
                <div className="relative">
                  <Input
                    label="Password"
                    type={showPw ? 'text' : 'password'}
                    icon={Lock}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {mode === 'register' && form.password.length > 0 && (
                  <div className="mt-2">
                    <div className="flex gap-1 h-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`flex-1 rounded-full transition-colors ${
                            strength >= lvl ? strengthColors[strength] : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      Strength: {strengthLabels[strength]}
                    </p>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <Input
                  label="Farm Location (Optional)"
                  icon={MapPin}
                  placeholder="e.g. Pune, Maharashtra"
                  value={form.farmLocation}
                  onChange={(e) => update('farmLocation', e.target.value)}
                />
              )}

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {formError}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                {mode === 'login' ? 'Sign In to Dashboard' : 'Create Account'}
              </Button>
            </form>

            {isFirebaseConfigured && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-xs font-medium text-slate-400">or</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
                <Button variant="outline" size="md" className="w-full" onClick={handleGoogle}>
                  Continue with Google
                </Button>
              </>
            )}

            <p className="mt-6 text-center text-xs text-slate-500">
              Want to try tools first?{' '}
              <Link to="/crop-recommendation" className="font-semibold text-forest-700 hover:underline">
                Open Crop Recommender
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
