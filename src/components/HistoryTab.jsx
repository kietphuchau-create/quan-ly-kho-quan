import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpFromLine, Copy, Minus, Trash2 } from 'lucide-react'
import { formatFullDate } from '../utils/formatters'

export default function HistoryTab({ reports, ownerLabel, onCopyZalo, onDeleteReport }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'instant', block: 'end' })
  }, [reports?.length])

  if (!reports || reports.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#1a2e22]/20 bg-white/70 p-8 text-center">
        <p className="text-sm font-semibold text-[#1a2e22]/70">Chưa có báo cáo nào.</p>
        <p className="mt-1 text-xs text-[#1a2e22]/50">
          Hãy vào tab Báo cáo để tạo bản ghi đầu tiên.
        </p>
      </div>
    )
  }

  const orderedReports = [...reports].reverse()

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-bold text-[#1a2e22]">
          Lịch sử báo cáo ({reports.length})
        </h2>
        <span className="text-xs text-[#1a2e22]/55">Mới nhất ở dưới</span>
      </div>

      {orderedReports.map((report, reportIdx) => {
        const isRestock = report.type === 'restock'
        const olderReport = orderedReports[reportIdx - 1] || null

        return (
          <article
            key={report.id}
            className="rounded-2xl border border-[#1a2e22]/10 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`rounded-xl p-2 ${
                    isRestock
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#1a2e22]/8 text-[#1a2e22]'
                  }`}
                >
                  {isRestock ? (
                    <ArrowDownToLine className="h-4 w-4" />
                  ) : (
                    <ArrowUpFromLine className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#1a2e22]">
                    {formatFullDate(report.date)}
                  </p>
                  <p className="text-xs text-[#1a2e22]/60">
                    {isRestock ? 'Nhập thêm kho' : 'Nhập quầy (xuất kho)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onCopyZalo(report)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1a2e22]/12 bg-[#f9f6ee] px-2.5 py-1.5 text-xs font-semibold text-[#1a2e22] active:scale-95"
                  title={`Copy tin nhắn gửi ${ownerLabel}`}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReport(report.id)}
                  className="rounded-lg p-1.5 text-[#1a2e22]/40 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Xóa báo cáo"
                  aria-label="Xóa báo cáo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {report.movements && report.movements.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="text-xs font-semibold text-[#1a2e22]/70 py-0.5">
                  {isRestock ? 'Nhập kho:' : 'Nhập quầy:'}
                </span>
                {report.movements.map((m) => {
                  const isPlus =
                    typeof m.signedQty === 'number' ? m.signedQty > 0 : isRestock
                  const labelQty =
                    typeof m.signedQty === 'number'
                      ? m.signedQty > 0
                        ? `+${m.signedQty}`
                        : `${m.signedQty}`
                      : `${isRestock ? '+' : '-'}${m.qty}`

                  return (
                    <span
                      key={`${report.id}-${m.itemId}`}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isPlus
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {labelQty} {m.shortName || m.name}
                    </span>
                  )
                })}
              </div>
            )}

            <div className="mt-3 rounded-xl bg-[#f9f6ee]/80 p-2.5">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#1a2e22]/55">
                Còn lại lúc báo cáo
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {(report.remaining || []).map((item) => {
                  const olderItem = olderReport
                    ? (olderReport.remaining || []).find((r) => r.itemId === item.itemId)
                    : null
                  const trend = !olderItem
                    ? 'same'
                    : item.qty > olderItem.qty
                      ? 'up'
                      : item.qty < olderItem.qty
                        ? 'down'
                        : 'same'

                  return (
                    <div
                      key={`${report.id}-rem-${item.itemId}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-[#1a2e22]/75">{item.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#1a2e22]">
                        <span>
                          {item.qty} {item.unit || 'bịch'}
                        </span>
                        {trend === 'up' && (
                          <ArrowUp className="h-3 w-3 text-emerald-600" strokeWidth={2.75} />
                        )}
                        {trend === 'down' && (
                          <ArrowDown className="h-3 w-3 text-rose-600" strokeWidth={2.75} />
                        )}
                        {trend === 'same' && (
                          <Minus className="h-3 w-3 text-amber-500" strokeWidth={2.75} />
                        )}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {report.note && (
              <p className="mt-2.5 text-xs text-[#1a2e22]/75 italic">
                Ghi chú: {report.note}
              </p>
            )}
          </article>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}
