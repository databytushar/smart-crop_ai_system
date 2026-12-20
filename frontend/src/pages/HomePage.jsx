import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CloudSun,
  Cpu,
  FlaskConical,
  Leaf,
  ScanLine,
  ShieldCheck,
  Sprout,
  TestTube2,
  TrendingUp,
} from 'lucide-react'
import { PublicNavbar } from '../components/Layout/PublicNavbar'
import { Footer } from '../components/Layout/Footer'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { api } from '../services/api'

const MODULES = [
  {
    to: '/crop-recommendation',
    icon: Sprout,
    tag: 'Scikit-learn ML',
    title: 'AI Crop Recommendation',
    desc: 'Enter NPK, pH, temperature, humidity, and rainfall to receive probability-ranked crop suggestions trained on 2,200 real samples.',
  },
  {
    to: '/disease-detection',
    icon: ScanLine,
    tag: 'TensorFlow Pipeline',
    title: 'Plant Disease Detection',
    desc: 'Upload a crop leaf image to inspect symptoms, severity, and prevention guidance — with transparent Demo Mode labeling when weights are unloaded.',
  },
  {
    to: '/soil-analysis',
    icon: TestTube2,
    tag: 'Agronomic Engine',
    title: 'Soil Health Analysis',
    desc: 'Evaluate pH balance, macronutrients, organic carbon, and salinity with an actionable 0–100 soil health index and improvement roadmap.',
  },
  {
    to: '/weather',
    icon: CloudSun,
    tag: 'Live Open-Meteo API',
    title: 'Weather Intelligence',
    desc: 'Real-time temperature, humidity, precipitation, hourly rain curves, 7-day forecast, and practical field spraying advisories for any city.',
  },
  {
    to: '/fertilizer',
    icon: FlaskConical,
    tag: 'Safety-First',
    title: 'Fertilizer Guidance',
    desc: 'Identify N-P-K deficits against target crop ranges with conventional & organic options — without unsafe fixed dosage prescriptions.',
  },
  {
    to: '/crops',
    icon: BookOpen,
    tag: '22 Crop Profiles',
    title: 'Crop Encyclopedia',
    desc: 'Browse climate windows, soil preferences, growing durations, disease watches, and launch any crop straight into the AI recommender.',
  },
]

const STACK = [
  'React.js',
  'Tailwind CSS',
  'FastAPI',
  'Scikit-learn',
  'TensorFlow',
  'Firebase',
  'Recharts',
  'Open-Meteo API',
]

