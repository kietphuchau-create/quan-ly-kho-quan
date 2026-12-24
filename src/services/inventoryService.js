import { DEFAULT_ITEMS, DEFAULT_REPORTS, DEFAULT_SETTINGS } from '../data/seedData'

const STORAGE_KEYS = {
  items: 'qlkq_items_v1',
  reports: 'qlkq_reports_v1',
  settings: 'qlkq_settings_v3',
}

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

/**
 * Kiểm tra xem người dùng đã cấu hình Firebase chưa.
 * Khi muốn đồng bộ nhiều điện thoại real-time (tham khảo dự án UDW),
 * chỉ cần cài `firebase`, điền `.env` theo `.env.example`,
 * và nối adapter Firestore vào các hàm load/save bên dưới.
 */
export function isFirebaseConfigured() {
  return Boolean(import.meta.env.VITE_FIREBASE_PROJECT_ID)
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
