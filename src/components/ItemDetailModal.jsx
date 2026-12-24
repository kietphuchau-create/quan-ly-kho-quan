import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Lock, Minus, Plus, Trash2 } from 'lucide-react'
import { formatFullDate, getStockStatus } from '../utils/formatters'

const SWIPE_FULL_PX = 140
const SWIPE_COMMIT_PX = 48

function ScrubText({ current, target, progress, className = '' }) {
  const dir = progress >= 0 ? 1 : -1 // 1: kéo trái (lên), -1: kéo phải (xuống)
  const p = Math.min(1, Math.abs(progress))

  return (
    <span className={`relative inline-grid overflow-hidden align-bottom ${className}`}>
      <span
        className="col-start-1 row-start-1 whitespace-nowrap"
        style={{
          transform: `translateY(${-dir * p * 105}%)`,
          opacity: 1 - p * 0.85,
        }}
      >
        {current}
      </span>
      <span
        aria-hidden="true"
        className="col-start-1 row-start-1 whitespace-nowrap"
        style={{
          transform: `translateY(${dir * (1 - p) * 105}%)`,
          opacity: 0.15 + p * 0.85,
        }}
      >
        {target}
      </span>
    </span>
  )
}

export default function ItemDetailModal({
  mode, // 'view' | 'create'
  item,
  items = [],
  draftEdits = {},
  onUpdateDraft,
  onSaveAllDrafts,
  reports,
  isUnlocked,
  onRequestUnlock,
  onSaveItem,
  onDeleteItem,
  onNavigateItem,
  onNotify,
  onClose,
}) {
  const isCreate = mode === 'create'
  const gestureRef = useRef(null)
  const didSwipeRef = useRef(false)
  const hadFocusedInputRef = useRef(false)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const currentDraft = !isCreate && item ? draftEdits[item.id] : null
  const [createName, setCreateName] = useState('')
  const [createUnit, setCreateUnit] = useState('bịch')
  const [createStock, setCreateStock] = useState('0')
  const [createMinStock, setCreateMinStock] = useState('3')

  const name = isCreate ? createName : currentDraft?.name ?? item?.name ?? ''
  const unit = isCreate ? createUnit : currentDraft?.unit ?? item?.unit ?? 'bịch'
  const stock = isCreate ? createStock : currentDraft?.stock ?? String(item?.stock ?? 0)
  const minStock = isCreate
    ? createMinStock
    : currentDraft?.minStock ?? String(item?.minStock ?? 3)

  const setName = (val) => {
    if (isCreate) setCreateName(val)
    else onUpdateDraft?.(item.id, { name: val, unit, stock, minStock })
  }
  const setUnit = (val) => {
    if (isCreate) setCreateUnit(val)
    else onUpdateDraft?.(item.id, { name, unit: val, stock, minStock })
  }
  const setStock = (val) => {
    if (isCreate) setCreateStock(val)
    else onUpdateDraft?.(item.id, { name, unit, stock: val, minStock })
  }
  const setMinStock = (val) => {
    if (isCreate) setCreateMinStock(val)
    else onUpdateDraft?.(item.id, { name, unit, stock, minStock: val })
  }

  const numericStock = Math.max(0, parseInt(stock, 10) || 0)
  const numericMin = Math.max(0, parseInt(minStock, 10) || 0)
  const status = !isCreate ? getStockStatus(numericStock, numericMin) : null

  const changedItemIds = isCreate
    ? []
    : items
        .filter((entry) => {
          const d = draftEdits[entry.id]
          if (!d) return false
          const dName = (d.name ?? entry.name).trim()
          const dUnit = (d.unit ?? entry.unit).trim() || 'bịch'
          const dStock = Math.max(0, parseInt(d.stock, 10) || 0)
          const dMin = Math.max(0, parseInt(d.minStock, 10) || 0)
          return (
            dName !== entry.name ||
            dUnit !== entry.unit ||
            dStock !== entry.stock ||
            dMin !== entry.minStock
          )
        })
        .map((entry) => entry.id)

  const changedCount = changedItemIds.length
  const hasChanges = isCreate ? Boolean(name.trim()) : changedCount > 0

  const getItemHistory = (targetItem) => {
    if (!targetItem) return []
    const rows = (reports || [])
      .map((r) => {
        const found = (r.remaining || []).find((rem) => rem.itemId === targetItem.id)
        if (!found) return null
        return {
          id: r.id,
          date: r.date,
          qty: found.qty,
          unit: found.unit || targetItem.unit,
        }
      })
      .filter(Boolean)

    return rows
      .map((row, idx) => {
        const older = rows[idx + 1]
        const trend = !older
          ? 'none'
          : row.qty > older.qty
            ? 'up'
            : row.qty < older.qty
              ? 'down'
              : 'same'
        return { ...row, trend }
      })
      .slice(0, 4)
  }

  const itemHistory = isCreate ? [] : getItemHistory(item)

  const currentIndex = !isCreate ? items.findIndex((i) => i.id === item?.id) : -1
  const canSwipe = !isCreate && items.length > 1 && currentIndex !== -1 && Boolean(onNavigateItem)

  const rawNextItem = canSwipe ? items[(currentIndex + 1) % items.length] : null
  const rawPrevItem = canSwipe ? items[(currentIndex - 1 + items.length) % items.length] : null

  const applyDraftPreview = (entry) => {
    if (!entry) return null
    const d = draftEdits[entry.id]
    if (!d) return entry
    return {
      ...entry,
      name: d.name ?? entry.name,
      unit: d.unit ?? entry.unit,
      stock: Math.max(0, parseInt(d.stock, 10) || 0),
      minStock: Math.max(0, parseInt(d.minStock, 10) || 0),
    }
  }

  const nextItem = applyDraftPreview(rawNextItem)
  const prevItem = applyDraftPreview(rawPrevItem)

  // progress ∈ [-1, 1]: âm = kéo phải (về món trước), dương = kéo trái (tới món sau)
  const progress = canSwipe ? Math.max(-1, Math.min(1, -dragX / SWIPE_FULL_PX)) : 0
  const scrubbing = isDragging && Math.abs(dragX) > 3 && canSwipe
  const targetItem = progress >= 0 ? nextItem : prevItem
  const targetStatus = targetItem ? getStockStatus(targetItem.stock, targetItem.minStock) : status
  const targetHistory = scrubbing && targetItem ? getItemHistory(targetItem) : []

  const goByOffset = (offset) => {
    if (!canSwipe) return
    const nextIdx = (currentIndex + offset + items.length) % items.length
    onNavigateItem(items[nextIdx], offset > 0 ? 'next' : 'prev')
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (isCreate) {
      const cleanName = name.trim()
      if (!cleanName) return
      const payload = {
        name: cleanName,
        shortName: cleanName,
        unit: unit.trim() || 'bịch',
        stock: numericStock,
        minStock: numericMin,
      }
      if (!isUnlocked) {
        onRequestUnlock(() => onSaveItem(null, payload))
        return
      }
      onSaveItem(null, payload)
      return
    }

    if (changedCount === 0) return
    if (!isUnlocked) {
      onRequestUnlock(() => onSaveAllDrafts?.(changedItemIds))
      return
    }
    onSaveAllDrafts?.(changedItemIds)
  }

  const handleDelete = () => {
    if (!isUnlocked) {
      onRequestUnlock(() => onDeleteItem(item.id))
      return
    }
    onDeleteItem(item.id)
  }

  const startGesture = (x, y) => {
    const activeEl = document.activeElement
    hadFocusedInputRef.current = Boolean(
      activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA'),
    )
    if (!canSwipe) return
    didSwipeRef.current = false
    gestureRef.current = { x, y, lockedHorizontal: false }
  }

  const moveGesture = (x, y) => {
    if (!canSwipe || !gestureRef.current) return
    const dx = x - gestureRef.current.x
    const dy = y - gestureRef.current.y

    if (!gestureRef.current.lockedHorizontal) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        gestureRef.current.lockedHorizontal = true
        setIsDragging(true)
      } else {
        return
      }
    }

    setDragX(Math.max(-SWIPE_FULL_PX, Math.min(SWIPE_FULL_PX, dx)))
  }

  const endGesture = (x, y) => {
    if (!canSwipe || !gestureRef.current) return
    const dx = x - gestureRef.current.x
    const dy = y - gestureRef.current.y
    const wasHorizontal = gestureRef.current.lockedHorizontal
    gestureRef.current = null
    setIsDragging(false)
    setDragX(0)

    if ((wasHorizontal || Math.abs(dx) > Math.abs(dy) * 1.2) && Math.abs(dx) > SWIPE_COMMIT_PX) {
      didSwipeRef.current = true
      if (dx < 0) goByOffset(1)
      else goByOffset(-1)
    }
  }

  const handleTouchStart = (e) => {
    const touch = e.touches[0]
    if (!touch) return
    startGesture(touch.clientX, touch.clientY)
  }

  const handleTouchMove = (e) => {
    const touch = e.touches[0]
    if (!touch) return
    moveGesture(touch.clientX, touch.clientY)
  }

  const handleTouchEnd = (e) => {
    const touch = e.changedTouches[0]
    if (!touch) return
    endGesture(touch.clientX, touch.clientY)
  }

  const handlePointerDown = (e) => {
    if (e.pointerType === 'touch') return
    startGesture(e.clientX, e.clientY)
  }

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return
    if (e.buttons !== 1 && gestureRef.current) {
      gestureRef.current = null
      setIsDragging(false)
      setDragX(0)
      return
    }
    moveGesture(e.clientX, e.clientY)
  }

  const handlePointerUp = (e) => {
    if (e.pointerType === 'touch') return
    endGesture(e.clientX, e.clientY)
  }

  const handleBackdropClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false
      return
    }
    const activeEl = document.activeElement
    const isInputFocused = Boolean(
      activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA'),
    )
    if (isInputFocused || hadFocusedInputRef.current) {
      if (isInputFocused) activeEl.blur()
      hadFocusedInputRef.current = false
      return
    }
    onClose()
  }

  const maxHistoryRows = Math.max(itemHistory.length, targetHistory.length)
  const displayHistory = scrubbing
    ? Array.from({ length: maxHistoryRows }, (_, idx) => ({
        key: `scrub-h-${idx}`,
        cur: itemHistory[idx] || null,
        nxt: targetHistory[idx] || null,
      }))
    : itemHistory.map((h) => ({ key: `${item.id}-${h.id}`, cur: h, nxt: null }))

  const handleLockedFieldClick = () => {
    if (isCreate || didSwipeRef.current) return
    onNotify?.('Hãy vào phần Cài đặt để chỉnh sửa.')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm touch-pan-y select-none"
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        gestureRef.current = null
        setIsDragging(false)
        setDragX(0)
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        gestureRef.current = null
        setIsDragging(false)
        setDragX(0)
      }}
    >
      <div
        className="w-full max-w-sm max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Lịch sử riêng của món — mỗi dòng là 1 khung, cuộn dọc */}
          {!isCreate && (
            <div className="space-y-2">
              <div className="inline-block rounded-xl border border-[#1a2e22]/10 bg-white px-3 py-1.5 shadow-sm">
                <p className="text-xs font-bold text-[#1a2e22]/75">
                  Lịch sử cập nhật gần đây
                </p>
              </div>
              {displayHistory.length > 0 ? (
                <div className="space-y-2">
                  {displayHistory.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between overflow-hidden rounded-xl border border-[#1a2e22]/10 bg-white px-3.5 py-2.5 text-xs shadow-sm"
                    >
                      {scrubbing ? (
                        <>
                          <ScrubText
                            current={row.cur ? formatFullDate(row.cur.date) : ''}
                            target={row.nxt ? formatFullDate(row.nxt.date) : ''}
                            progress={progress}
                            className="text-[#1a2e22]/70"
                          />
                          <ScrubText
                            current={
                              row.cur
                                ? `${row.cur.qty} ${row.cur.unit}${
                                    row.cur.trend === 'up'
                                      ? ' ↑'
                                      : row.cur.trend === 'down'
                                        ? ' ↓'
                                        : ' —'
                                  }`
                                : ''
                            }
                            target={
                              row.nxt
                                ? `${row.nxt.qty} ${row.nxt.unit}${
                                    row.nxt.trend === 'up'
                                      ? ' ↑'
                                      : row.nxt.trend === 'down'
                                        ? ' ↓'
                                        : ' —'
                                  }`
                                : ''
                            }
                            progress={progress}
                            className="font-bold text-[#1a2e22]"
                          />
                        </>
                      ) : (
                        <>
                          <span className="text-[#1a2e22]/70">{formatFullDate(row.cur.date)}</span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#1a2e22]">
                            <span>
                              {row.cur.qty} {row.cur.unit}
                            </span>
                            {row.cur.trend === 'up' && (
                              <ArrowUp className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2.75} />
                            )}
                            {row.cur.trend === 'down' && (
                              <ArrowDown className="h-3.5 w-3.5 text-rose-600" strokeWidth={2.75} />
                            )}
                            {(row.cur.trend === 'same' || row.cur.trend === 'none') && (
                              <Minus className="h-3.5 w-3.5 text-amber-500" strokeWidth={2.75} />
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-[#1a2e22]/10 bg-white p-3 text-center text-xs text-[#1a2e22]/55 shadow-sm">
                  Chưa có lịch sử ghi nhận cho món này.
                </div>
              )}
            </div>
          )}

          {/* Header popup — tách 2 khung riêng: Tên & Trạng thái */}
          {isCreate ? (
            <div className="rounded-2xl bg-white px-3.5 py-2.5 shadow-sm">
              <h3 className="text-base font-extrabold text-[#1a2e22]">
                Thêm nguyên liệu mới
              </h3>
            </div>
          ) : (
            <div className="flex items-stretch justify-between gap-2">
              <div className="relative flex min-w-0 items-center overflow-hidden">
                {scrubbing && targetItem ? (
                  (() => {
                    const dir = progress >= 0 ? 1 : -1
                    const p = Math.min(1, Math.abs(progress))
                    const targetIdx = items.findIndex((i) => i.id === targetItem.id)
                    return (
                      <div className="relative inline-grid items-center">
                        <div
                          className="col-start-1 row-start-1 inline-flex w-fit items-center rounded-2xl border border-[#1a2e22]/10 bg-white px-3.5 py-2.5 shadow-sm"
                          style={{
                            transform: `translateY(${-dir * p * 115}%)`,
                            opacity: 1 - p * 0.85,
                          }}
                        >
                          <span className="whitespace-nowrap text-base font-extrabold text-[#1a2e22]">
                            {currentIndex + 1}. {name || ' '}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="col-start-1 row-start-1 inline-flex w-fit items-center rounded-2xl border border-[#1a2e22]/10 bg-white px-3.5 py-2.5 shadow-sm"
                          style={{
                            transform: `translateY(${dir * (1 - p) * 115}%)`,
                            opacity: 0.15 + p * 0.85,
                          }}
                        >
                          <span className="whitespace-nowrap text-base font-extrabold text-[#1a2e22]">
                            {targetIdx + 1}. {targetItem.name}
                          </span>
                        </div>
                      </div>
                    )
                  })()
                ) : (
                  <div className="inline-flex w-fit max-w-full items-center gap-1 rounded-2xl border border-[#1a2e22]/10 bg-white px-3.5 py-2.5 shadow-sm focus-within:border-[#1a2e22]/40">
                    <span className="shrink-0 text-base font-extrabold text-[#1a2e22]">
                      {currentIndex + 1}.
                    </span>
                    <div className="relative inline-block min-w-[1.5rem] max-w-full">
                      <span
                        aria-hidden="true"
                        className="invisible block whitespace-pre text-base font-extrabold"
                      >
                        {name || ' '}
                      </span>
                      <input
                        type="text"
                        required
                        spellCheck={false}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-label="Tên nguyên liệu"
                        className="absolute inset-0 h-full w-full bg-transparent text-base font-extrabold text-[#1a2e22] focus:outline-none select-text"
                      />
                    </div>
                  </div>
                )}
              </div>

              {status && (
                <div
                  className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border px-3.5 text-xs font-bold shadow-sm transition-colors ${
                    scrubbing && Math.abs(progress) > 0.45 && targetStatus
                      ? targetStatus.badgeClass
                      : status.badgeClass
                  }`}
                >
                  {scrubbing && targetStatus ? (
                    <ScrubText
                      current={status.label}
                      target={targetStatus.label}
                      progress={progress}
                    />
                  ) : (
                    status.label
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tên khi thêm mới */}
          {isCreate && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1a2e22]/70">
                Tên nguyên liệu
              </label>
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Lài đài lớn"
                className="w-full rounded-xl border border-[#1a2e22]/15 bg-white px-3 py-2 text-sm font-semibold text-[#1a2e22] focus:border-[#1a2e22] focus:outline-none select-text"
              />
            </div>
          )}

          {/* 3 ô riêng: Cảnh báo (khóa), Đơn vị (khóa), Còn lại (sửa được) */}
          <div className="grid grid-cols-3 gap-2">
            <div
              onClick={handleLockedFieldClick}
              className={`overflow-hidden rounded-xl border border-[#1a2e22]/10 bg-white/90 p-2.5 shadow-xs ${
                !isCreate ? 'cursor-pointer active:scale-[0.98] transition' : ''
              }`}
            >
              <label className="block text-[11px] font-medium text-[#1a2e22]/55">
                Cảnh báo
              </label>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-base font-bold text-[#1a2e22]/60">≤</span>
                {scrubbing && targetItem ? (
                  <ScrubText
                    current={String(numericMin)}
                    target={String(targetItem.minStock)}
                    progress={progress}
                    className="text-2xl font-extrabold leading-tight text-[#1a2e22]/80"
                  />
                ) : isCreate ? (
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-2xl font-extrabold text-[#1a2e22] focus:outline-none select-text"
                  />
                ) : (
                  <span className="text-2xl font-extrabold leading-tight text-[#1a2e22]/80">
                    {numericMin}
                  </span>
                )}
              </div>
            </div>

            <div
              onClick={handleLockedFieldClick}
              className={`overflow-hidden rounded-xl border border-[#1a2e22]/10 bg-white/90 p-2.5 shadow-xs ${
                !isCreate ? 'cursor-pointer active:scale-[0.98] transition' : ''
              }`}
            >
              <label className="block text-[11px] font-medium text-[#1a2e22]/55">
                Đơn vị
              </label>
              {scrubbing && targetItem ? (
                <div className="mt-1">
                  <ScrubText
                    current={unit || 'bịch'}
                    target={targetItem.unit || 'bịch'}
                    progress={progress}
                    className="text-lg font-bold leading-snug text-[#1a2e22]/80"
                  />
                </div>
              ) : isCreate ? (
                <input
                  type="text"
                  spellCheck={false}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="bịch"
                  className="mt-1 w-full bg-transparent text-lg font-bold text-[#1a2e22] focus:outline-none select-text"
                />
              ) : (
                <p className="mt-1 text-lg font-bold leading-snug text-[#1a2e22]/80">
                  {unit || 'bịch'}
                </p>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[#1a2e22]/20 bg-white p-2.5 shadow-sm focus-within:border-[#1a2e22]/50">
              <label className="block text-[11px] font-semibold text-[#1a2e22]/70">
                Còn lại
              </label>
              {scrubbing && targetItem ? (
                <div className="mt-1">
                  <ScrubText
                    current={String(numericStock)}
                    target={String(targetItem.stock)}
                    progress={progress}
                    className={`text-2xl font-extrabold leading-tight ${
                      Math.abs(progress) > 0.45 && targetStatus
                        ? targetStatus.numberClass
                        : status.numberClass
                    }`}
                  />
                </div>
              ) : (
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className={`mt-1 w-full bg-transparent text-2xl font-extrabold focus:outline-none select-text ${
                    status ? status.numberClass : 'text-[#1a2e22]'
                  }`}
                />
              )}
            </div>
          </div>

          {/* Nút hành động */}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={!hasChanges}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold shadow-sm transition active:scale-95 ${
                hasChanges
                  ? 'bg-[#1a2e22] text-[#f9f6ee]'
                  : 'bg-white/85 text-[#1a2e22]/45 cursor-not-allowed'
              }`}
            >
              {isCreate ? (
                <Plus className="h-4 w-4" />
              ) : !isUnlocked && hasChanges ? (
                <Lock className="h-3.5 w-3.5" />
              ) : null}
              {isCreate
                ? 'Thêm món'
                : changedCount > 1
                  ? `Lưu tất cả (${changedCount} món)`
                  : 'Lưu thay đổi'}
            </button>
            {!isCreate && (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa
              </button>
            )}
          </div>

          {/* Chấm chỉ vị trí món — bấm trực tiếp hoặc kéo trái/phải */}
          {canSwipe && (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {items.map((entry, idx) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() =>
                    onNavigateItem(entry, idx > currentIndex ? 'next' : 'prev')
                  }
                  aria-label={`Xem ${entry.name}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === currentIndex
                      ? 'w-5 bg-white shadow-xs'
                      : changedItemIds.includes(entry.id)
                        ? 'w-2 bg-amber-400 shadow-xs'
                        : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
