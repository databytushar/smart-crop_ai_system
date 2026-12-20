import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Leaf,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { saveHistoryRecord } from '../services/historyService'

const STAGES = ['Pre-Sowing / Basal', 'Vegetative', 'Flowering / Fruit Set', 'Maturation']
const TEXTURES = ['Loam', 'Clay', 'Sandy', 'Silt', 'Peaty']

export function FertilizerPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const location = useLocation()

  const [crops, setCrops] = useState([])
  const [form, setForm] = useState({
    crop: 'rice',
    nitrogen: 45,
    phosphorus: 38,
    potassium: 36,
    ph: 6.3,
    soil_texture: 'Loam',
    growth_stage: 'Vegetative',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    api
      .getCrops()
      .then((res) => setCrops(res.crops || []))
      .catch(() => setCrops([]))
  }, [])

  useEffect(() => {
    if (location.state?.crop) {
      setForm((prev) => ({
        ...prev,
        crop: location.state.crop,
        nitrogen: location.state.nitrogen ?? prev.nitrogen,
        phosphorus: location.state.phosphorus ?? prev.phosphorus,
        potassium: location.state.potassium ?? prev.potassium,
        ph: location.state.ph ?? prev.ph,
      }))
    }
  }, [location.state])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = {
        crop: form.crop,
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        soil_texture: form.soil_texture,
        growth_stage: form.growth_stage,
      }
      const data = await api.recommendFertilizer(payload)
      setResult(data)
      notify(`Fertilizer guidance ready for ${data.crop_display_name}`, 'success')

      if (user) {
        try {
          await saveHistoryRecord(user, {
            record_type: 'fertilizer_recommendation',
            title: `${data.crop_display_name} Nutrient Plan`,
            summary: `${data.growth_stage} • N=${payload.nitrogen} P=${payload.phosphorus} K=${payload.potassium} pH=${payload.ph}`,
            inputs: payload,
            result: {
              crop: data.crop,
              crop_display_name: data.crop_display_name,
              growth_stage: data.growth_stage,
            },
            mode: 'rule',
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

  const chartData =
    result?.nutrient_gaps?.map((g) => ({
      name: g.symbol,
      Current: g.current,
      TargetMid: g.target_mid,
    })) || []

  return (
    <DashboardLayout
      title="Fertilizer Recommendation"
      subtitle="Nutrient deficit analysis with conventional & organic options — built with dosage safety guardrails"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-forest-200 bg-forest-50 p-4 flex items-start gap-3 text-forest-950 text-xs leading-relaxed">
          <ShieldCheck className="h-5 w-5 text-forest-700 shrink-0 mt-0.5" />
          <div>
            <strong>Dosage Safety Commitment:</strong> Smart Crop AI recommends suitable{' '}
            <em>nutrient categories and organic/conventional fertilizer types</em> along with safe
            timing guidance — never unsupported fixed kg/acre chemical dosages. Always confirm
            exact application rates with a certified local soil lab.
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <Card className="xl:col-span-5 p-6 h-fit">
            <h2 className="font-display text-lg font-bold text-forest-950 mb-4 flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-forest-700" />
              Crop &amp; Soil Inputs
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Target Crop
                </label>
                <select
                  value={form.crop}
                  onChange={(e) => setForm((f) => ({ ...f, crop: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
                >
                  {crops.length > 0 ? (
                    crops.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.display_name} ({c.category})
                      </option>
                    ))
                  ) : (
                    <option value="rice">Rice</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Current N"
                  type="number"
                  min="0"
                  max="250"
                  value={form.nitrogen}
                  onChange={(e) => setForm((f) => ({ ...f, nitrogen: e.target.value }))}
                  required
                />
                <Input
                  label="Current P"
                  type="number"
                  min="0"
                  max="250"
                  value={form.phosphorus}
                  onChange={(e) => setForm((f) => ({ ...f, phosphorus: e.target.value }))}
                  required
                />
                <Input
                  label="Current K"
                  type="number"
                  min="0"
                  max="300"
                  value={form.potassium}
                  onChange={(e) => setForm((f) => ({ ...f, potassium: e.target.value }))}
                  required
                />
                <Input
                  label="Soil pH"
                  type="number"
                  min="0"
                  max="14"
                  step="0.1"
                  value={form.ph}
                  onChange={(e) => setForm((f) => ({ ...f, ph: e.target.value }))}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Growth Stage
                </label>
                <select
                  value={form.growth_stage}
                  onChange={(e) => setForm((f) => ({ ...f, growth_stage: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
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
                      onClick={() => setForm((f) => ({ ...f, soil_texture: tex }))}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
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

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" loading={loading}>
                <Sparkles className="h-4 w-4" />
                Generate Nutrient Guidance
              </Button>
            </form>
          </Card>

          <div className="xl:col-span-7 space-y-6">
            {!result ? (
              <Card className="p-10 min-h-[420px] flex flex-col items-center justify-center text-center bg-gradient-to-br from-white to-forest-50/40">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest-100 text-forest-700 mb-5">
                  <FlaskConical className="h-8 w-8" />
                </div>
                <h3 className="font-display text-2xl font-extrabold text-forest-950">
                  Balance Soil Nutrients Safely
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
                  Select a target crop and enter your current NPK &amp; pH levels to see nutrient
                  deficits, organic alternatives, and stage-aware application practices.
                </p>
              </Card>
            ) : (
              <div className="space-y-6 animate-fade-up">
                {/* Chart */}
                <Card className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-forest-950">
                        {result.crop_display_name} — Current vs Reference Target
                      </h3>
                      <p className="text-xs text-slate-500">
                        Stage: {result.growth_stage} • Soil: {result.soil_texture} • pH {result.ph}
                      </p>
                    </div>
                    <Badge tone="green">{result.category}</Badge>
                  </div>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="Current" name="Your Soil" fill="#0f4c2e" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="TargetMid" name="Crop Reference Mid" fill="#4ade80" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {/* Gap Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {result.nutrient_gaps.map((g) => (
                    <Card key={g.symbol} className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-forest-950">{g.nutrient}</span>
                        <Badge
                          tone={
                            g.status === 'Balanced'
                              ? 'green'
                              : g.status === 'Deficit'
                                ? 'amber'
                                : 'sky'
                          }
                        >
                          {g.status}
                        </Badge>
                      </div>
                      <p className="mt-2 font-mono text-2xl font-bold text-forest-950">
                        {g.current}
                        <span className="text-xs font-sans font-normal text-slate-400 ml-1.5">
                          ref {g.target_min}–{g.target_max}
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{g.summary}</p>
                    </Card>
                  ))}
                </div>

                {/* pH Warnings */}
                {result.ph_warnings?.length > 0 && (
                  <Card className="p-5 border-amber-200 bg-amber-50/70">
                    <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      pH Uptake Advisory
                    </p>
                    {result.ph_warnings.map((w) => (
                      <p key={w} className="text-xs text-amber-900/90 leading-relaxed">
                        {w}
                      </p>
                    ))}
                  </Card>
                )}

                {/* Fertilizer Options */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Card className="p-5">
                    <h4 className="font-display text-sm font-bold uppercase tracking-wider text-forest-950 mb-3">
                      Conventional Sources (If Deficient)
                    </h4>
                    {result.conventional_options.length === 0 ? (
                      <p className="text-xs text-slate-600">
                        No macronutrient deficits detected against reference ranges — avoid adding
                        extra synthetic inputs right now.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {result.conventional_options.map((opt) => (
                          <div key={opt.nutrient} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-slate-900">{opt.nutrient}</span>
                              <Badge tone={opt.priority === 'High' ? 'rose' : 'amber'}>
                                {opt.priority}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-600">{opt.examples}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <h4 className="font-display text-sm font-bold uppercase tracking-wider text-forest-950 mb-3 flex items-center gap-1.5">
                      <Leaf className="h-4 w-4 text-forest-600" />
                      Organic &amp; Bio Alternatives
                    </h4>
                    {result.organic_options.length === 0 ? (
                      <p className="text-xs text-slate-600">
                        Maintain soil health with seasonal compost, mulching, and legume cover crops.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {result.organic_options.map((opt) => (
                          <div key={opt.nutrient} className="rounded-xl bg-forest-50/70 border border-forest-100 p-3">
                            <span className="text-xs font-bold text-forest-950">{opt.nutrient}</span>
                            <p className="text-xs text-forest-900/80 mt-1">{opt.examples}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>

                <Card className="p-6">
                  <h4 className="font-display text-base font-bold text-forest-950 mb-3">
                    General Application Best Practices
                  </h4>
                  <ul className="space-y-2">
                    {result.application_guidance.map((tip) => (
                      <li key={tip} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                        <CheckCircle2 className="h-4 w-4 text-forest-600 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                    {result.safety_notice}
                  </p>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
