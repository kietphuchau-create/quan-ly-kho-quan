import { DEFAULT_ITEMS, DEFAULT_REPORTS, DEFAULT_SETTINGS } from '../data/seedData'

const STORAGE_KEYS = {
  items: 'qlkq_items_v1',
  reports: 'qlkq_reports_v1',
  settings: 'qlkq_settings_v3',
}

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('Lỗi lưu localStorage:', err)
  }
}

export function isApiConfigured() {
  return Boolean(API_URL)
}

export function loadInventoryState() {
  const items = readJSON(STORAGE_KEYS.items, null)
  const reports = readJSON(STORAGE_KEYS.reports, null)
  const settings = readJSON(STORAGE_KEYS.settings, null)

  return {
    items: Array.isArray(items) && items.length > 0 ? items : DEFAULT_ITEMS,
    reports: Array.isArray(reports) ? reports : DEFAULT_REPORTS,
    settings: settings ? { ...DEFAULT_SETTINGS, ...settings } : DEFAULT_SETTINGS,
  }
}

export function saveItems(items) {
  writeJSON(STORAGE_KEYS.items, items)
}

export function saveReports(reports) {
  writeJSON(STORAGE_KEYS.reports, reports)
}

export function saveSettings(settings) {
  writeJSON(STORAGE_KEYS.settings, settings)
}

export function resetAllData() {
  saveItems(DEFAULT_ITEMS)
  saveReports(DEFAULT_REPORTS)
  saveSettings(DEFAULT_SETTINGS)
  return {
    items: DEFAULT_ITEMS,
    reports: DEFAULT_REPORTS,
    settings: DEFAULT_SETTINGS,
  }
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${path}`)
  }
  return res.json()
}

export async function fetchRemoteState() {
  if (!API_URL) return null
  const data = await apiRequest('/api/state')
  if (Array.isArray(data.items) && data.items.length > 0) saveItems(data.items)
  if (Array.isArray(data.reports)) saveReports(data.reports)
  if (data.settings) saveSettings(data.settings)
  return data
}

export async function syncItemsRemote(items) {
  if (!API_URL) return
  await apiRequest('/api/items', {
    method: 'PUT',
    body: JSON.stringify({ items }),
  })
}

export async function syncReportCreateRemote(report, items) {
  if (!API_URL) return
  await apiRequest('/api/reports', {
    method: 'POST',
    body: JSON.stringify({ report, items }),
  })
}

export async function syncReportDeleteRemote(reportId) {
  if (!API_URL) return
  await apiRequest(`/api/reports/${encodeURIComponent(reportId)}`, {
    method: 'DELETE',
  })
}

export async function syncSettingsRemote(settings) {
  if (!API_URL) return
  await apiRequest('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ settings }),
  })
}

export async function syncResetRemote() {
  if (!API_URL) return null
  return apiRequest('/api/reset', { method: 'POST' })
}
