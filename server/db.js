import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'aker.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = (storedHash || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('creator', 'approver')),
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT DEFAULT '',
      vehicle_segment TEXT DEFAULT '',
      offer_badge TEXT DEFAULT '',
      promo_price TEXT DEFAULT '',
      original_price TEXT DEFAULT '',
      valid_until TEXT DEFAULT '',
      cta TEXT DEFAULT '',
      caption TEXT DEFAULT '',
      banner_theme TEXT DEFAULT 'aker-ad-blue',
      product_spec TEXT DEFAULT '',
      product_brand TEXT DEFAULT '',
      product_badge TEXT DEFAULT '',
      compatible_cars TEXT DEFAULT '',
      shop_contact TEXT DEFAULT '',
      product_image_url TEXT DEFAULT '',
      image_data_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      fb_post_id TEXT DEFAULT '',
      published_at TEXT DEFAULT '',
      scheduled_for TEXT DEFAULT '',
      created_by TEXT DEFAULT '',
      submitted_by TEXT DEFAULT '',
      submitted_for_approval_at TEXT DEFAULT '',
      approved_by TEXT DEFAULT '',
      approved_at TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      promo_id TEXT,
      action TEXT NOT NULL,
      actor_email TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      detail TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  // Seed default users if empty
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount === 0) {
    const now = new Date().toISOString();
    const insertUser = db.prepare(
      'INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertUser.run(
      'user-staff-1',
      'staff@akertech.com',
      'ทีมการตลาด (Staff)',
      'creator',
      hashPassword('aker1234'),
      now
    );
    insertUser.run(
      'user-manager-1',
      'manager@akertech.com',
      'ผู้จัดการร้าน (Manager)',
      'approver',
      hashPassword('aker1234'),
      now
    );
  }

  // Migrate or seed promotions if empty
  const promoCount = db.prepare('SELECT COUNT(*) AS cnt FROM promotions').get().cnt;
  if (promoCount === 0) {
    const legacyFile = path.join(DATA_DIR, 'promotions.json');
    let seedList = [];
    if (fs.existsSync(legacyFile)) {
      try {
        seedList = JSON.parse(fs.readFileSync(legacyFile, 'utf8'));
      } catch {
        seedList = [];
      }
    }

    if (seedList.length === 0) {
      seedList = [
        {
          id: 'promo-101',
          title: 'โปรเปลี่ยนยาง 4 เส้น แถมฟรีตั้งศูนย์ 3D + ถ่วงล้อ',
          category: 'ยางรถยนต์',
          vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
          offerBadge: '4 เส้น',
          promoPrice: '15,599.-',
          originalPrice: '18,900.-',
          validUntil: '2026-12-31',
          cta: 'พร้อมเปลี่ยนให้เรียบร้อย',
          caption: '🔥 โปรแรงส่งท้ายปี! เปลี่ยนยาง 4 เส้นที่ Aker Tech Tire & Auto Center\n\n✅ ฟรี! ตั้งศูนย์ 3D + ถ่วงล้อ\n✅ รองรับรถญี่ปุ่น ยุโรป และ EV\n\n#AkerTech #เปลี่ยนยาง',
          bannerTheme: 'aker-ad-blue',
          status: 'published',
          fbPostId: 'demo_aker_101',
          publishedAt: '2026-12-05T09:30:00.000Z',
          createdBy: 'ทีมการตลาด (Staff)',
          approvedBy: 'ผู้จัดการร้าน (Manager)',
          createdAt: '2026-12-05T09:00:00.000Z',
          updatedAt: '2026-12-05T09:30:00.000Z',
        },
      ];
    }

    for (const p of seedList) {
      upsertPromotion(p);
    }
  }

  // Migrate or seed settings if empty
  const settingsCount = db.prepare('SELECT COUNT(*) AS cnt FROM settings').get().cnt;
  if (settingsCount === 0) {
    const legacySettings = path.join(DATA_DIR, 'settings.json');
    let initial = {
      pageId: '',
      pageName: 'Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV',
      pageUrl: 'https://www.facebook.com/akertech.tireandauto',
      accessToken: '',
      geminiApiKey: '',
      notifyWebhookUrl: '',
      lineChannelAccessToken: '',
      lineTargetId: '',
    };
    if (fs.existsSync(legacySettings)) {
      try {
        initial = { ...initial, ...JSON.parse(fs.readFileSync(legacySettings, 'utf8')) };
      } catch {
        // ignore
      }
    }
    saveSettingsMap(initial);
  }
}

