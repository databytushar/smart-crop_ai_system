import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Info,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { DashboardLayout } from '../components/Layout/DashboardLayout'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../services/api'
import { saveHistoryRecord } from '../services/historyService'

export function DiseaseDetectionPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const inputRef = useRef(null)

  const [modelStatus, setModelStatus] = useState(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    api
      .modelInfo()
      .then((res) => setModelStatus(res.disease_model))
      .catch(() => setModelStatus(null))
  }, [])

  const acceptFile = (picked) => {
    setError('')
    setResult(null)
    if (!picked) return
    const valid = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!valid.includes(picked.type)) {
      setError('Please select a JPG, PNG, or WebP leaf image.')
      return
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('Image size must be under 10 MB.')
      return
    }
    setFile(picked)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(URL.createObjectURL(picked))
  }

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please upload a plant leaf image first.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const data = await api.predictDisease(file)
      setResult(data)
      notify(
        data.is_demo
          ? 'Demo Mode preview generated (no trained weights loaded).'
          : `Detected: ${data.disease_name}`,
        data.is_demo ? 'info' : 'success'
      )

      if (user) {
        try {
          await saveHistoryRecord(user, {
            record_type: 'disease_detection',
            title: data.disease_name,
            summary: data.is_demo
              ? `DEMO MODE preview • ${data.filename}`
              : `${data.confidence}% confidence • ${data.filename}`,
            inputs: { filename: data.filename, image_metrics: data.image_metrics },
            result: {
              predicted_class: data.predicted_class,
              disease_name: data.disease_name,
              severity: data.severity,
              confidence: data.confidence,
              is_demo: data.is_demo,
            },
            mode: data.mode,
          })
        } catch {
          // ignore non-critical save failure
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const clearImage = () => {
    setFile(null)
    if (preview) URL.revokeObjectURL(preview)
    setPreview('')
    setResult(null)
    setError('')
  }

  const isDemoMode = modelStatus ? !modelStatus.is_real_model : true

  return (
    <DashboardLayout
      title="Plant Disease Detection"
      subtitle="Upload a crop leaf image for TensorFlow screening or clearly labelled Demo Mode preview"
    >
      <div className="space-y-6">
        {/* Transparent Model Mode Banner */}
        <div
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isDemoMode
              ? 'border-amber-300 bg-amber-50/90 text-amber-950'
              : 'border-forest-200 bg-forest-50 text-forest-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {isDemoMode ? (
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-forest-700 shrink-0 mt-0.5" />
            )}
            <div className="text-sm">
              <p className="font-bold">
                {isDemoMode
                  ? 'Demo Mode Active — Real TensorFlow Weights Not Loaded'
                  : 'Trained TensorFlow / Keras Model Active'}
              </p>
              <p className="text-xs mt-1 leading-relaxed opacity-85">
                {modelStatus?.reason ||
                  'Checking TensorFlow model status from backend. In Demo Mode, results are illustrative previews based on basic pixel color ratios and never pretended to be neural AI diagnoses.'}
              </p>
            </div>
          </div>
          <Badge tone={isDemoMode ? 'amber' : 'green'} className="self-start sm:self-center">
            {isDemoMode ? 'DEMO MODE' : 'REAL DL MODEL'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Upload Panel */}
          <Card className="xl:col-span-5 p-6 h-fit">
            <h2 className="font-display text-lg font-bold text-forest-950 mb-1">
              Upload Leaf Image
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              JPG, PNG, or WebP up to 10 MB • Use a crisp, well-lit photo of a single leaf
            </p>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => acceptFile(e.target.files?.[0])}
              className="hidden"
            />

            {!preview ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragActive(false)
                  acceptFile(e.dataTransfer.files?.[0])
                }}
                onClick={() => inputRef.current?.click()}
                className={`cursor-pointer rounded-3xl border-2 border-dashed p-10 flex flex-col items-center justify-center text-center transition-all min-h-[280px] ${
                  dragActive
                    ? 'border-forest-600 bg-forest-50'
                    : 'border-forest-200 bg-forest-50/40 hover:border-forest-400 hover:bg-forest-50'
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white border border-forest-200 text-forest-700 shadow-sm mb-4">
                  <ImagePlus className="h-7 w-7" />
                </div>
                <p className="font-display font-bold text-forest-950">
                  Drag &amp; drop a leaf image here
                </p>
                <p className="mt-1 text-xs text-slate-500">or click to browse from your device</p>
              </div>
            ) : (
              <div className="relative rounded-3xl overflow-hidden border border-emerald-950/10 bg-slate-950">
                <img src={preview} alt="Uploaded leaf preview" className="w-full max-h-80 object-cover" />
                {loading && (
                  <div className="absolute inset-0 bg-forest-950/40 flex items-center justify-center">
                    <div className="absolute left-0 right-0 h-1 bg-forest-400 shadow-[0_0_20px_#4ade80] animate-scan-line" />
                    <Badge tone="dark" className="relative z-10 px-4 py-1.5 text-sm">
                      <ScanLine className="h-4 w-4 animate-pulse" />
                      Analyzing Leaf Pixels...
                    </Badge>
                  </div>
                )}
                <button
                  onClick={clearImage}
                  className="absolute top-3 right-3 rounded-xl bg-white/90 hover:bg-rose-50 text-slate-700 hover:text-rose-700 p-2 shadow-sm transition-colors"
                  aria-label="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}

            {file && (
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                <span className="truncate font-medium text-slate-700">{file.name}</span>
                <span className="shrink-0 ml-2 font-mono">{(file.size / 1024).toFixed(0)} KB</span>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <Button
              size="lg"
              className="w-full mt-5"
              onClick={handleAnalyze}
              loading={loading}
              disabled={!file}
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'Analyzing Image...' : isDemoMode ? 'Run Demo Preview Analysis' : 'Detect Plant Disease'}
            </Button>
          </Card>

          {/* Results Panel */}
          <div className="xl:col-span-7 space-y-6">
            {!result ? (
              <Card className="p-8 min-h-[380px] flex flex-col justify-between bg-gradient-to-br from-white to-forest-50/40">
                <div className="flex flex-col sm:flex-row gap-6 items-center">
                  <img
                    src="/images/disease-leaf.jpg"
                    alt="Reference healthy leaf"
                    className="w-full sm:w-52 h-36 object-cover rounded-2xl border border-forest-100 shadow-sm shrink-0"
                  />
                  <div>
                    <Badge tone="green">Photography Tips</Badge>
                    <h3 className="mt-2 font-display text-xl font-bold text-forest-950">
                      Capture clear diagnostic photos
                    </h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <li>• Fill most of the frame with one flat leaf surface.</li>
                      <li>• Use indirect daylight — avoid harsh shadows or flash glare.</li>
                      <li>• Keep backgrounds plain and hold the camera steady.</li>
                    </ul>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-white border border-slate-200 p-4 text-xs text-slate-600 flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-forest-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Enabling the Real TensorFlow Model:</strong>{' '}
                    Create a Python 3.10–3.12 virtualenv, install{' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">
                      backend/requirements-optional.txt
                    </code>
                    , and run{' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">
                      python -m app.ml.train_disease_model --data-dir /path/to/plantvillage
                    </code>
                    .
                  </div>
                </div>
              </Card>
            ) : (
              <div className="space-y-6 animate-fade-up">
                <Card className="p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={result.is_demo ? 'amber' : 'green'}>
                        {result.is_demo ? 'DEMO PREVIEW — NOT REAL AI' : 'TensorFlow Prediction'}
                      </Badge>
                      <Badge tone={result.severity === 'High' ? 'rose' : result.severity === 'None' ? 'green' : 'amber'}>
                        Severity: {result.severity}
                      </Badge>
                    </div>
                    {result.confidence_supported && result.confidence !== null && (
                      <span className="font-mono text-2xl font-extrabold text-forest-700">
                        {result.confidence}%
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-forest-950">
                    {result.disease_name}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">Reference host: {result.plant}</p>

                  {result.is_demo && result.demo_notice && (
                    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1.5">
                      <p className="font-bold flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 text-amber-700" />
                        {result.demo_notice.title}
                      </p>
                      <p>{result.demo_notice.rationale}</p>
                      <p className="opacity-80">
                        Confidence score is intentionally hidden in Demo Mode so mock output is
                        never confused with real neural network confidence.
                      </p>
                    </div>
                  )}

                  {/* Real Measured Image Pixel Metrics */}
                  {result.image_metrics && (
                    <div className="mt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Measured Image Color Distribution ({result.image_metrics.width}×{result.image_metrics.height}px)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        {[
                          { label: 'Green Foliage', val: `${result.image_metrics.green_pct}%`, color: 'bg-forest-500' },
                          { label: 'Yellow Tones', val: `${result.image_metrics.yellow_pct}%`, color: 'bg-amber-400' },
                          { label: 'Brown / Dark', val: `${result.image_metrics.brown_pct}%`, color: 'bg-amber-800' },
                          { label: 'Pale / White', val: `${result.image_metrics.pale_pct}%`, color: 'bg-slate-300' },
                        ].map((m) => (
                          <div key={m.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                            <div className="flex items-center gap-1.5">
                              <span className={`h-2.5 w-2.5 rounded-full ${m.color}`} />
                              <span className="text-slate-500">{m.label}</span>
                            </div>
                            <p className="font-mono font-bold text-slate-900 mt-1 text-sm">{m.val}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-5">
                    <h3 className="font-display text-sm font-bold text-forest-950 uppercase tracking-wider mb-3">
                      Possible Symptoms
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {result.symptoms.map((s) => (
                        <li key={s} className="flex items-start gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-display text-sm font-bold text-forest-950 uppercase tracking-wider mb-3">
                      General Treatment
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {result.treatment.map((t) => (
                        <li key={t} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-forest-600 mt-0.5 shrink-0" />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-display text-sm font-bold text-forest-950 uppercase tracking-wider mb-3">
                      Prevention Steps
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                      {result.prevention.map((p) => (
                        <li key={p} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>

                <p className="text-xs text-slate-500 bg-white border border-slate-200 rounded-xl p-3.5">
                  {result.disclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
