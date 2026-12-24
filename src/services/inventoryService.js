import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../config/firebase'
import { DEFAULT_ITEMS, DEFAULT_REPORTS, DEFAULT_SETTINGS } from '../data/seedData'

const STORAGE_KEYS = {
  items: 'qlkq_items_v1',
  reports: 'qlkq_reports_v1',
  settings: 'qlkq_settings_v3',
}

const FIRESTORE_DOC_PATH = ['inventory', 'main']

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

export { isFirebaseConfigured }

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

function getMainDocRef() {
  return doc(db, FIRESTORE_DOC_PATH[0], FIRESTORE_DOC_PATH[1])
}

/**
 * Lắng nghe dữ liệu real-time từ Firestore (inventory/main).
 * Nếu document chưa tồn tại, tự động khởi tạo từ dữ liệu mẫu ban đầu.
 */
export function subscribeInventoryRemote(onData, onError) {
  if (!isFirebaseConfigured || !db) return () => {}

  const ref = getMainDocRef()
  let initialized = false

  const unsubscribe = onSnapshot(
    ref,
    async (snap) => {
      if (!snap.exists()) {
        if (!initialized) {
          initialized = true
          try {
            await setDoc(ref, {
              items: DEFAULT_ITEMS,
              reports: DEFAULT_REPORTS,
              settings: DEFAULT_SETTINGS,
              updatedAt: new Date().toISOString(),
            })
          } catch (err) {
            onError?.(err)
          }
        }
        return
      }

      const data = snap.data() || {}
      const next = {
        items:
          Array.isArray(data.items) && data.items.length > 0 ? data.items : DEFAULT_ITEMS,
        reports: Array.isArray(data.reports) ? data.reports : DEFAULT_REPORTS,
        settings: data.settings ? { ...DEFAULT_SETTINGS, ...data.settings } : DEFAULT_SETTINGS,
      }
      saveItems(next.items)
      saveReports(next.reports)
      saveSettings(next.settings)
      onData(next)
    },
    (err) => {
      console.error('Lỗi Firestore onSnapshot:', err)
      onError?.(err)
    },
  )

  return unsubscribe
}

export async function pushStateRemote(partialState) {
  if (!isFirebaseConfigured || !db) return
  const ref = getMainDocRef()
  await setDoc(
    ref,
    {
      ...partialState,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  )
}

export async function resetStateRemote() {
  if (!isFirebaseConfigured || !db) return
  const ref = getMainDocRef()
  await setDoc(ref, {
    items: DEFAULT_ITEMS,
    reports: DEFAULT_REPORTS,
    settings: DEFAULT_SETTINGS,
    updatedAt: new Date().toISOString(),
  })
}

export async function ensureFirestoreSeeded() {
  if (!isFirebaseConfigured || !db) return
  const ref = getMainDocRef()
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await resetStateRemote()
  }
}
