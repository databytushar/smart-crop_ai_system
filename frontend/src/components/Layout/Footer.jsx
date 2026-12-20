import { Link } from 'react-router-dom'
import { ShieldCheck, Sparkles } from 'lucide-react'
import { BrandLogo } from '../BrandLogo'

export function Footer() {
  return (
    <footer className="bg-forest-950 text-emerald-100/80 border-t border-forest-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1">
            <BrandLogo dark size="md" />
            <p className="mt-4 text-sm leading-relaxed text-emerald-100/70">
              AI-assisted precision agriculture platform combining Scikit-learn crop modeling,
              soil diagnostics, live weather intelligence, and transparent plant health guidance.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest-900/90 border border-forest-800 px-3 py-2 text-xs text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-forest-400 shrink-0" />
              Responsible AI &amp; Safe Agronomy
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              AI Modules
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/crop-recommendation" className="hover:text-forest-300 transition-colors">
                  Crop Recommendation
                </Link>
              </li>
              <li>
                <Link to="/disease-detection" className="hover:text-forest-300 transition-colors">
                  Disease Detection
                </Link>
              </li>
              <li>
                <Link to="/soil-analysis" className="hover:text-forest-300 transition-colors">
                  Soil Health Analysis
                </Link>
              </li>
              <li>
                <Link to="/fertilizer" className="hover:text-forest-300 transition-colors">
                  Fertilizer Guidance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-forest-300 transition-colors">
                  Analytics Dashboard
                </Link>
              </li>
              <li>
                <Link to="/weather" className="hover:text-forest-300 transition-colors">
                  Live Weather Forecast
                </Link>
              </li>
              <li>
                <Link to="/crops" className="hover:text-forest-300 transition-colors">
                  Crop Encyclopedia (22)
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-forest-300 transition-colors">
                  Prediction History
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              Project
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-forest-300 transition-colors">
                  About &amp; Architecture
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-forest-300 transition-colors">
                  Contact &amp; FAQ
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-forest-300 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-forest-300 transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-forest-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-emerald-200/60">
          <p>© {new Date().getFullYear()} Smart Crop AI System. Built for precision agriculture research &amp; education.</p>
          <p className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-forest-400" />
            Always verify agronomic inputs with certified local soil labs.
          </p>
        </div>
      </div>
    </footer>
  )
}
