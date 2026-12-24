import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import mysql from 'mysql2/promise'
import { DEFAULT_ITEMS, DEFAULT_REPORTS, DEFAULT_SETTINGS } from './seedData.js'

const app = express()
const PORT = Number(process.env.PORT || 4000)

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(null, true)
    },
  }),
)
app.use(express.json({ limit: '2mb' }))

const useSSL = String(process.env.DB_SSL || 'true').toLowerCase() !== 'false'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'defaultdb',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: useSSL ? { rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: 5,
})

function mapItemRow(row) {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    unit: row.unit,
    stock: Number(row.stock),
    minStock: Number(row.min_stock),
    order: Number(row.sort_order),
  }
}

function mapReportRow(row) {
  return {
    id: row.id,
    date: row.report_date,
    type: row.report_type,
    createdAt: row.created_at,
    note: row.note || '',
    movements: JSON.parse(row.movements_json || '[]'),
    remaining: JSON.parse(row.remaining_json || '[]'),
  }
}

function mapSettingsRow(row) {
  if (!row) return { ...DEFAULT_SETTINGS }
  return {
    shopName: row.shop_name,
    ownerLabel: row.owner_label,
    pinEnabled: Boolean(row.pin_enabled),
    pinCode: row.pin_code || 'admin',
  }
}

async function initDatabase() {
  if (!process.env.DB_HOST || !process.env.DB_USER) {
    throw new Error('Thiếu biến môi trường DB_HOST / DB_USER để kết nối MySQL.')
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id VARCHAR(120) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      short_name VARCHAR(255) NOT NULL,
      unit VARCHAR(64) NOT NULL DEFAULT 'bịch',
      stock INT NOT NULL DEFAULT 0,
      min_stock INT NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reports (
      id VARCHAR(120) PRIMARY KEY,
      report_date VARCHAR(20) NOT NULL,
      report_type VARCHAR(40) NOT NULL DEFAULT 'export_counter',
      created_at VARCHAR(40) NOT NULL,
      note TEXT,
      movements_json LONGTEXT NOT NULL,
      remaining_json LONGTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      id INT PRIMARY KEY,
      shop_name VARCHAR(255) NOT NULL,
      owner_label VARCHAR(255) NOT NULL,
      pin_enabled TINYINT(1) NOT NULL DEFAULT 0,
      pin_code VARCHAR(64) NOT NULL DEFAULT 'admin'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  const [[{ itemCount }]] = await pool.query('SELECT COUNT(*) AS itemCount FROM items')
  if (itemCount === 0) {
    await seedDefaults()
    console.log('Đã tự động tạo dữ liệu mẫu ban đầu trên MySQL.')
  }
}

async function seedDefaults(conn = pool) {
  await conn.query('DELETE FROM items')
  await conn.query('DELETE FROM reports')
  await conn.query('DELETE FROM settings')

  for (const item of DEFAULT_ITEMS) {
    await conn.query(
      'INSERT INTO items (id, name, short_name, unit, stock, min_stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [item.id, item.name, item.shortName || item.name, item.unit || 'bịch', item.stock, item.minStock, item.order || 0],
    )
  }

  for (const report of DEFAULT_REPORTS) {
    await conn.query(
      'INSERT INTO reports (id, report_date, report_type, created_at, note, movements_json, remaining_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        report.id,
        report.date,
        report.type || 'export_counter',
        report.createdAt || new Date().toISOString(),
        report.note || '',
        JSON.stringify(report.movements || []),
        JSON.stringify(report.remaining || []),
      ],
    )
  }

  await conn.query(
    'INSERT INTO settings (id, shop_name, owner_label, pin_enabled, pin_code) VALUES (1, ?, ?, ?, ?)',
    [DEFAULT_SETTINGS.shopName, DEFAULT_SETTINGS.ownerLabel, DEFAULT_SETTINGS.pinEnabled ? 1 : 0, DEFAULT_SETTINGS.pinCode],
  )
}

async function replaceItems(conn, items) {
  await conn.query('DELETE FROM items')
  for (const item of items) {
    await conn.query(
      'INSERT INTO items (id, name, short_name, unit, stock, min_stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        item.id,
        item.name,
        item.shortName || item.name,
        item.unit || 'bịch',
        Number(item.stock) || 0,
        Number(item.minStock) || 0,
        Number(item.order) || 0,
      ],
    )
  }
}

