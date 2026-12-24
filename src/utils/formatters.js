export function sortItemsByPriority(items) {
  return [...items].sort((a, b) => {
    if (a.stock !== b.stock) return a.stock - b.stock
    if (a.minStock !== b.minStock) return b.minStock - a.minStock
    return (a.order || 0) - (b.order || 0)
  })
}

export function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatShortDate(isoDate) {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  return `${Number(parts[2])}/${Number(parts[1])}`
}

export function formatFullDate(isoDate) {
  if (!isoDate) return ''
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function getStockStatus(stock, minStock) {
  if (stock <= 0) {
    return {
      key: 'empty',
      label: 'Hết hàng',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      numberClass: 'text-rose-700',
      barClass: 'bg-rose-500',
    }
  }
  if (stock <= Math.max(1, minStock - 1)) {
    return {
      key: 'critical',
      label: 'Sắp hết',
      badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
      numberClass: 'text-rose-700',
      barClass: 'bg-rose-500',
    }
  }
  if (stock <= minStock) {
    return {
      key: 'low',
      label: 'Cần đặt',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      numberClass: 'text-amber-700',
      barClass: 'bg-amber-500',
    }
  }
  return {
    key: 'ok',
    label: 'Ổn định',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    numberClass: 'text-[#1a2e22]',
    barClass: 'bg-emerald-600',
  }
}

export function buildZaloMessage(report, ownerLabel = 'Mợ út') {
  if (!report) return ''
  const shortDate = formatShortDate(report.date)
  const movementText = (report.movements || [])
    .filter((m) => m.qty > 0)
    .map((m) => `${m.qty} ${m.shortName || m.name}`)
    .join(', ')

  let header = `Ngày ${shortDate}`
  if (report.type === 'restock') {
    header += movementText ? ` nhập thêm kho ${movementText}` : ' cập nhật kho'
  } else {
    header += movementText ? ` nhập quầy ${movementText}` : ' kiểm tồn kho'
  }

  const lines = [header, 'Còn lại', '']
  ;(report.remaining || []).forEach((item) => {
    lines.push(`${item.name} : ${item.qty} ${item.unit || 'bịch'}`)
  })

  if (report.note && report.note.trim()) {
    lines.push('', `Ghi chú: ${report.note.trim()}`)
  }

  return lines.join('\n')
}
