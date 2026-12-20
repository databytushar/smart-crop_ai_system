import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Droplets,
  Search,
  Sparkles,
  Thermometer,
} from 'lucide-react'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { EmptyState } from '../components/ui/EmptyState'
import { api } from '../services/api'

export function CropInfoPage() {
  const navigate = useNavigate()
  const [crops, setCrops] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .getCrops({ search, category })
      .then((res) => {
        if (!active) return
        setCrops(res.crops || [])
        if (res.categories?.length) setCategories(res.categories)
      })
      .catch(() => {
        if (active) setCrops([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [search, category])

  const openInRecommender = (crop) => {
    const mid = (pair) => Math.round((pair[0] + pair[1]) / 2)
    setSelected(null)
    navigate('/crop-recommendation', {
      state: {
        cropName: crop.display_name,
        presetValues: {
          nitrogen: mid(crop.optimal.nitrogen),
          phosphorus: mid(crop.optimal.phosphorus),
          potassium: mid(crop.optimal.potassium),
          temperature: mid(crop.optimal.temperature),
          humidity: mid(crop.optimal.humidity),
          ph: Number(((crop.optimal.ph[0] + crop.optimal.ph[1]) / 2).toFixed(1)),
          rainfall: mid(crop.optimal.rainfall),
        },
      },
    })
  }

  return (
    <DashboardLayout
      title="Crop Information Library"
      subtitle="Agronomic reference guide covering all 22 crops supported by our Scikit-learn model"
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card className="p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="relative flex-1 max-w-lg min-w-[240px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search crops, seasons, or names..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  category === cat
                    ? 'bg-forest-700 text-white border-forest-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-forest-300'
                }`}
              >
                {cat === 'all' ? 'All Crops' : cat}
              </button>
            ))}
          </div>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading crop encyclopedia..." />
        ) : crops.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No matching crops found"
            description="Try adjusting your search query or switching back to All Crops."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setCategory('all')
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-fade-in">
            {crops.map((crop) => (
              <Card
                key={crop.key}
                hover
                className="p-6 flex flex-col cursor-pointer"
                onClick={() => setSelected(crop)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold text-forest-950">
                      {crop.display_name}
                    </h3>
                    <p className="text-xs italic text-slate-500 mt-0.5">{crop.scientific_name}</p>
                  </div>
                  <Badge tone="green">{crop.category}</Badge>
                </div>

                <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-3 flex-1">
                  {crop.summary}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Thermometer className="h-3 w-3" /> Temp
                    </span>
                    <p className="font-mono font-semibold text-forest-950 mt-0.5">
                      {crop.optimal.temperature[0]}–{crop.optimal.temperature[1]}°C
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Droplets className="h-3 w-3" /> Water
                    </span>
                    <p className="font-semibold text-forest-950 mt-0.5 truncate">
                      {crop.water_need}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> pH
                    </span>
                    <p className="font-mono font-semibold text-forest-950 mt-0.5">
                      {crop.optimal.ph[0]}–{crop.optimal.ph[1]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelected(crop)
                  }}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-forest-700 hover:text-forest-900"
                >
                  View full profile <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Crop Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.display_name}
        subtitle={
          selected
            ? `${selected.scientific_name} • ${selected.category} • ${selected.season}`
            : ''
        }
      >
        {selected && (
          <div className="space-y-5">
            <p className="text-sm text-slate-700 leading-relaxed">{selected.summary}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { label: 'Duration', val: selected.duration },
                { label: 'Water Need', val: selected.water_need },
                { label: 'Optimal pH', val: `${selected.optimal.ph[0]} – ${selected.optimal.ph[1]}` },
                { label: 'Rainfall', val: `${selected.optimal.rainfall[0]}–${selected.optimal.rainfall[1]} mm` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-forest-50 border border-forest-100 p-3">
                  <span className="text-slate-500">{stat.label}</span>
                  <p className="font-bold text-forest-950 mt-0.5">{stat.val}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 text-xs">
              <p className="font-bold text-slate-900 mb-2">Optimal NPK &amp; Climate Window</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-slate-700">
                <span>N: {selected.optimal.nitrogen[0]}–{selected.optimal.nitrogen[1]}</span>
                <span>P: {selected.optimal.phosphorus[0]}–{selected.optimal.phosphorus[1]}</span>
                <span>K: {selected.optimal.potassium[0]}–{selected.optimal.potassium[1]}</span>
                <span>Temp: {selected.optimal.temperature[0]}–{selected.optimal.temperature[1]}°C</span>
                <span>Hum: {selected.optimal.humidity[0]}–{selected.optimal.humidity[1]}%</span>
              </div>
              <p className="mt-2.5 font-sans text-slate-600">
                <strong>Soil Preference:</strong> {selected.soil_type}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <h4 className="font-display font-bold text-sm text-forest-950 mb-2">
                  Growing Tips
                </h4>
                <ul className="space-y-1.5 text-slate-600">
                  {selected.growing_tips.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-display font-bold text-sm text-forest-950 mb-2">
                  Fertilizer Notes
                </h4>
                <ul className="space-y-1.5 text-slate-600">
                  {selected.fertilizer_notes.map((n) => (
                    <li key={n}>• {n}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-xs text-slate-600 border-t border-slate-100 pt-4">
              <p>
                <strong className="text-slate-900">Common Diseases to Monitor:</strong>{' '}
                {selected.common_diseases.join(', ')}
              </p>
              <p className="mt-1">
                <strong className="text-slate-900">Storage Advice:</strong> {selected.storage_tips}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button onClick={() => openInRecommender(selected)}>
                <Sparkles className="h-4 w-4" />
                Test Profile in AI Recommender
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  )
}