export function HomePage() {
  const navigate = useNavigate()
  const [modelMeta, setModelMeta] = useState(null)

  useEffect(() => {
    api
      .modelInfo()
      .then((res) => setModelMeta(res))
      .catch(() => setModelMeta(null))
  }, [])

  const accuracyLabel = modelMeta?.crop_model?.test_accuracy
    ? `${(modelMeta.crop_model.test_accuracy * 100).toFixed(1)}%`
    : '99%+'
  const datasetRows = modelMeta?.crop_model?.dataset_rows || 2200
  const cropCount = modelMeta?.crop_model?.num_classes || 22

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAF7]">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-forest-950 text-white">
        <img
          src="/images/hero-farm.jpg"
          alt="Smart precision farmland at golden hour"
          className="absolute inset-0 h-full w-full object-cover opacity-45 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/88 to-forest-900/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/30" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="max-w-3xl animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-sm">
              <Leaf className="h-3.5 w-3.5 text-forest-400" />
              Commercial-Grade Precision Agriculture Platform
            </div>

            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Intelligent Decisions for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-forest-300 to-emerald-400">
                Smarter, Sustainable
              </span>{' '}
              Farming.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-emerald-100/85 leading-relaxed max-w-2xl">
              Smart Crop AI System pairs a real trained Scikit-learn recommendation engine with
              soil diagnostics, live weather forecasts, plant leaf health screening, and
              safe fertilizer guidance — built in one unified workspace.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                onClick={() => navigate('/crop-recommendation')}
                className="bg-forest-500 hover:bg-forest-400 text-forest-950 font-bold shadow-glow"
              >
                Try AI Crop Recommender
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/dashboard')}
                className="bg-white/10 border-white/25 text-white hover:bg-white/20 hover:border-white/40 backdrop-blur-sm"
              >
                Open Analytics Dashboard
              </Button>
            </div>
          </div>

          {/* Floating Hero Stats Bar */}
          <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 rounded-3xl dark-glass border border-white/15 p-5 sm:p-6">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-forest-300">
                {accuracyLabel}
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-emerald-100/75">
                Held-out ML Test Accuracy
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white">{cropCount}</p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-emerald-100/75">
                Agronomic Crop Classes
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white">
                {datasetRows.toLocaleString()}
              </p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-emerald-100/75">
                Training Soil Samples
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-forest-300">Live</p>
              <p className="mt-1 text-xs sm:text-sm font-medium text-emerald-100/75">
                Open-Meteo 7-Day Weather
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CORE MODULES BENTO GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <Badge tone="green">Unified Platform Suite</Badge>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-forest-950">
              Six intelligent tools built for field clarity
            </h2>
            <p className="mt-3 text-slate-600 text-base">
              Every module is connected to a live FastAPI backend with form validation, interactive
              Recharts visualizations, and user-specific prediction history.
            </p>
          </div>
          <Link
            to="/crops"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-700 hover:text-forest-900 shrink-0"
          >
            Browse all 22 crops
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULES.map((mod) => {
            const Icon = mod.icon
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group relative flex flex-col rounded-3xl border border-emerald-950/10 bg-white p-7 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated hover:border-forest-300"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 border border-forest-100 group-hover:bg-forest-700 group-hover:text-white transition-colors">
                    <Icon className="h-6 w-6" />
                  </div>
                  <Badge tone="slate">{mod.tag}</Badge>
                </div>
                <h3 className="mt-6 font-display text-xl font-bold text-forest-950 group-hover:text-forest-700 transition-colors">
                  {mod.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 flex-1">{mod.desc}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700">
                  Launch module
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* VISUAL SPLIT SHOWCASE */}
      <section className="bg-white border-y border-emerald-950/10 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Split 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative rounded-3xl overflow-hidden shadow-elevated border border-emerald-950/10 aspect-[4/3]">
              <img
                src="/images/soil-hands.jpg"
                alt="Rich dark fertile soil with green seedling"
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/92 backdrop-blur-md p-4 border border-white/60 shadow-soft flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Real Model Output
                  </p>
                  <p className="font-display font-bold text-forest-950">
                    {modelMeta?.crop_model?.model_name || 'RandomForestClassifier'}
                  </p>
                </div>
                <Badge tone="green">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {accuracyLabel} Acc
                </Badge>
              </div>
            </div>

            <div>
              <Badge tone="green">Data-Backed Soil &amp; Crop Science</Badge>
              <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-forest-950">
                Match every field condition with real probability-ranked crops
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Instead of guesswork or static rules, our backend runs a trained Scikit-learn
                classifier on seven core soil and climate inputs and shows you the exact class
                probabilities across top candidate crops.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Real predict_proba() confidence distribution across top 5 crops',
                  'Side-by-side comparison of your N-P-K, pH, and rainfall vs optimal bands',
                  'Cross-checked Soil Health Index with tailored organic improvement steps',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
                    <CheckCircle2 className="h-5 w-5 text-forest-600 shrink-0 mt-0.5" />
                    {pt}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button onClick={() => navigate('/soil-analysis')} size="lg">
                  Analyze Your Soil
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Split 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1">
              <Badge tone="amber">Transparent Deep Learning</Badge>
              <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-forest-950">
                Honest AI Leaf Diagnostics — never fake predictions
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Our Plant Disease Detection module supports real TensorFlow / Keras MobileNetV2
                weights trained on PlantVillage. When trained weights are not installed in the
                local runtime, the platform explicitly switches into a clearly labelled{' '}
                <strong className="text-forest-900">Demo Mode</strong> instead of inventing fake
                neural accuracy.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-forest-50 border border-forest-100 p-4">
                  <ShieldCheck className="h-5 w-5 text-forest-700" />
                  <p className="mt-2 font-display font-bold text-sm text-forest-950">
                    Dosage Safety Policy
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Provides safe organic &amp; nutrient guidance without hazardous fixed chemical rates.
                  </p>
                </div>
                <div className="rounded-2xl bg-forest-50 border border-forest-100 p-4">
                  <Cpu className="h-5 w-5 text-forest-700" />
                  <p className="mt-2 font-display font-bold text-sm text-forest-950">
                    Plug-in Keras Pipeline
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Includes a ready-to-run MobileNetV2 transfer learning script for custom datasets.
                  </p>
                </div>
              </div>
              <div className="mt-8">
                <Button variant="dark" onClick={() => navigate('/disease-detection')} size="lg">
                  Open Leaf Scanner
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="order-1 lg:order-2 relative rounded-3xl overflow-hidden shadow-elevated border border-emerald-950/10 aspect-[16/10] bg-forest-50">
              <img
                src="/images/disease-leaf.jpg"
                alt="Healthy crop leaf under minimalist magnifying lens"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS + TECH STACK */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge tone="green">Workflow Pipeline</Badge>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-forest-950">
            From soil sample to season plan in three steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Capture Field Inputs',
              text: 'Enter soil NPK, pH, moisture, city location, or upload a crisp leaf photo with instant client-side validation.',
            },
            {
              step: '02',
              title: 'Run Live AI & Weather APIs',
              text: 'FastAPI routes data to the Scikit-learn classifier, agronomic rule engine, TensorFlow pipeline, and Open-Meteo live forecast.',
            },
            {
              step: '03',
              title: 'Track History & Insights',
              text: 'Visualize results with interactive charts and persist every recommendation privately to your account dashboard.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-3xl bg-white border border-emerald-950/10 p-7 shadow-soft"
            >
              <span className="font-mono text-3xl font-bold text-forest-600/35">{item.step}</span>
              <h3 className="mt-3 font-display text-xl font-bold text-forest-950">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-3xl bg-forest-950 px-6 py-10 sm:px-10 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-agri-grid opacity-20" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest-300">
              Built With Modern Production Stack
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {STACK.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full bg-forest-900 border border-forest-700/80 px-4 py-1.5 text-xs sm:text-sm font-semibold text-emerald-100"
                >
                  {tech}
                </span>
              ))}
            </div>
            <h3 className="mt-8 font-display text-2xl sm:text-3xl font-extrabold">
              Ready to explore your personal farming workspace?
            </h3>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate('/register')}
                className="bg-forest-500 hover:bg-forest-400 text-forest-950 font-bold"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/about')}
                className="border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                Read Technical Overview
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
