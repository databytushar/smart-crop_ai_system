import { useEffect, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import {
  CheckCircle2,
  Cpu,
  Droplets,
  FlaskConical,
  Leaf,
  Sparkles,
  Thermometer,
  Wind,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../services/api'
import { saveHistoryRecord } from '../services/historyService'

const FIELD_SPECS = [
  { key: 'nitrogen', label: 'Nitrogen (N)', unit: 'mg/kg', min: 0, max: 140, step: 1 },
  { key: 'phosphorus', label: 'Phosphorus (P)', unit: 'mg/kg', min: 0, max: 145, step: 1 },
  { key: 'potassium', label: 'Potassium (K)', unit: 'mg/kg', min: 0, max: 205, step: 1 },
  { key: 'temperature', label: 'Temperature', unit: '°C', min: 5, max: 45, step: 0.5 },
  { key: 'humidity', label: 'Humidity', unit: '%', min: 10, max: 100, step: 1 },
  { key: 'ph', label: 'Soil pH', unit: 'pH', min: 3.5, max: 9.5, step: 0.1 },
  { key: 'rainfall', label: 'Rainfall', unit: 'mm', min: 20, max: 300, step: 1 },
]

const EXAMPLE_PRESETS = [
  {
    label: 'Demo: Rice',
    values: { nitrogen: 90, phosphorus: 42, potassium: 43, temperature: 21, humidity: 82, ph: 6.5, rainfall: 210 },
  },
  {
    label: 'Demo: Coffee',
    values: { nitrogen: 105, phosphorus: 26, potassium: 30, temperature: 25, humidity: 60, ph: 6.6, rainfall: 165 },
  },
  {
    label: 'Demo: Chickpea',
    values: { nitrogen: 40, phosphorus: 68, potassium: 80, temperature: 19, humidity: 17, ph: 7.2, rainfall: 80 },
  },
  {
    label: 'Demo: Apple',
    values: { nitrogen: 22, phosphorus: 132, potassium: 200, temperature: 22, humidity: 92, ph: 6.0, rainfall: 112 },
  },
]

const DEFAULT_VALUES = {
  nitrogen: 70,
  phosphorus: 48,
  potassium: 40,
  temperature: 24,
  humidity: 68,
  ph: 6.5,
  rainfall: 120,
}

export function CropRecommendationPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const location = useLocation()

  const [values, setValues] = useState(DEFAULT_VALUES)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (location.state?.presetValues) {
      setValues((prev) => ({ ...prev, ...location.state.presetValues }))
      notify(`Loaded optimal profile for ${location.state.cropName || 'selected crop'}.`, 'info')
    }
  }, [location.state, notify])

  const updateVal = (key, raw) => {
    const num = Number(raw)
    setValues((prev) => ({ ...prev, [key]: Number.isNaN(num) ? 0 : num }))
    setError('')
  }

  const handlePredict = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.predictCrop(values)
      setResult(data)
      notify(`Recommended: ${data.display_name} (${data.confidence.toFixed(1)}% probability)`, 'success')

      if (user) {
        try {
          await saveHistoryRecord(user, {
            record_type: 'crop_prediction',
            title: data.display_name,
            summary: `N=${values.nitrogen}, P=${values.phosphorus}, K=${values.potassium}, pH=${values.ph} • ${data.confidence.toFixed(1)}%`,
            inputs: values,
            result: {
              recommended_crop: data.recommended_crop,
              display_name: data.display_name,
              confidence: data.confidence,
              model_name: data.model_name,
            },
            mode: data.prediction_mode,
          })
        } catch {
          // non-blocking history save failure
        }
      }
    } catch (err) {
      setError(err.message || 'Prediction failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout
      title="AI Crop Recommendation"
      subtitle="Powered by a real trained Scikit-learn model on 2,200 soil & climate samples across 22 crops"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form Panel */}
        <Card className="xl:col-span-5 p-6 h-fit">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-forest-950">Field Parameters</h2>
              <p className="text-xs text-slate-500">Adjust sliders or enter exact soil lab readings</p>
            </div>
            <Badge tone="green">
              <Cpu className="h-3.5 w-3.5" />
              Real ML
            </Badge>
          </div>

          <div className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Sample Inputs (Demo Examples)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setValues(preset.values)
                    setError('')
                  }}
                  className="rounded-lg border border-forest-200 bg-forest-50/70 hover:bg-forest-100 px-2.5 py-1 text-xs font-semibold text-forest-900 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handlePredict} className="space-y-4">
            {FIELD_SPECS.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-700">{field.label}</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={values[field.key]}
                      onChange={(e) => updateVal(field.key, e.target.value)}
                      className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-forest-950 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
                    />
                    <span className="w-10 text-slate-400 font-medium">{field.unit}</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={values[field.key]}
                  onChange={(e) => updateVal(field.key, e.target.value)}
                  className="w-full h-1.5 bg-forest-100 rounded-lg cursor-pointer"
                />
              </div>
            ))}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full mt-2" loading={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? 'Running Scikit-learn Model...' : 'Predict Best Crop'}
            </Button>

            {!user && (
              <p className="text-center text-xs text-slate-500">
                <Link to="/login" className="font-semibold text-forest-700 hover:underline">
                  Sign in
                </Link>{' '}
                to automatically save predictions to your history.
              </p>
            )}
          </form>
        </Card>

        {/* Results Panel */}
        <div className="xl:col-span-7 space-y-6">
          {!result ? (
            <Card className="p-10 flex flex-col items-center justify-center text-center min-h-[460px] bg-gradient-to-br from-white to-forest-50/50">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest-100 text-forest-700 mb-5">
                <Leaf className="h-8 w-8" />
              </div>
              <h3 className="font-display text-2xl font-extrabold text-forest-950">
                Ready for Soil &amp; Climate Inference
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
                Enter your NPK ratios, ambient temperature, humidity, soil pH, and rainfall on the
                left, then run the trained Scikit-learn model to see ranked crop probabilities,
                optimal growing ranges, and fertilizer guidance.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-slate-600">
                <div className="rounded-xl bg-white border border-forest-100 px-3 py-2.5 flex items-center gap-1.5">
                  <Thermometer className="h-4 w-4 text-forest-600" />
                  Climate Aware
                </div>
                <div className="rounded-xl bg-white border border-forest-100 px-3 py-2.5 flex items-center gap-1.5">
                  <Droplets className="h-4 w-4 text-forest-600" />
                  Water Matched
                </div>
                <div className="rounded-xl bg-white border border-forest-100 px-3 py-2.5 flex items-center gap-1.5">
                  <Wind className="h-4 w-4 text-forest-600" />
                  22 Crop Classes
                </div>
              </div>
            </Card>
          ) : (
            <div className="space-y-6 animate-fade-up">
              {/* Hero Result Banner */}
              <Card dark className="p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute inset-0 bg-agri-grid opacity-20" />
                <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <Badge tone="dark">Top ML Recommendation</Badge>
                      <Badge tone="green">
                        {result.model_name}
                        {result.model_accuracy ? ` • ${(result.model_accuracy * 100).toFixed(1)}% Acc` : ''}
                      </Badge>
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                      {result.display_name}
                    </h2>
                    <p className="text-sm italic text-emerald-200/75 mt-1">
                      {result.crop_info?.scientific_name} • {result.crop_info?.category} •{' '}
                      {result.crop_info?.season}
                    </p>
                    <p className="mt-3 text-sm text-emerald-100/85 max-w-xl leading-relaxed">
                      {result.crop_info?.summary}
                    </p>
                  </div>

                  {result.confidence_supported && (
                    <div className="shrink-0 rounded-2xl bg-forest-900/90 border border-forest-700/80 px-6 py-4 text-center">
                      <p className="text-[11px] uppercase tracking-wider font-semibold text-emerald-300">
                        Model Probability
                      </p>
                      <p className="mt-1 font-mono text-4xl font-extrabold text-forest-300">
                        {result.confidence.toFixed(1)}%
                      </p>
                      <p className="text-[11px] text-emerald-200/60 mt-1">predict_proba()</p>
                    </div>
                  )}
                </div>

                <div className="relative mt-6 pt-5 border-t border-forest-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-emerald-300/65">Duration</span>
                    <p className="font-semibold text-white mt-0.5">{result.crop_info?.duration}</p>
                  </div>
                  <div>
                    <span className="text-emerald-300/65">Water Need</span>
                    <p className="font-semibold text-white mt-0.5">{result.crop_info?.water_need}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-emerald-300/65">Preferred Soil</span>
                    <p className="font-semibold text-white mt-0.5">{result.crop_info?.soil_type}</p>
                  </div>
                </div>
              </Card>

              {/* Top Candidates Chart */}
              {result.confidence_supported && result.top_predictions?.length > 0 && (
                <Card className="p-6">
                  <h3 className="font-display text-lg font-bold text-forest-950 mb-1">
                    Top Candidate Crop Probabilities
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Real class probabilities computed by {result.model_name}
                  </p>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={result.top_predictions}
                        layout="vertical"
                        margin={{ top: 0, right: 24, left: 20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey="display_name" width={110} tick={{ fontSize: 12, fill: '#0f172a' }} />
                        <Tooltip
                          formatter={(val) => [`${val}%`, 'Probability']}
                          contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                        />
                        <Bar dataKey="probability" radius={[0, 8, 8, 0]}>
                          {result.top_predictions.map((_, idx) => (
                            <Cell key={idx} fill={idx === 0 ? '#15803d' : '#86efac'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              {/* Input vs Optimal Comparison */}
              <Card className="p-6">
                <h3 className="font-display text-lg font-bold text-forest-950 mb-4">
                  Your Inputs vs Optimal Growing Range
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-2 pr-3 font-semibold">Parameter</th>
                        <th className="py-2 pr-3 font-semibold">Your Value</th>
                        <th className="py-2 pr-3 font-semibold">Optimal Range</th>
                        <th className="py-2 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.input_comparison.map((row) => (
                        <tr key={row.key}>
                          <td className="py-2.5 pr-3 font-medium text-slate-800">{row.parameter}</td>
                          <td className="py-2.5 pr-3 font-mono font-bold text-forest-950">
                            {row.input_value} {row.unit}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">
                            {row.optimal_min} – {row.optimal_max} {row.unit}
                          </td>
                          <td className="py-2.5 text-right">
                            <Badge
                              tone={
                                row.status === 'optimal'
                                  ? 'green'
                                  : row.status === 'low'
                                    ? 'amber'
                                    : 'sky'
                              }
                            >
                              {row.status === 'optimal' ? 'In Range' : row.status === 'low' ? 'Low' : 'High'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Growing Tips & Fertilizer Suggestions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6">
                  <h3 className="font-display text-base font-bold text-forest-950 flex items-center gap-2 mb-3">
                    <FlaskConical className="h-4 w-4 text-forest-700" />
                    Fertilizer Guidance
                  </h3>
                  <ul className="space-y-2.5">
                    {result.fertilizer_guidance.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-forest-600 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/fertilizer"
                    state={{
                      crop: result.recommended_crop,
                      nitrogen: values.nitrogen,
                      phosphorus: values.phosphorus,
                      potassium: values.potassium,
                      ph: values.ph,
                    }}
                    className="inline-block mt-4 text-xs font-bold text-forest-700 hover:underline"
                  >
                    Open detailed nutrient plan →
                  </Link>
                </Card>

                <Card className="p-6">
                  <h3 className="font-display text-base font-bold text-forest-950 flex items-center gap-2 mb-3">
                    <Leaf className="h-4 w-4 text-forest-700" />
                    Growing Best Practices
                  </h3>
                  <ul className="space-y-2.5">
                    {result.growing_tips.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                        <CheckCircle2 className="h-4 w-4 text-forest-600 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