export function rowToPromo(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    vehicleSegment: row.vehicle_segment,
    offerBadge: row.offer_badge,
    promoPrice: row.promo_price,
    originalPrice: row.original_price,
    validUntil: row.valid_until,
    cta: row.cta,
    caption: row.caption,
    bannerTheme: row.banner_theme,
    productSpec: row.product_spec,
    productBrand: row.product_brand,
    productBadge: row.product_badge,
    compatibleCars: row.compatible_cars,
    shopContact: row.shop_contact,
    productImageUrl: row.product_image_url,
    imageDataUrl: row.image_data_url,
    status: row.status,
    fbPostId: row.fb_post_id,
    publishedAt: row.published_at,
    scheduledFor: row.scheduled_for,
    createdBy: row.created_by,
    submittedBy: row.submitted_by,
    submittedForApprovalAt: row.submitted_for_approval_at,
    approvedBy: row.approved_by,
    approvedAt: row.approved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listPromotions() {
  const rows = db.prepare('SELECT * FROM promotions ORDER BY updated_at DESC').all();
  return rows.map(rowToPromo);
}

export function getPromotionById(id) {
  const row = db.prepare('SELECT * FROM promotions WHERE id = ?').get(id);
  return rowToPromo(row);
}

export function upsertPromotion(p) {
  const now = new Date().toISOString();
  const id = p.id || `promo-${Date.now()}`;
  const stmt = db.prepare(`
    INSERT INTO promotions (
      id, title, category, vehicle_segment, offer_badge, promo_price, original_price,
      valid_until, cta, caption, banner_theme, product_spec, product_brand,
      product_badge, compatible_cars, shop_contact, product_image_url, image_data_url,
      status, fb_post_id, published_at, scheduled_for, created_by, submitted_by,
      submitted_for_approval_at, approved_by, approved_at, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      category = excluded.category,
      vehicle_segment = excluded.vehicle_segment,
      offer_badge = excluded.offer_badge,
      promo_price = excluded.promo_price,
      original_price = excluded.original_price,
      valid_until = excluded.valid_until,
      cta = excluded.cta,
      caption = excluded.caption,
      banner_theme = excluded.banner_theme,
      product_spec = excluded.product_spec,
      product_brand = excluded.product_brand,
      product_badge = excluded.product_badge,
      compatible_cars = excluded.compatible_cars,
      shop_contact = excluded.shop_contact,
      product_image_url = excluded.product_image_url,
      image_data_url = excluded.image_data_url,
      status = excluded.status,
      fb_post_id = excluded.fb_post_id,
      published_at = excluded.published_at,
      scheduled_for = excluded.scheduled_for,
      created_by = excluded.created_by,
      submitted_by = excluded.submitted_by,
      submitted_for_approval_at = excluded.submitted_for_approval_at,
      approved_by = excluded.approved_by,
      approved_at = excluded.approved_at,
      updated_at = excluded.updated_at
  `);

  stmt.run(
    id,
    p.title || '',
    p.category || '',
    p.vehicleSegment || '',
    p.offerBadge || '',
    p.promoPrice || '',
    p.originalPrice || '',
    p.validUntil || '',
    p.cta || '',
    p.caption || '',
    p.bannerTheme || 'aker-ad-blue',
    p.productSpec || '',
    p.productBrand || '',
    p.productBadge || '',
    p.compatibleCars || '',
    p.shopContact || '',
    p.productImageUrl || '',
    p.imageDataUrl || '',
    p.status || 'draft',
    p.fbPostId || '',
    p.publishedAt || '',
    p.scheduledFor || '',
    p.createdBy || '',
    p.submittedBy || '',
    p.submittedForApprovalAt || '',
    p.approvedBy || '',
    p.approvedAt || '',
    p.createdAt || now,
    p.updatedAt || now
  );

  return getPromotionById(id);
}

export function deletePromotionById(id) {
  const res = db.prepare('DELETE FROM promotions WHERE id = ?').run(id);
  return res.changes > 0;
}

export function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {
    pageId: '',
    pageName: 'Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV',
    pageUrl: 'https://www.facebook.com/akertech.tireandauto',
    accessToken: '',
    geminiApiKey: '',
    notifyWebhookUrl: '',
    lineChannelAccessToken: '',
    lineTargetId: '',
  };
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export function saveSettingsMap(map) {
  const stmt = db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);
  for (const [k, v] of Object.entries(map)) {
    stmt.run(k, String(v ?? ''));
  }
}

export function logAudit(promoId, action, user, detail = '') {
  db.prepare(
    'INSERT INTO audit_logs (promo_id, action, actor_email, actor_name, actor_role, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    promoId || '',
    action,
    user?.email || 'system',
    user?.name || 'System',
    user?.role || 'system',
    detail,
    new Date().toISOString()
  );
}

export function listRecentAudits(limit = 20) {
  return db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?').all(limit);
}
