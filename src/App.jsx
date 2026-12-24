import { useEffect, useState } from 'react'
import { History, LayoutDashboard, Settings } from 'lucide-react'
import OverviewTab from './components/OverviewTab'
import HistoryTab from './components/HistoryTab'
import SettingsTab from './components/SettingsTab'
import ItemDetailModal from './components/ItemDetailModal'
import ConfirmReportModal from './components/ConfirmReportModal'
import {
  fetchRemoteState,
  isApiConfigured,
  loadInventoryState,
  resetAllData,
  saveItems,
  saveReports,
  saveSettings,
  syncItemsRemote,
  syncReportCreateRemote,
  syncReportDeleteRemote,
  syncResetRemote,
  syncSettingsRemote,
} from './services/inventoryService'
import { buildZaloMessage, getTodayISO, sortItemsByPriority } from './utils/formatters'

const TABS = [
  { id: 'overview', label: 'Tồn kho', icon: LayoutDashboard },
  { id: 'history', label: 'Lịch sử', icon: History },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
]

export default function App() {
  const [state, setState] = useState(() => loadInventoryState())
  const [activeTab, setActiveTab] = useState('overview')
  const [toast, setToast] = useState(null)
  const [itemModal, setItemModal] = useState(null) // { mode: 'view' | 'create', item }
  const [pendingCommit, setPendingCommit] = useState(null) // { nextItems, snapshotReport, toastMessage }

  const { items, reports, settings } = state
  const sortedItems = sortItemsByPriority(items)
  const latestReport = reports[0] || null

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!isApiConfigured()) return
    let active = true
    fetchRemoteState()
      .then((remote) => {
        if (!active || !remote) return
        setState((prev) => ({
          items: Array.isArray(remote.items) && remote.items.length > 0 ? remote.items : prev.items,
          reports: Array.isArray(remote.reports) ? remote.reports : prev.reports,
          settings: remote.settings ? { ...prev.settings, ...remote.settings } : prev.settings,
        }))
      })
      .catch((err) => {
        console.warn('Không kết nối được backend Render, tạm dùng localStorage:', err)
      })
    return () => {
      active = false
    }
  }, [])

  const showToast = (message) => {
    setToast(message)
  }

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      showToast('Đã copy tin nhắn Zalo!')
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      showToast('Đã copy tin nhắn Zalo!')
    }
  }

  const handleCopyZaloReport = (report) => {
    copyText(buildZaloMessage(report, settings.ownerLabel))
  }

  const runProtected = (action) => {
    action()
  }

  const switchTab = (tabId) => {
    setActiveTab(tabId)
  }

  const handleSaveItemModal = (itemId, payload) => {
    const today = getTodayISO()
    let nextItems
    let toastMessage
    const movements = []

    if (!itemId) {
      const id = `${payload.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`
      const nextOrder = items.reduce((max, i) => Math.max(max, i.order || 0), 0) + 1
      nextItems = [...items, { id, ...payload, order: nextOrder }]
      if (payload.stock > 0) {
        movements.push({
          itemId: id,
          name: payload.name,
          shortName: payload.shortName || payload.name,
          qty: payload.stock,
          signedQty: payload.stock,
          unit: payload.unit,
        })
      }
      toastMessage = `Đã thêm ${payload.name} & lưu phiếu vào Lịch sử!`
    } else {
      const prevItem = items.find((i) => i.id === itemId)
      nextItems = items.map((item) =>
        item.id === itemId ? { ...item, ...payload } : item,
      )
      if (prevItem && payload.stock !== prevItem.stock) {
        const diff = payload.stock - prevItem.stock
        movements.push({
          itemId,
          name: payload.name,
          shortName: payload.shortName || payload.name,
          qty: Math.abs(diff),
          signedQty: diff,
          unit: payload.unit,
        })
      }
      toastMessage = `Đã cập nhật ${payload.name} & lưu phiếu vào Lịch sử!`
    }

    const orderedNext = sortItemsByPriority(nextItems)
    const snapshotReport = {
      id: `rp-${Date.now()}`,
      date: today,
      type: 'export_counter',
      createdAt: new Date().toISOString(),
      note: '',
      movements,
      remaining: orderedNext.map((i) => ({
        itemId: i.id,
        name: i.name,
        qty: i.stock,
        unit: i.unit,
      })),
    }

    setPendingCommit({ nextItems, snapshotReport, toastMessage })
  }

  const handleConfirmPendingCommit = () => {
    if (!pendingCommit) return
    const { nextItems, snapshotReport, toastMessage } = pendingCommit
    const nextReports = [snapshotReport, ...reports].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date)
      return (b.createdAt || '').localeCompare(a.createdAt || '')
    })

    saveItems(nextItems)
    saveReports(nextReports)
    setState((prev) => ({ ...prev, items: nextItems, reports: nextReports }))
    setPendingCommit(null)
    setItemModal(null)
    showToast(toastMessage)
    syncReportCreateRemote(snapshotReport, nextItems).catch((err) => {
      console.error('Lỗi đồng bộ phiếu lên backend:', err)
      showToast('Đã lưu trên máy nhưng chưa đồng bộ được server.')
    })
  }

  const handleDeleteItemModal = (itemId) => {
    const target = items.find((i) => i.id === itemId)
    if (!target) return
    if (items.length <= 1) {
      showToast('Cần giữ lại ít nhất 1 nguyên liệu.')
      return
    }
    if (!window.confirm(`Bạn có chắc muốn xóa "${target.name}"?`)) return
    const nextItems = items.filter((i) => i.id !== itemId)
    saveItems(nextItems)
    setState((prev) => ({ ...prev, items: nextItems }))
    setItemModal(null)
    showToast(`Đã xóa ${target.name}.`)
    syncItemsRemote(nextItems).catch((err) => console.error('Lỗi đồng bộ xóa món:', err))
  }

  const handleDeleteReport = (reportId) => {
    runProtected(() => {
      if (!window.confirm('Bạn có chắc muốn xóa báo cáo này khỏi lịch sử?')) return
      const nextReports = reports.filter((r) => r.id !== reportId)
      saveReports(nextReports)
      setState((prev) => ({ ...prev, reports: nextReports }))
      showToast('Đã xóa báo cáo.')
      syncReportDeleteRemote(reportId).catch((err) =>
        console.error('Lỗi đồng bộ xóa báo cáo:', err),
      )
    })
  }

  const handleUpdateItems = (nextItems) => {
    saveItems(nextItems)
    setState((prev) => ({ ...prev, items: nextItems }))
    syncItemsRemote(nextItems).catch((err) => console.error('Lỗi đồng bộ items:', err))
  }

  const handleUpdateSettings = (nextSettings) => {
    saveSettings(nextSettings)
    setState((prev) => ({ ...prev, settings: nextSettings }))
    syncSettingsRemote(nextSettings).catch((err) =>
      console.error('Lỗi đồng bộ settings:', err),
    )
  }

  const handleResetData = () => {
    if (!window.confirm('Khôi phục toàn bộ về dữ liệu mẫu ban đầu (3 báo cáo từ Zalo)?')) return
    const restored = resetAllData()
    setState(restored)
    showToast('Đã khôi phục dữ liệu mẫu.')
    syncResetRemote().catch((err) => console.error('Lỗi đồng bộ reset:', err))
  }

  return (
    <div className="min-h-screen bg-[#f9f6ee] pb-24">
      {/* Main Content */}
      <main className="mx-auto max-w-xl px-4 py-4">
        {activeTab === 'overview' && (
          <OverviewTab
            items={items}
            reports={reports}
            latestReport={latestReport}
            onSelectItem={(item) => setItemModal({ mode: 'view', item })}
            onAddItem={() => runProtected(() => setItemModal({ mode: 'create', item: null }))}
            onOpenHistory={() => setActiveTab('history')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            reports={reports}
            ownerLabel={settings.ownerLabel}
            onCopyZalo={handleCopyZaloReport}
            onDeleteReport={handleDeleteReport}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            items={items}
            settings={settings}
            onUpdateItems={handleUpdateItems}
            onUpdateSettings={handleUpdateSettings}
            onResetData={handleResetData}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1a2e22]/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-xl grid-cols-3 px-2 py-2">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active ? 'text-[#1a2e22]' : 'text-[#1a2e22]/45 hover:text-[#1a2e22]/75'
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                    active ? 'bg-[#1a2e22] text-[#f9f6ee]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Toast */}
      {toast && (
        <div className="fixed inset-x-0 bottom-20 z-[70] flex justify-center px-4 pointer-events-none">
          <div className="rounded-full bg-[#1a2e22] px-4 py-2 text-xs font-semibold text-[#f9f6ee] shadow-lg">
            {toast}
          </div>
        </div>
      )}

      {/* Item Detail / Add / Edit Modal */}
      {itemModal && (
        <ItemDetailModal
          key={itemModal.mode === 'create' ? 'create' : itemModal.item?.id}
          mode={itemModal.mode}
          item={itemModal.item}
          swipeDir={itemModal.dir || null}
          items={sortedItems}
          reports={reports}
          isUnlocked={true}
          onRequestUnlock={(afterUnlock) => afterUnlock()}
          onSaveItem={handleSaveItemModal}
          onDeleteItem={handleDeleteItemModal}
          onNavigateItem={(nextItem, dir = 'next') =>
            setItemModal({ mode: 'view', item: nextItem, dir })
          }
          onNotify={showToast}
          onClose={() => setItemModal(null)}
        />
      )}

      {/* Confirm Preview Report Modal */}
      {pendingCommit && (
        <ConfirmReportModal
          report={pendingCommit.snapshotReport}
          onConfirm={handleConfirmPendingCommit}
          onCancel={() => setPendingCommit(null)}
        />
      )}
    </div>
  )
}
