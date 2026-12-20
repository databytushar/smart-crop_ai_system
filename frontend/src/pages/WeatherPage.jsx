import { useEffect, useState } from 'react'
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  MapPin,
  Search,
  Sun,
  Wind,
} from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

const QUICK_CITIES = ['Pune', 'Ludhiana', 'Bengaluru', 'Nashik', 'Coimbatore', 'Chicago', 'Nairobi']

function WeatherIcon({ kind, className = 'h-6 w-6' }) {
  switch (kind) {
    case 'clear':
      return <Sun className={className} />
    case 'partly-cloudy':
      return <CloudSun className={className} />
    case 'cloudy':
      return <Cloud className={className} />
    case 'drizzle':
      return <CloudDrizzle className={className} />
    case 'rain':
    case 'heavy-rain':
      return <CloudRain className={className} />
    case 'storm':
      return <CloudLightning className={className} />
    case 'snow':
      return <CloudSnow className={className} />
    case 'fog':
      return <CloudFog className={className} />
    default:
      return <CloudSun className={className} />
  }
}

export function WeatherPage() {
  const { user } = useAuth()
  const [query, setQuery] = useState(user?.farm_location?.trim() || 'Pune')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadWeather = async (loc) => {
    const clean = (loc || '').trim()
    if (!clean) {
      setError('Please enter a city or district name.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await api.getWeather(clean)
      setData(res)
    } catch (err) {
      setError(err.message)
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWeather(query)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    loadWeather(query)
  }

  return (
    <DashboardLayout
      title="Weather Information"
      subtitle="Live temperature, humidity, rainfall, hourly curves, and 7-day forecast via Open-Meteo API"
    >
      <div className="space-y-6">
        {/* Search Bar */}
        <Card className="p-5">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Enter city, town, or farming district (e.g. Nashik, Des Moines, Fresno)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
              />
            </div>
            <Button type="submit" loading={loading}>
              <MapPin className="h-4 w-4" />
              Fetch Forecast
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
              Popular regions:
            </span>
            {QUICK_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setQuery(city)
                  loadWeather(city)
                }}
                className="rounded-lg border border-forest-100 bg-forest-50/70 hover:bg-forest-100 px-2.5 py-1 text-xs font-semibold text-forest-900 transition-colors"
              >
                {city}
              </button>
            ))}
          </div>
        </Card>

        {loading && <LoadingSpinner label="Fetching live weather data from Open-Meteo..." />}

        {!loading && error && (
          <Card className="p-6 border-rose-200 bg-rose-50/80 text-rose-900 text-sm font-medium">
            {error}
          </Card>
        )}

        {!loading && data && (
          <div className="space-y-6 animate-fade-up">
            {/* Hero Weather Card */}
            <Card dark className="p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute inset-0 bg-agri-grid opacity-15" />
              <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <Badge tone="dark">{data.source}</Badge>
                  <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
                    <MapPin className="h-6 w-6 text-forest-400 shrink-0" />
                    {data.location}
                  </h2>
                  <p className="mt-1 text-xs text-emerald-200/70 font-mono">
                    {data.latitude}°, {data.longitude}° • {data.timezone}
                  </p>
                  <div className="mt-5 flex items-center gap-4">
                    <WeatherIcon kind={data.current.icon} className="h-14 w-14 text-forest-300" />
                    <div>
                      <p className="font-mono text-5xl font-extrabold leading-none">
                        {data.current.temperature}°C
                      </p>
                      <p className="mt-1.5 text-sm text-emerald-100">
                        {data.current.condition} • Feels like {data.current.feels_like}°C
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 shrink-0">
                  {[
                    { icon: Droplets, label: 'Humidity', value: `${data.current.humidity}%` },
                    { icon: CloudRain, label: 'Current Rain', value: `${data.current.rainfall_mm} mm` },
                    { icon: Wind, label: 'Wind Speed', value: `${data.current.wind_speed_kmh} km/h` },
                    { icon: Cloud, label: '7-Day Rain', value: `${data.weekly_rainfall_mm} mm` },
                  ].map((item) => {
                    const Icon = item.icon
                    return (
                      <div
                        key={item.label}
                        className="rounded-2xl bg-forest-900/90 border border-forest-800 px-4 py-3 min-w-[130px]"
                      >
                        <div className="flex items-center gap-1.5 text-emerald-300/75 text-xs">
                          <Icon className="h-3.5 w-3.5" />
                          {item.label}
                        </div>
                        <p className="mt-1 font-mono text-lg font-bold text-white">{item.value}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Card>

            {/* Advisories */}
            {data.farming_advisories?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.farming_advisories.map((adv) => (
                  <Card
                    key={adv.title}
                    className={`p-4 border-l-4 ${
                      adv.level === 'warning'
                        ? 'border-l-amber-500 bg-amber-50/40'
                        : adv.level === 'info'
                          ? 'border-l-sky-500 bg-sky-50/30'
                          : 'border-l-forest-600 bg-forest-50/40'
                    }`}
                  >
                    <p className="font-display text-sm font-bold text-forest-950">{adv.title}</p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{adv.text}</p>
                  </Card>
                ))}
              </div>
            )}

            {/* Hourly Temperature & Rainfall Chart */}
            <Card className="p-6">
              <h3 className="font-display text-lg font-bold text-forest-950 mb-1">
                24-Hour Temperature &amp; Rainfall Outlook
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Plan irrigation, spraying, and drying windows across the next day
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={data.hourly}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#475569' }} interval={2} />
                    <YAxis
                      yAxisId="temp"
                      unit="°C"
                      tick={{ fontSize: 11, fill: '#15803d' }}
                    />
                    <YAxis
                      yAxisId="rain"
                      orientation="right"
                      unit="mm"
                      tick={{ fontSize: 11, fill: '#0284c7' }}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '12px' }}
                    />
                    <Bar
                      yAxisId="rain"
                      dataKey="rainfall"
                      name="Rainfall (mm)"
                      fill="#7dd3fc"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line
                      yAxisId="temp"
                      type="monotone"
                      dataKey="temperature"
                      name="Temp (°C)"
                      stroke="#15803d"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* 7-Day Forecast Grid */}
            <div>
              <h3 className="font-display text-lg font-bold text-forest-950 mb-3">
                7-Day Forecast
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {data.daily.map((day, idx) => {
                  const dateObj = new Date(`${day.date}T00:00:00`)
                  const label =
                    idx === 0
                      ? 'Today'
                      : dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                  return (
                    <Card
                      key={day.date}
                      className={`p-4 flex flex-col items-center text-center gap-2 ${
                        idx === 0 ? 'border-forest-300 bg-forest-50/60' : ''
                      }`}
                    >
                      <p className="text-xs font-bold text-forest-950">{label}</p>
                      <WeatherIcon kind={day.icon} className="h-8 w-8 text-forest-700 my-1" />
                      <p className="text-[11px] font-medium text-slate-500 leading-tight min-h-[28px]">
                        {day.condition}
                      </p>
                      <div className="font-mono text-sm font-bold text-forest-950">
                        {day.temp_max}° <span className="text-slate-400 font-normal">/ {day.temp_min}°</span>
                      </div>
                      <div className="w-full pt-2 border-t border-slate-100 text-[11px] text-sky-700 font-semibold flex items-center justify-center gap-1">
                        <Droplets className="h-3 w-3" />
                        {day.rain_probability}% • {day.rainfall_mm}mm
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
