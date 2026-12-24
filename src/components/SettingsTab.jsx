import { useState } from 'react'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'

export default function SettingsTab({
  items,
  settings,
  onUpdateItems,
  onUpdateSettings,
  onResetData,
}) {
  const [newName, setNewName] = useState('')
  const [newUnit, setNewUnit] = useState('bịch')
  const [newMin, setNewMin] = useState(3)

  const handleItemChange = (id, field, value) => {
    const next = items.map((item) => {
      if (item.id !== id) return item
      if (field === 'minStock' || field === 'stock') {
        return { ...item, [field]: Math.max(0, parseInt(value, 10) || 0) }
      }
      return { ...item, [field]: value }
    })
    onUpdateItems(next)
  }

  const handleAddItem = (e) => {
    e.preventDefault()
    const cleanName = newName.trim()
    if (!cleanName) return

    const id = `${cleanName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`

    const nextOrder = items.reduce((max, i) => Math.max(max, i.order || 0), 0) + 1
    onUpdateItems([
      ...items,
      {
        id,
        name: cleanName,
        shortName: cleanName,
        unit: newUnit.trim() || 'bịch',
        stock: 0,
        minStock: Math.max(0, parseInt(newMin, 10) || 0),
        order: nextOrder,
      },
    ])
    setNewName('')
    setNewUnit('bịch')
    setNewMin(3)
  }

  const handleDeleteItem = (id) => {
    if (items.length <= 1) return
    onUpdateItems(items.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-4">
      {/* Thông tin quán & khóa PIN */}
      <section className="rounded-2xl border border-[#1a2e22]/10 bg-white p-4 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-[#1a2e22]">Cài đặt chung</h2>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1a2e22]/70">
            Tên kho / quán
          </label>
          <input
            type="text"
            value={settings.shopName}
            onChange={(e) => onUpdateSettings({ ...settings, shopName: e.target.value })}
            className="w-full rounded-xl border border-[#1a2e22]/15 bg-[#f9f6ee]/60 px-3 py-2 text-sm text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
          />
        </div>
      </section>

      {/* Quản lý danh mục nguyên liệu */}
      <section className="rounded-2xl border border-[#1a2e22]/10 bg-white p-4 shadow-xs space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#1a2e22]">
            Danh sách nguyên liệu ({items.length})
          </h2>
          <p className="text-xs text-[#1a2e22]/60">
            Chỉnh ngưỡng cảnh báo để web tự báo đỏ khi sắp hết
          </p>
        </div>

        <div className="space-y-2">
          {[...items]
            .sort((a, b) => a.order - b.order)
            .map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-xl border border-[#1a2e22]/10 bg-[#f9f6ee]/50 p-2.5"
              >
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                    className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-semibold text-[#1a2e22] focus:border-[#1a2e22]/20 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="text-[11px] text-[#1a2e22]/55">Báo ≤</label>
                  <input
                    type="number"
                    min="0"
                    value={item.minStock}
                    onChange={(e) => handleItemChange(item.id, 'minStock', e.target.value)}
                    className="w-12 rounded-lg border border-[#1a2e22]/15 bg-white py-1 text-center text-xs font-bold text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    disabled={items.length <= 1}
                    className="rounded-lg p-1.5 text-[#1a2e22]/40 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    aria-label={`Xóa ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>

        <form onSubmit={handleAddItem} className="flex flex-wrap gap-2 border-t border-[#1a2e22]/10 pt-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Thêm món mới..."
            className="flex-1 min-w-[140px] rounded-xl border border-[#1a2e22]/15 bg-[#f9f6ee]/60 px-3 py-2 text-sm text-[#1a2e22] placeholder:text-[#1a2e22]/40 focus:border-[#1a2e22] focus:outline-none"
          />
          <input
            type="text"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            placeholder="Đơn vị"
            className="w-20 rounded-xl border border-[#1a2e22]/15 bg-[#f9f6ee]/60 px-2.5 py-2 text-center text-sm text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={newMin}
            onChange={(e) => setNewMin(e.target.value)}
            title="Ngưỡng cảnh báo"
            className="w-16 rounded-xl border border-[#1a2e22]/15 bg-[#f9f6ee]/60 px-2 py-2 text-center text-sm text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#1a2e22] px-3.5 py-2 text-xs font-bold text-[#f9f6ee] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </button>
        </form>
      </section>

      {/* Khôi phục dữ liệu mẫu */}
      <button
        type="button"
        onClick={onResetData}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-bold text-rose-800 transition hover:bg-rose-100 active:scale-[0.98]"
      >
        <RotateCcw className="h-4 w-4" />
        Khôi phục dữ liệu mẫu ban đầu
      </button>
    </div>
  )
}