// Endpoint health check cho Render & UptimeRobot
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, db: 'connected', time: new Date().toISOString() })
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// Lấy toàn bộ trạng thái kho
app.get('/api/state', async (_req, res) => {
  try {
    const [itemRows] = await pool.query('SELECT * FROM items ORDER BY sort_order ASC, id ASC')
    const [reportRows] = await pool.query(
      'SELECT * FROM reports ORDER BY report_date DESC, created_at DESC',
    )
    const [settingRows] = await pool.query('SELECT * FROM settings WHERE id = 1 LIMIT 1')

    res.json({
      items: itemRows.map(mapItemRow),
      reports: reportRows.map(mapReportRow),
      settings: mapSettingsRow(settingRows[0]),
    })
  } catch (err) {
    console.error('GET /api/state error:', err)
    res.status(500).json({ error: 'Không đọc được dữ liệu từ MySQL.' })
  }
})

// Cập nhật danh sách nguyên liệu
app.put('/api/items', async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : null
  if (!items) return res.status(400).json({ error: 'Danh sách items không hợp lệ.' })

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await replaceItems(conn, items)
    await conn.commit()
    res.json({ ok: true, count: items.length })
  } catch (err) {
    await conn.rollback()
    console.error('PUT /api/items error:', err)
    res.status(500).json({ error: 'Không lưu được danh sách nguyên liệu.' })
  } finally {
    conn.release()
  }
})

// Lưu phiếu báo cáo mới & cập nhật toàn bộ items trong 1 transaction
app.post('/api/reports', async (req, res) => {
  const { report, items } = req.body || {}
  if (!report || !report.id) return res.status(400).json({ error: 'Phiếu báo cáo không hợp lệ.' })

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query(
      'INSERT INTO reports (id, report_date, report_type, created_at, note, movements_json, remaining_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        report.id,
        report.date,
        report.type || 'export_counter',
        report.createdAt || new Date().toISOString(),
        report.note || '',
        JSON.stringify(report.movements || []),
        JSON.stringify(report.remaining || []),
      ],
    )
    if (Array.isArray(items)) {
      await replaceItems(conn, items)
    }
    await conn.commit()
    res.status(201).json({ ok: true, report })
  } catch (err) {
    await conn.rollback()
    console.error('POST /api/reports error:', err)
    res.status(500).json({ error: 'Không lưu được phiếu báo cáo.' })
  } finally {
    conn.release()
  }
})

// Xóa phiếu báo cáo
app.delete('/api/reports/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM reports WHERE id = ?', [req.params.id])
    res.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/reports error:', err)
    res.status(500).json({ error: 'Không xóa được phiếu báo cáo.' })
  }
})

// Cập nhật cài đặt chung
app.put('/api/settings', async (req, res) => {
  const s = req.body?.settings
  if (!s) return res.status(400).json({ error: 'Settings không hợp lệ.' })

  try {
    await pool.query(
      `INSERT INTO settings (id, shop_name, owner_label, pin_enabled, pin_code)
       VALUES (1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         shop_name = VALUES(shop_name),
         owner_label = VALUES(owner_label),
         pin_enabled = VALUES(pin_enabled),
         pin_code = VALUES(pin_code)`,
      [
        s.shopName || DEFAULT_SETTINGS.shopName,
        s.ownerLabel || DEFAULT_SETTINGS.ownerLabel,
        s.pinEnabled ? 1 : 0,
        s.pinCode || 'admin',
      ],
    )
    res.json({ ok: true })
  } catch (err) {
    console.error('PUT /api/settings error:', err)
    res.status(500).json({ error: 'Không lưu được cài đặt.' })
  }
})

// Khôi phục dữ liệu mẫu ban đầu
app.post('/api/reset', async (_req, res) => {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await seedDefaults(conn)
    await conn.commit()
    res.json({
      items: DEFAULT_ITEMS,
      reports: DEFAULT_REPORTS,
      settings: DEFAULT_SETTINGS,
    })
  } catch (err) {
    await conn.rollback()
    console.error('POST /api/reset error:', err)
    res.status(500).json({ error: 'Không khôi phục được dữ liệu mẫu.' })
  } finally {
    conn.release()
  }
})

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server chạy tại cổng ${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Lỗi khởi tạo database:', err.message)
    process.exit(1)
  })
