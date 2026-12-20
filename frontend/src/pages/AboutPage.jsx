import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  Sprout,
  Target,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PublicNavbar } from '../components/Layout/PublicNavbar'
import { Footer } from '../components/Layout/Footer'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { api } from '../services/api'

export function AboutPage() {
  const [info, setInfo] = useState(null)

  useEffect(() => {
    api
      .modelInfo()
      .then((res) => setInfo(res))
      .catch(() => setInfo(null))
  }, [])

  const comparisonData = (info?.crop_model?.model_comparison || []).map((m) => ({
    name: m.model_name.replace('Classifier', ''),
    cv: Number((m.cv_accuracy_mean * 100).toFixed(2)),
    test: Number((m.test_accuracy * 100).toFixed(2)),
  }))

  const importanceData = Object.entries(info?.crop_model?.feature_importance || {})
    .map(([feature, value]) => ({
      feature: feature.charAt(0).toUpperCase() + feature.slice(1),
      importance: Number((value * 100).toFixed(1)),
    }))
    .sort((a, b) => b.importance - a.importance)

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <PublicNavbar />

      {/* Header */}
      <section className="bg-forest-950 text-white py-16 lg:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-agri-grid opacity-20" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge tone="dark">About Smart Crop AI System</Badge>
          <h1 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold max-w-3xl leading-tight">
            Bridging agronomy science and transparent artificial intelligence
          </h1>
          <p className="mt-4 text-emerald-100/80 text-base sm:text-lg max-w-2xl leading-relaxed">
            Designed as a commercial-grade precision agriculture final-year project, Smart Crop AI
            empowers growers, students, and researchers with verifiable ML insights rather than
            opaque black-box guesses.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-12 w-full">
        {/* Mission Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Target,
              title: 'The Challenge',
              text: 'Mismatched crop selection, unmonitored soil depletion, and sudden weather shifts cost smallholder farms yield every season.',
            },
            {
              icon: Sprout,
              title: 'Our Approach',
              text: 'Combine real Scikit-learn classification, live Open-Meteo meteorological data, and evidence-based soil health evaluation in a clean UI.',
            },
            {
              icon: ShieldCheck,
              title: 'Responsible AI',
              text: 'We never disguise mock predictions as real AI and intentionally avoid prescribing unsupported chemical fertilizer dosages.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Card key={item.title} className="p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 border border-forest-100">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-forest-950">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.text}</p>
              </Card>
            )
          })}
        </div>

        {/* Architecture */}
        <Card className="p-7 sm:p-9">
          <div className="flex items-center gap-2.5 mb-2">
            <Layers className="h-5 w-5 text-forest-700" />
            <h2 className="font-display text-2xl font-extrabold text-forest-950">
              System Architecture
            </h2>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            Clean separation between presentation, API orchestration, trained ML inference, and
            user-scoped persistence.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: 'Layer 1', title: 'React + Tailwind UI', desc: 'Responsive SPA, Recharts analytics, Lucide icons, form validation.' },
              { step: 'Layer 2', title: 'FastAPI Backend', desc: 'Async REST endpoints, Pydantic validation, CORS & Bearer token checks.' },
              { step: 'Layer 3', title: 'AI & Weather Engines', desc: 'Scikit-learn RandomForest, TensorFlow/Keras loader, Open-Meteo live API.' },
              { step: 'Layer 4', title: 'Firebase / SQLite DB', desc: 'Auth & Firestore history sync with automatic Local Demo fallback.' },
            ].map((layer) => (
              <div
                key={layer.step}
                className="rounded-2xl border border-forest-100 bg-forest-50/50 p-5"
              >
                <span className="text-[11px] font-mono font-bold uppercase text-forest-700">
                  {layer.step}
                </span>
                <h3 className="mt-1.5 font-display text-base font-bold text-forest-950">
                  {layer.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{layer.desc}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Live ML Benchmarks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-forest-700" />
                  Crop Model Benchmarks
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Loaded dynamically from trained backend metadata
                </p>
              </div>
              {info?.crop_model?.test_accuracy && (
                <Badge tone="green">
                  Best: {(info.crop_model.test_accuracy * 100).toFixed(2)}%
                </Badge>
              )}
            </div>

            {comparisonData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis domain={[85, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #bbf7d0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="cv" name="5-Fold CV %" fill="#86efac" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="test" name="Test Acc %" fill="#15803d" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-10 text-center">
                Connect backend API to view live trained model comparison metrics.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
                  <Database className="h-5 w-5 text-forest-700" />
                  Feature Importance
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Contribution of each soil &amp; climate input to predictions
                </p>
              </div>
              <Badge tone="slate">{info?.crop_model?.dataset_rows || 2200} samples</Badge>
            </div>

            {importanceData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={importanceData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis type="category" dataKey="feature" tick={{ fontSize: 12, fill: '#334155' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #bbf7d0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="importance" name="Importance %" fill="#0f4c2e" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-10 text-center">
                Feature importances load automatically from the trained model artifact.
              </p>
            )}
          </Card>
        </div>

        <Card dark className="p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-bold">
              Disease Detection Model Status
            </h3>
            <p className="mt-1.5 text-sm text-emerald-100/75 max-w-2xl">
              {info?.disease_model?.reason ||
                'Supports real TensorFlow/Keras MobileNetV2 weights via app/ml/train_disease_model.py. Falls back transparently to clearly labelled Demo Mode when weights are absent.'}
            </p>
          </div>
          <Link to="/disease-detection" className="shrink-0">
            <Button className="bg-forest-500 hover:bg-forest-400 text-forest-950 font-bold">
              Inspect Scanner
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </main>

      <Footer />
    </div>
  )
}
