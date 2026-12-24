import { useState } from 'react'
import { ChevronDown, Clock, Plus } from 'lucide-react'
import { formatFullDate, getStockStatus, sortItemsByPriority } from '../utils/formatters'

function formatTime(isoString) {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export default function OverviewTab({
  items,
  reports = [],
  latestReport,
  onSelectItem,
  onAddItem,
  onOpenHistory,
}) {
  const [showDates, setShowDates] = useState(false)
  const sortedItems = sortItemsByPriority(items)

  return (
    <div className="flex min-h-[calc(100vh-7.5rem)] flex-col justify-center space-y-4">
      {/* Danh sách tồn kho */}
      <section>
        <div className="relative mb-4 flex items-center justify-between gap-2 px-1">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#1a2e22]">
            Tồn kho
          </h2>
          {latestReport && (
            <button
              type="button"
              onClick={() => setShowDates((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full border border-[#1a2e22]/15 bg-white px-3.5 py-1 text-sm font-bold text-[#1a2e22] shadow-xs transition active:scale-95"
            >
              <span>{formatFullDate(latestReport.date)}</span>
              <ChevronDown
                className={`h-4 w-4 text-[#1a2e22]/60 transition-transform ${
                  showDates ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}

          {/* Popup danh sách các mốc thời gian thay đổi */}
          {showDates && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowDates(false)}
              />
              <div className="absolute right-0 top-11 z-50 w-64 overflow-hidden rounded-2xl border border-[#1a2e22]/12 bg-white p-2 shadow-xl">
                <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1a2e22]/55">
                  Mốc thời gian thay đổi ({reports.length})
                </p>
                <div className="max-h-60 space-y-1 overflow-y-auto pr-0.5">
                  {reports.map((r) => {
                    const time = formatTime(r.createdAt)
                    const summary = (r.movements || [])
                      .map((m) => {
                        if (typeof m.signedQty === 'number') {
                          return `${m.signedQty > 0 ? '+' : ''}${m.signedQty} ${m.shortName || m.name}`
                        }
                        return `${r.type === 'restock' ? '+' : '-'}${m.qty} ${m.shortName || m.name}`
                      })
                      .join(', ')

                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setShowDates(false)
                          onOpenHistory?.()
                        }}
                        className="w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-[#f9f6ee] active:scale-[0.99]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#1a2e22]">
                            <Clock className="h-3.5 w-3.5 text-[#1a2e22]/50" />
                            {formatFullDate(r.date)}
                          </span>
                          {time && (
                            <span className="text-[11px] font-medium text-[#1a2e22]/50">
                              {time}
                            </span>
                          )}
                        </div>
                        {summary && (
                          <p className="mt-0.5 truncate pl-5 text-[11px] text-[#1a2e22]/65">
                            {summary}
                          </p>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          {sortedItems.map((item, idx) => {
            const status = getStockStatus(item.stock, item.minStock)

            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="w-full text-left rounded-2xl border border-[#1a2e22]/10 bg-white p-3.5 shadow-xs transition hover:border-[#1a2e22]/25 active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-[#1a2e22]">
                        {idx + 1}. {item.name}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#1a2e22]/55">
                      Ngưỡng cảnh báo: ≤ {item.minStock} {item.unit}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className={`text-2xl font-extrabold leading-none ${status.numberClass}`}>
                      {item.stock}
                    </span>
                    <span className="ml-1 text-xs font-medium text-[#1a2e22]/60">
                      {item.unit}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onAddItem}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1a2e22] px-5 py-2.5 text-sm font-bold text-[#f9f6ee] shadow-sm transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Thêm
        </button>
      </div>
    </div>
  )
}
