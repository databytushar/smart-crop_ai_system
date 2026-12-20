import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CloudSun,
  FlaskConical,
  History,
  ScanLine,
  Sprout,
  TestTube2,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { useAuth } from '../contexts/AuthContext'
import { fetchHistoryRecords } from '../services/historyService'
import { api } from '../services/api'

const PIE_COLORS = ['#15803d', '#0f4c2e', '#10b981', '#4ade80', '#86efac', '#047857']

export function DashboardPage() {
  const { user } = useAuth()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [weather, setWeather] = useState(null)
  const [modelMeta, setModelMeta] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const [items, meta] = await Promise.all([
          fetchHistoryRecords(user),
          api.modelInfo().catch(() => null),
        ])
        if (!active) return
        setHistory(items)
        setModelMeta(meta)
      } catch {
        if (active) setHistory([])
      } finally {
        if (active) setLoading(false)
      }

      try {
        const city = user?.farm_location?.trim() || 'Pune'
        const wx = await api.getWeather(city)
        if (active) setWeather(wx)
      } catch {
        if (active) setWeather(null)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user])

  const stats = useMemo(() => {
    const cropRecs = history.filter((h) => h.record_type === 'crop_prediction')
    const diseaseScans = history.filter((h) => h.record_type === 'disease_detection')
    const soilTests = history.filter((h) => h.record_type === 'soil_analysis')
    const fertRuns = history.filter((h) => h.record_type === 'fertilizer_recommendation')

    const soilScores = soilTests
      .map((s) => Number(s.result?.health_score))
      .filter((n) => !Number.isNaN(n))
    const avgSoil =
      soilScores.length > 0
        ? (soilScores.reduce((a, b) => a + b, 0) / soilScores.length).toFixed(0)
        : null

    // Crop distribution
    const cropCounts = {}
    cropRecs.forEach((c) => {
      const name = c.result?.display_name || c.title || 'Unknown'
      cropCounts[name] = (cropCounts[name] || 0) + 1
    })
    const cropDist = Object.entries(cropCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)

    // Activity over last 7 days
    const dailyMap = {}
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      dailyMap[key] = {
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        predictions: 0,
      }
    }
    history.forEach((h) => {
      const key = (h.created_at || '').slice(0, 10)
      if (dailyMap[key]) dailyMap[key].predictions += 1
    })

    // Breakdown by module
    const moduleBars = [
      { module: 'Crops', count: cropRecs.length },
      { module: 'Disease', count: diseaseScans.length },
      { module: 'Soil', count: soilTests.length },
      { module: 'Fertilizer', count: fertRuns.length },
    ]

    return {
      cropRecs,
      diseaseScans,
      soilTests,
      avgSoil,
      cropDist,
      activitySeries: Object.values(dailyMap),
      moduleBars,
      latestSoil: soilTests[0] || null,
    }
  }, [history])

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Grower'}`}
      subtitle="Overview of your crop recommendations, soil health checks, disease scans, and live weather"
    >
      {loading ? (
        <LoadingSpinner label="Loading your analytics workspace..." />
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Crop Predictions
                </p>
                <p className="mt-1.5 font-mono text-3xl font-bold text-forest-950">
                  {stats.cropRecs.length}
                </p>
                <p className="mt-1 text-xs text-forest-700 font-medium">
                  Model acc:{' '}
                  {modelMeta?.crop_model?.test_accuracy
                    ? `${(modelMeta.crop_model.test_accuracy * 100).toFixed(1)}%`
                    : 'Ready'}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700 border border-forest-100">
                <Sprout className="h-6 w-6" />
              </div>
            </Card>

            <Card className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Disease Scans
                </p>
                <p className="mt-1.5 font-mono text-3xl font-bold text-forest-950">
                  {stats.diseaseScans.length}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-medium">
                  {modelMeta?.disease_model?.is_real_model ? 'TensorFlow Active' : 'Demo Mode Labelled'}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-100">
                <ScanLine className="h-6 w-6" />
              </div>
            </Card>

            <Card className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Avg Soil Health
                </p>
                <p className="mt-1.5 font-mono text-3xl font-bold text-forest-950">
                  {stats.avgSoil !== null ? `${stats.avgSoil}` : '—'}
                  {stats.avgSoil !== null && (
                    <span className="text-base font-medium text-slate-400">/100</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-slate-500 font-medium">
                  {stats.soilTests.length} soil analysis record(s)
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                <TestTube2 className="h-6 w-6" />
              </div>
            </Card>

            <Card dark className="p-5 flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300/75">
                  Live Weather
                </p>
                <p className="mt-1.5 font-mono text-3xl font-bold text-white">
                  {weather ? `${weather.current.temperature}°C` : '—'}
                </p>
                <p className="mt-1 truncate text-xs text-emerald-200/80">
                  {weather ? `${weather.location.split(',')[0]} • ${weather.current.condition}` : 'Unavailable'}
                </p>
              </div>
              <Link
                to="/weather"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest-800/90 text-forest-300 hover:bg-forest-700 transition-colors"
              >
                <CloudSun className="h-6 w-6" />
              </Link>
            </Card>
          </div>

          {/* Quick Actions Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { to: '/crop-recommendation', label: 'New Crop Prediction', icon: Sprout, desc: 'Real ML classifier' },
              { to: '/disease-detection', label: 'Scan Leaf Image', icon: ScanLine, desc: 'Upload leaf photo' },
              { to: '/soil-analysis', label: 'Analyze Soil Sample', icon: TestTube2, desc: 'Score NPK & pH' },
              { to: '/fertilizer', label: 'Fertilizer Guide', icon: FlaskConical, desc: 'Safe nutrient plan' },
            ].map((act) => {
              const Icon = act.icon
              return (
                <Link
                  key={act.to}
                  to={act.to}
                  className="group flex items-center gap-3 rounded-2xl border border-emerald-950/10 bg-white px-4 py-3.5 shadow-soft hover:border-forest-300 hover:shadow-elevated transition-all"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-700 group-hover:bg-forest-700 group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-forest-950">{act.label}</p>
                    <p className="truncate text-xs text-slate-500">{act.desc}</p>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-forest-700" />
                    Activity Trend (Last 7 Days)
                  </h3>
                  <p className="text-xs text-slate-500">Your saved predictions and analyses per day</p>
                </div>
                <Badge tone="green">{history.length} total records</Badge>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.activitySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="agriFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="predictions"
                      name="Saved Actions"
                      stroke="#15803d"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#agriFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-6">
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-forest-950">
                  Recommended Crop Mix
                </h3>
                <p className="text-xs text-slate-500">Distribution across your crop predictions</p>
              </div>
              {stats.cropDist.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.cropDist}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                      >
                        {stats.cropDist.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap justify-center gap-2 -mt-3">
                    {stats.cropDist.map((item, idx) => (
                      <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        {item.name} ({item.value})
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center">
                  <BarChart width={260} height={180} data={stats.moduleBars}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="module" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#86efac" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </div>
              )}
            </Card>
          </div>

          {/* Bottom Split: Recent History + Latest Soil & Weather */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
                  <History className="h-5 w-5 text-forest-700" />
                  Recent Activity
                </h3>
                <Link
                  to="/history"
                  className="text-xs font-bold text-forest-700 hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {history.length === 0 ? (
                <EmptyState
                  icon={Sprout}
                  title="No predictions saved yet"
                  description="Run your first AI crop recommendation, soil analysis, or leaf scan to populate your personal analytics dashboard."
                  action={
                    <Link to="/crop-recommendation">
                      <Button>Run First Prediction</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-2.5 pr-4 font-semibold">Module</th>
                        <th className="py-2.5 pr-4 font-semibold">Result</th>
                        <th className="py-2.5 pr-4 font-semibold">Summary</th>
                        <th className="py-2.5 font-semibold text-right">Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {history.slice(0, 6).map((row) => (
                        <tr key={row.id} className="hover:bg-forest-50/40 transition-colors">
                          <td className="py-3 pr-4 whitespace-nowrap font-medium text-slate-600 capitalize">
                            {row.record_type.replace('_', ' ')}
                          </td>
                          <td className="py-3 pr-4 font-bold text-forest-950">{row.title}</td>
                          <td className="py-3 pr-4 text-slate-500 max-w-xs truncate">{row.summary}</td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <Badge tone={row.mode === 'demo' ? 'amber' : 'green'}>
                              {row.mode === 'demo' ? 'Demo' : row.mode === 'real_ml' ? 'ML' : 'Rule'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-4 p-6 flex flex-col justify-between gap-5">
              <div>
                <h3 className="font-display text-lg font-bold text-forest-950">
                  Weather Snapshot
                </h3>
                {weather ? (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-2xl bg-forest-50 border border-forest-100 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-forest-700">{weather.location}</p>
                        <p className="font-display text-2xl font-extrabold text-forest-950 mt-0.5">
                          {weather.current.temperature}°C
                        </p>
                        <p className="text-xs text-slate-600">{weather.current.condition}</p>
                      </div>
                      <CloudSun className="h-10 w-10 text-forest-600" />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                        <span className="text-slate-500">Humidity</span>
                        <p className="font-mono font-bold text-slate-900 mt-0.5">
                          {weather.current.humidity}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                        <span className="text-slate-500">7-Day Rain</span>
                        <p className="font-mono font-bold text-slate-900 mt-0.5">
                          {weather.weekly_rainfall_mm} mm
                        </p>
                      </div>
                    </div>
                    {weather.farming_advisories?.[0] && (
                      <p className="text-xs text-slate-600 bg-forest-50/50 border border-forest-100 rounded-xl p-3">
                        <strong className="text-forest-900">
                          {weather.farming_advisories[0].title}:
                        </strong>{' '}
                        {weather.farming_advisories[0].text}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    Visit Weather Forecast to check live regional conditions.
                  </p>
                )}
              </div>

              <Link to="/weather">
                <Button variant="secondary" className="w-full">
                  Open 7-Day Forecast
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
