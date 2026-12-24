import { useState } from 'react'
import { Lock, X } from 'lucide-react'

export default function PinModal({ expectedPin, onSuccess, onClose }) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (input === String(expectedPin || 'admin')) {
      setError('')
      onSuccess()
    } else {
      setError('Mật khẩu chưa đúng. Vui lòng thử lại.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#1a2e22]">
            <div className="rounded-xl bg-[#f9f6ee] p-2">
              <Lock className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold">Nhập mật khẩu chỉnh sửa</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#1a2e22]/50 hover:bg-[#f9f6ee]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-[#1a2e22]/65">
          Ai cũng có thể xem tồn kho và lịch sử. Cần mật khẩu để báo cáo, xóa hoặc chỉnh sửa cài đặt.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            type="password"
            autoFocus
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setError('')
            }}
            placeholder="Nhập mật khẩu..."
            className="w-full rounded-xl border border-[#1a2e22]/20 bg-[#f9f6ee]/60 px-3 py-2.5 text-center text-sm font-semibold text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
          />
          {error && <p className="text-center text-xs font-medium text-rose-600">{error}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1a2e22] py-2.5 text-sm font-bold text-[#f9f6ee] active:scale-[0.98]"
          >
            Mở khóa
          </button>
        </form>
      </div>
    </div>
  )
}
