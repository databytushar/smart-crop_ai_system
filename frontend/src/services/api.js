const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

const DEMO_TOKEN_KEY = 'smartcrop_demo_token'

export function getStoredToken() {
  try {
    return localStorage.getItem(DEMO_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(DEMO_TOKEN_KEY, token)
    else localStorage.removeItem(DEMO_TOKEN_KEY)
  } catch {
    // ignore storage quota errors
  }
}

async function request(path, options = {}, authToken = null) {
  const token = authToken ?? getStoredToken()
  const headers = { ...(options.headers || {}) }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new Error(
      'Cannot connect to the Smart Crop AI backend API. Make sure FastAPI is running on http://127.0.0.1:8000.'
    )
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    const detail =
      (data && (data.detail || data.message)) ||
      (Array.isArray(data?.detail) ? data.detail.map((d) => d.msg).join(', ') : null) ||
      `Request failed (${res.status})`
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail))
  }
  return data
}

export const api = {
  health: () => request('/health'),
  modelInfo: () => request('/model/info'),
  predictCrop: (payload) =>
    request('/predict/crop', { method: 'POST', body: JSON.stringify(payload) }),
  predictDisease: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return request('/predict/disease', { method: 'POST', body: fd })
  },
  analyzeSoil: (payload) =>
    request('/analyze/soil', { method: 'POST', body: JSON.stringify(payload) }),
  recommendFertilizer: (payload) =>
    request('/recommend/fertilizer', { method: 'POST', body: JSON.stringify(payload) }),
  getWeather: (location) =>
    request(`/weather?location=${encodeURIComponent(location)}`),
  getCrops: ({ search = '', category = 'all' } = {}) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category && category !== 'all') params.set('category', category)
    return request(`/crops?${params.toString()}`)
  },
  getCropDetail: (cropKey) => request(`/crops/${encodeURIComponent(cropKey)}`),
  submitContact: (payload) =>
    request('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  demoRegister: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  demoLogin: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  demoMe: (token) => request('/auth/me', {}, token),
  listHistory: (recordType = '', token = null) =>
    request(
      `/history${recordType ? `?record_type=${encodeURIComponent(recordType)}` : ''}`,
      {},
      token
    ),
  createHistory: (payload, token = null) =>
    request('/history', { method: 'POST', body: JSON.stringify(payload) }, token),
  deleteHistory: (id, token = null) =>
    request(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),
  clearHistory: (token = null) =>
    request('/history', { method: 'DELETE' }, token),
}
