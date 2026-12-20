import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  Eye,
  History,
  Search,
  Trash2,
} from 'lucide-react'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import {
  clearAllHistoryRecords,
  deleteHistoryRecord,
  fetchHistoryRecords,
} from '../services/historyService'

const TABS = [
  { key: '', label: 'All Records' },
  { key: 'crop_prediction', label: 'Crop Predictions' },
  { key: 'disease_detection', label: 'Disease Scans' },
  { key: 'soil_analysis', label: 'Soil Analyses' },
  { key: 'fertilizer_recommendation', label: 'Fertilizer Guides' },
]

export function HistoryPage() {
  const { user, authMode } = useAuth()
  const { notify } = useToast()

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const items = await fetchHistoryRecords(user, tab)
      setRecords(items)
    } catch (err) {
      notify(err.message || 'Could not load prediction history.', 'error')
      setRecords([])
    } finally {
      setLoading(false)
    }
  }, [user, tab, notify])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return records
    return records.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.record_type.toLowerCase().includes(q)
    )
  }, [records, search])

  const handleDelete = async (id) => {
    try {
      await deleteHistoryRecord(user, id)
      setRecords((prev) => prev.filter((r) => r.id !== id))
      if (selected?.id === id) setSelected(null)
      notify('Record deleted.', 'success')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const handleClearAll = async () => {
    if (!window.confirm('Clear all saved prediction history records? This cannot be undone.')) return
    try {
      await clearAllHistoryRecords(user)
      setRecords([])
      notify('Prediction history cleared.', 'info')
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const exportCsv = () => {
    if (filtered.length === 0) return
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = ['Date', 'Type', 'Title', 'Summary', 'Mode']
    const rows = filtered.map((r) => [
      new Date(r.created_at).toLocaleString(),
      r.record_type,
      r.title,
      r.summary,
      r.mode,
    ])
    const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `smartcrop-history-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('CSV exported!', 'success')
  }

  return (
    <DashboardLayout
      title="Prediction History"
      subtitle={`Private account log synced via ${
        authMode === 'firebase' ? 'Cloud Firestore' : 'Local Demo SQLite DB'
      }`}
    >
      <div className="space-y-6">
        <Card className="p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TABS.map((t) => (
                <button
                  key={t.label}
                  onClick={() => setTab(t.key)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors ${
                    tab === t.key
                      ? 'bg-forest-700 text-white border-forest-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-forest-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={handleClearAll}
                disabled={records.length === 0}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </Button>
            </div>
          </div>

          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter history by crop, disease, or summary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
            />
          </div>
        </Card>

        {loading ? (
          <LoadingSpinner label="Loading saved history..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={History}
            title="No records found"
            description="Run crop recommendations, leaf scans, soil analyses, or fertilizer plans while signed in to save them privately here."
            action={
              <Link to="/crop-recommendation">
                <Button>Open Crop Recommender</Button>
              </Link>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-forest-50/60 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3.5 px-5 font-semibold">Date</th>
                    <th className="py-3.5 px-4 font-semibold">Type</th>
                    <th className="py-3.5 px-4 font-semibold">Title</th>
                    <th className="py-3.5 px-4 font-semibold">Summary</th>
                    <th className="py-3.5 px-4 font-semibold">Mode</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((rec) => (
                    <tr key={rec.id} className="hover:bg-forest-50/35 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap text-xs font-mono text-slate-500">
                        {new Date(rec.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-slate-700 capitalize">
                        {rec.record_type.replace('_', ' ')}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-forest-950 whitespace-nowrap">
                        {rec.title}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {rec.summary}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={rec.mode === 'demo' ? 'amber' : 'green'}>
                          {rec.mode === 'demo'
                            ? 'Demo'
                            : rec.mode === 'real_ml'
                              ? 'Real ML'
                              : rec.mode === 'real_dl'
                                ? 'Real DL'
                                : 'Agronomy'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setSelected(rec)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-forest-100 hover:text-forest-800 transition-colors"
                            aria-label="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(rec.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                            aria-label="Delete record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title}
        subtitle={
          selected
            ? `${selected.record_type.replace('_', ' ')} • ${new Date(
                selected.created_at
              ).toLocaleString()}`
            : ''
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-forest-50 border border-forest-100 p-4">
              <p className="font-bold text-forest-950 mb-1">Summary</p>
              <p className="text-slate-700">{selected.summary}</p>
            </div>

            <div>
              <p className="font-bold text-slate-900 mb-1.5 uppercase tracking-wider text-[11px]">
                Submitted Inputs
              </p>
              <pre className="rounded-xl bg-slate-950 text-emerald-200 p-4 overflow-x-auto font-mono text-[11px]">
                {JSON.stringify(selected.inputs, null, 2)}
              </pre>
            </div>

            <div>
              <p className="font-bold text-slate-900 mb-1.5 uppercase tracking-wider text-[11px]">
                Saved Result
              </p>
              <pre className="rounded-xl bg-slate-950 text-emerald-200 p-4 overflow-x-auto font-mono text-[11px]">
                {JSON.stringify(selected.result, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  )
}
