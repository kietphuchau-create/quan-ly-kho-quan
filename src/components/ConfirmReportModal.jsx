import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpFromLine, Check, ClipboardCheck, Minus } from 'lucide-react'
import { formatFullDate } from '../utils/formatters'

export default function ConfirmReportModal({ report, onChangeDate, onConfirm, onCancel }) {
  if (!report) return null

  const hasChanges = report.movements && report.movements.length > 0

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tiêu đề xác nhận */}
        <div className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1a2e22] text-[#f9f6ee]">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#1a2e22]">
              Xác nhận lưu thay đổi?
            </h3>
            <p className="text-[11px] text-[#1a2e22]/60">
              Toàn bộ {report.remaining.length} mục sẽ được lưu thành phiếu vào Lịch sử
            </p>
          </div>
        </div>

        {/* Phiếu xem trước — đúng mẫu ở trang Lịch sử */}
        <article className="rounded-2xl border border-[#1a2e22]/10 bg-white p-4 shadow-md">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-[#1a2e22]/8 p-2 text-[#1a2e22]">
                <ArrowUpFromLine className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1a2e22]">
                  {formatFullDate(report.date)}
                </p>
                <p className="text-xs text-[#1a2e22]/60">
                  Kiểm tồn kho
                </p>
              </div>
            </div>
            {onChangeDate && (
              <input
                type="date"
                value={report.date}
                onChange={(e) => onChangeDate(e.target.value)}
                aria-label="Chọn ngày báo cáo"
                className="rounded-xl border border-[#1a2e22]/15 bg-[#f9f6ee]/70 px-2.5 py-1 text-xs font-semibold text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
              />
            )}
          </div>

          {hasChanges && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#1a2e22]/70 py-0.5">
                Thay đổi:
              </span>
              {report.movements.map((m) => {
                const isPlus = m.signedQty > 0
                return (
                  <span
                    key={`preview-${m.itemId}`}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isPlus
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {isPlus ? (
                      <ArrowDownToLine className="h-3 w-3" />
                    ) : null}
                    {isPlus ? `+${m.signedQty}` : m.signedQty} {m.shortName || m.name}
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
                const move = (report.movements || []).find((m) => m.itemId === item.itemId)
                const diff = move ? move.signedQty : 0

                return (
                  <div
                    key={`preview-rem-${item.itemId}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-[#1a2e22]/75">{item.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#1a2e22]">
                      <span>
                        {item.qty} {item.unit || 'bịch'}
                      </span>
                      {diff > 0 && (
                        <ArrowUp className="h-3 w-3 text-emerald-600" strokeWidth={2.75} />
                      )}
                      {diff < 0 && (
                        <ArrowDown className="h-3 w-3 text-rose-600" strokeWidth={2.75} />
                      )}
                      {diff === 0 && (
                        <Minus className="h-3 w-3 text-amber-500" strokeWidth={2.75} />
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </article>

        {/* Nút Hủy / Xác nhận */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl bg-white py-3 text-xs font-bold text-[#1a2e22] shadow-sm transition active:scale-95"
          >
            Quay lại
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1a2e22] py-3 text-xs font-bold text-[#f9f6ee] shadow-sm transition active:scale-95"
          >
            <Check className="h-4 w-4" />
            Xác nhận lưu
          </button>
        </div>
      </div>
    </div>
  )
}
