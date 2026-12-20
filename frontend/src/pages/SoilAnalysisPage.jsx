import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Info, Sparkles, Sprout, TestTube2 } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../services/api'
import { saveHistoryRecord } from '../services/historyService'

const TEXTURES = ['Loam', 'Clay', 'Sandy', 'Silt', 'Peaty']

export function SoilAnalysisPage() {
  const { user } = useAuth()
  const { notify } = useToast()

  const [form, setForm] = useState({
    nitrogen: 52,
    phosphorus: 44,
    potassium: 48,
    ph: 6.4,
    moisture: 46,
    organic_carbon: 1.0,
    ec: 0.9,
    soil_texture: 'Loam',
    temperature: 25,
    humidity: 65,
    rainfall: 110,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const update = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        moisture: form.moisture === '' ? null : Number(form.moisture),
        organic_carbon: form.organic_carbon === '' ? null : Number(form.organic_carbon),
        ec: form.ec === '' ? null : Number(form.ec),
        soil_texture: form.soil_texture,
        temperature: Number(form.temperature),
        humidity: Number(form.humidity),
        rainfall: Number(form.rainfall),
      }
      const data = await api.analyzeSoil(payload)
      setResult(data)
      notify(`Soil Health Score: ${data.health_score}/100 (${data.overall_condition})`, 'success')

      if (user) {
        try {
          await saveHistoryRecord(user, {
            record_type: 'soil_analysis',
            title: `Soil Score ${data.health_score}/100`,
            summary: `pH ${form.ph} (${data.ph_analysis.status}) • N=${form.nitrogen} P=${form.phosphorus} K=${form.potassium} • ${form.soil_texture}`,
            inputs: payload,
            result: {
              health_score: data.health_score,
              overall_condition: data.overall_condition,
              ph_status: data.ph_analysis.status,
            },
            mode: data.crop_model_used ? 'real_ml' : 'rule',
          })
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const phMarkerPct = result
    ? Math.max(0, Math.min(100, (result.ph_analysis.value / 14) * 100))
    : 46

  const nutrientChart =
    result?.nutrients?.map((n) => ({
      name: n.nutrient.split(' ')[0],
      value: n.value,
      status: n.status,
      targetMax: n.target_max,
    })) || []

  return (
    <DashboardLayout
      title="Soil Health Analysis"
      subtitle="Evaluate pH balance, macronutrients, organic matter, salinity, and AI-matched suitable crops"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form */}
        <Card className="xl:col-span-5 p-6 h-fit">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-forest-950">Soil Test Parameters</h2>
              <p className="text-xs text-slate-500">Core NPK &amp; pH required; secondary metrics optional</p>
            </div>
            <TestTube2 className="h-5 w-5 text-forest-700" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Nitrogen (N)"
                type="number"
                min="0"
                max="250"
                value={form.nitrogen}
                onChange={(e) => update('nitrogen', e.target.value)}
                required
              />
              <Input
                label="Phosphorus (P)"
                type="number"
                min="0"
                max="250"
                value={form.phosphorus}
                onChange={(e) => update('phosphorus', e.target.value)}
                required
              />
              <Input
                label="Potassium (K)"
                type="number"
                min="0"
                max="300"
                value={form.potassium}
                onChange={(e) => update('potassium', e.target.value)}
                required
              />
              <Input
                label="Soil pH (0–14)"
                type="number"
                min="0"
                max="14"
                step="0.1"
                value={form.ph}
                onChange={(e) => update('ph', e.target.value)}
                required
              />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                Extended Soil Diagnostics (Optional)
              </p>
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Moisture %"
                  type="number"
                  min="0"
                  max="100"
                  value={form.moisture}
                  onChange={(e) => update('moisture', e.target.value)}
                />
                <Input
                  label="Org. Carbon %"
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={form.organic_carbon}
                  onChange={(e) => update('organic_carbon', e.target.value)}
                />
                <Input
                  label="EC (dS/m)"
                  type="number"
                  min="0"
                  max="20"
                  step="0.1"
                  value={form.ec}
                  onChange={(e) => update('ec', e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Soil Texture
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TEXTURES.map((tex) => (
                  <button
                    key={tex}
                    type="button"
                    onClick={() => update('soil_texture', tex)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all ${
                      form.soil_texture === tex
                        ? 'bg-forest-700 text-white border-forest-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-forest-300'
                    }`}
                  >
                    {tex}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                Climate Context (for ML crop matching)
              </p>
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Temp °C"
                  type="number"
                  value={form.temperature}
                  onChange={(e) => update('temperature', e.target.value)}
                />
                <Input
                  label="Humidity %"
                  type="number"
                  value={form.humidity}
                  onChange={(e) => update('humidity', e.target.value)}
                />
                <Input
                  label="Rainfall mm"
                  type="number"
                  value={form.rainfall}
                  onChange={(e) => update('rainfall', e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              <Sparkles className="h-4 w-4" />
              Analyze Soil Condition
            </Button>
          </form>
        </Card>

        {/* Results */}
        <div className="xl:col-span-7 space-y-6">
          {!result ? (
            <Card className="p-8 min-h-[420px] flex flex-col justify-center items-center text-center">
              <img
                src="/images/soil-hands.jpg"
                alt="Healthy dark soil"
                className="w-40 h-40 object-cover rounded-3xl shadow-elevated border-4 border-white mb-5"
              />
              <h3 className="font-display text-2xl font-extrabold text-forest-950">
                Comprehensive Soil Diagnostics
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
                Enter your soil test readings to generate an overall health index, pH scale
                rating, macronutrient balance chart, practical soil restoration guidance, and
                ML-matched suitable crops.
              </p>
            </Card>
          ) : (
            <div className="space-y-6 animate-fade-up">
              {/* Overall Health Score */}
              <Card dark className="p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div>
                    <Badge
                      tone={
                        result.condition_badge === 'healthy'
                          ? 'green'
                          : result.condition_badge === 'moderate'
                            ? 'amber'
                            : 'rose'
                      }
                    >
                      {result.soil_texture} Soil
                    </Badge>
                    <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
                      {result.overall_condition}
                    </h2>
                    <p className="mt-1.5 text-sm text-emerald-100/80">
                      pH {result.ph_analysis.value} — {result.ph_analysis.status}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-forest-900 border border-forest-700 px-6 py-4 text-center shrink-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-emerald-300">
                      Health Index
                    </p>
                    <p className="font-mono text-4xl font-extrabold text-forest-300 mt-0.5">
                      {result.health_score}
                    </p>
                    <p className="text-[11px] text-emerald-200/60">out of 100</p>
                  </div>
                </div>

                {/* pH Scale Bar */}
                <div className="mt-6">
                  <div className="flex justify-between text-[11px] text-emerald-200/70 mb-1.5 font-mono">
                    <span>Acidic (0)</span>
                    <span>Neutral (7.0)</span>
                    <span>Alkaline (14)</span>
                  </div>
                  <div className="relative h-3 rounded-full bg-gradient-to-r from-rose-500 via-emerald-400 to-sky-500">
                    <div
                      style={{ left: `${phMarkerPct}%` }}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-5 rounded-full bg-white border-2 border-forest-950 shadow-md"
                    />
                  </div>
                </div>
              </Card>

              {/* NPK Chart & Extra Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Card className="lg:col-span-7 p-6">
                  <h3 className="font-display text-base font-bold text-forest-950 mb-3">
                    NPK Nutrient Levels
                  </h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={nutrientChart} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                        />
                        <ReferenceLine y={50} stroke="#d97706" strokeDasharray="4 4" />
                        <Bar dataKey="value" name="Measured Level" radius={[8, 8, 0, 0]}>
                          {nutrientChart.map((item, idx) => (
                            <Cell
                              key={idx}
                              fill={
                                item.status === 'Optimal'
                                  ? '#15803d'
                                  : item.status === 'Low'
                                    ? '#d97706'
                                    : '#0284c7'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="lg:col-span-5 p-6 space-y-3">
                  <h3 className="font-display text-base font-bold text-forest-950">
                    Nutrient Breakdown
                  </h3>
                  {result.nutrients.map((n) => (
                    <div key={n.nutrient} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{n.nutrient}</span>
                        <Badge
                          tone={
                            n.status === 'Optimal' ? 'green' : n.status === 'Low' ? 'amber' : 'sky'
                          }
                        >
                          {n.status}
                        </Badge>
                      </div>
                      <p className="font-mono text-sm font-bold text-forest-950 mt-1">
                        {n.value}{' '}
                        <span className="font-sans text-[11px] font-normal text-slate-500">
                          (target {n.target_min}–{n.target_max})
                        </span>
                      </p>
                    </div>
                  ))}
                  {result.extra_metrics?.map((em) => (
                    <div key={em.metric} className="rounded-xl bg-forest-50/60 border border-forest-100 p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-forest-950">{em.metric}</span>
                        <span className="font-mono font-bold text-forest-800">
                          {em.value} {em.unit} • {em.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </Card>
              </div>

              {/* Improvements & Suitable Crops */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6">
                  <h3 className="font-display text-base font-bold text-forest-950 mb-3">
                    Improvement Roadmap
                  </h3>
                  <ul className="space-y-2.5">
                    {result.improvement_suggestions.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                        <CheckCircle2 className="h-4 w-4 text-forest-600 shrink-0 mt-0.5" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-6">
                  <h3 className="font-display text-base font-bold text-forest-950 flex items-center gap-2 mb-3">
                    <Sprout className="h-4 w-4 text-forest-700" />
                    Suitable Crops (ML Cross-Check)
                  </h3>
                  <div className="space-y-2.5">
                    {result.suitable_crops.map((crop, idx) => (
                      <div
                        key={crop.crop}
                        className="flex items-center justify-between rounded-xl border border-forest-100 bg-forest-50/40 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-forest-950">
                            {idx + 1}. {crop.display_name}
                          </p>
                          <p className="text-[11px] text-slate-500">{crop.category}</p>
                        </div>
                        <Badge tone={idx === 0 ? 'green' : 'slate'}>
                          {crop.probability.toFixed(1)}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                  <Link
                    to="/crop-recommendation"
                    state={{
                      presetValues: {
                        nitrogen: Number(form.nitrogen),
                        phosphorus: Number(form.phosphorus),
                        potassium: Number(form.potassium),
                        ph: Number(form.ph),
                        temperature: Number(form.temperature),
                        humidity: Number(form.humidity),
                        rainfall: Number(form.rainfall),
                      },
                    }}
                    className="inline-block mt-4 text-xs font-bold text-forest-700 hover:underline"
                  >
                    Refine inside AI Crop Recommender →
                  </Link>
                </Card>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-xs text-slate-500 flex items-start gap-2">
                <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span>{result.disclaimer}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
