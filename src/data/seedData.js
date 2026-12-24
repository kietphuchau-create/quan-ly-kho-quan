export const DEFAULT_ITEMS = [
  {
    id: 'lai-dai-lon',
    name: 'Lài đài lớn',
    shortName: 'lài đài',
    unit: 'bịch',
    stock: 8,
    minStock: 4,
    order: 1,
  },
  {
    id: 'olong-vien',
    name: 'Olong viên',
    shortName: 'olong viên',
    unit: 'bịch',
    stock: 3,
    minStock: 3,
    order: 2,
  },
  {
    id: 'olong-cam',
    name: 'Olong cám',
    shortName: 'olong cám',
    unit: 'bịch',
    stock: 11,
    minStock: 5,
    order: 3,
  },
  {
    id: 'cf',
    name: 'CF',
    shortName: 'CF',
    unit: 'bịch',
    stock: 2,
    minStock: 5,
    order: 4,
  },
  {
    id: 'tra-da',
    name: 'Trà đá',
    shortName: 'trà đá',
    unit: 'bịch',
    stock: 3,
    minStock: 4,
    order: 5,
  },
]

// Dữ liệu mẫu lấy đúng từ tin nhắn Zalo bạn đã cung cấp
export const DEFAULT_REPORTS = [
  {
    id: 'seed-2026-10-26',
    date: '2026-10-26',
    type: 'export_counter',
    createdAt: '2026-10-26T18:31:00.000Z',
    note: 'Bổ sung trà đá bị báo sót trước đó (còn 3 bịch).',
    movements: [
      { itemId: 'cf', name: 'CF', shortName: 'CF', qty: 3, unit: 'bịch' },
    ],
    remaining: [
      { itemId: 'lai-dai-lon', name: 'Lài đài lớn', qty: 8, unit: 'bịch' },
      { itemId: 'olong-vien', name: 'Olong viên', qty: 3, unit: 'bịch' },
      { itemId: 'olong-cam', name: 'Olong cám', qty: 11, unit: 'bịch' },
      { itemId: 'cf', name: 'CF', qty: 2, unit: 'bịch' },
      { itemId: 'tra-da', name: 'Trà đá', qty: 3, unit: 'bịch' },
    ],
  },
  {
    id: 'seed-2026-10-05',
    date: '2026-10-05',
    type: 'export_counter',
    createdAt: '2026-10-05T10:00:00.000Z',
    note: 'Ảnh gốc bị cắt phần số lượng Trà đá (tạm ước lượng 10 bịch).',
    movements: [
      { itemId: 'cf', name: 'CF', shortName: 'CF', qty: 3, unit: 'bịch' },
      { itemId: 'lai-dai-lon', name: 'Lài đài lớn', shortName: 'lài đài', qty: 1, unit: 'bịch' },
    ],
    remaining: [
      { itemId: 'lai-dai-lon', name: 'Lài đài lớn', qty: 14, unit: 'bịch' },
      { itemId: 'olong-vien', name: 'Olong viên', qty: 3, unit: 'bịch' },
      { itemId: 'olong-cam', name: 'Olong cám', qty: 15, unit: 'bịch' },
      { itemId: 'cf', name: 'CF', qty: 14, unit: 'bịch' },
      { itemId: 'tra-da', name: 'Trà đá', qty: 10, unit: 'bịch' },
    ],
  },
  {
    id: 'seed-2026-09-25',
    date: '2026-09-25',
    type: 'export_counter',
    createdAt: '2026-09-25T11:27:00.000Z',
    note: '',
    movements: [
      { itemId: 'cf', name: 'CF', shortName: 'CF', qty: 3, unit: 'bịch' },
      { itemId: 'lai-dai-lon', name: 'Lài đài lớn', shortName: 'lài đài', qty: 1, unit: 'bịch' },
    ],
    remaining: [
      { itemId: 'lai-dai-lon', name: 'Lài đài lớn', qty: 16, unit: 'bịch' },
      { itemId: 'olong-vien', name: 'Olong viên', qty: 3, unit: 'bịch' },
      { itemId: 'olong-cam', name: 'Olong cám', qty: 15, unit: 'bịch' },
      { itemId: 'cf', name: 'CF', qty: 20, unit: 'bịch' },
      { itemId: 'tra-da', name: 'Trà đá', qty: 10, unit: 'bịch' },
    ],
  },
]

export const DEFAULT_SETTINGS = {
  shopName: 'Kho Quán Trà & CF',
  ownerLabel: 'Mợ út',
  pinEnabled: false,
  pinCode: 'admin',
}
