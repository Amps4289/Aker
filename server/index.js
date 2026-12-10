import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  db,
  initDatabase,
  verifyPassword,
  hashPassword,
  listPromotions,
  getPromotionById,
  upsertPromotion,
  deletePromotionById,
  getSettingsMap,
  saveSettingsMap,
  logAudit,
  listRecentAudits,
} from './db.js';

initDatabase();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function loadFontB64(filename) {
  try {
    return fs.readFileSync(path.join(__dirname, 'fonts', filename)).toString('base64');
  } catch {
    return '';
  }
}

const FONT_500_THAI = loadFontB64('prompt-500-thai.woff2');
const FONT_500_LATIN = loadFontB64('prompt-500-latin.woff2');
const FONT_700_THAI = loadFontB64('prompt-700-thai.woff2');
const FONT_700_LATIN = loadFontB64('prompt-700-latin.woff2');

const EMBEDDED_PROMPT_FONT_STYLE =
  FONT_500_THAI && FONT_700_THAI
    ? `<style>
  @font-face { font-family: 'Prompt'; font-weight: 400 600; font-style: normal; src: url('data:font/woff2;base64,${FONT_500_THAI}') format('woff2'); unicode-range: U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC; }
  @font-face { font-family: 'Prompt'; font-weight: 400 600; font-style: normal; src: url('data:font/woff2;base64,${FONT_500_LATIN}') format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
  @font-face { font-family: 'Prompt'; font-weight: 700 900; font-style: normal; src: url('data:font/woff2;base64,${FONT_700_THAI}') format('woff2'); unicode-range: U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC; }
  @font-face { font-family: 'Prompt'; font-weight: 700 900; font-style: normal; src: url('data:font/woff2;base64,${FONT_700_LATIN}') format('woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
  text, tspan { font-family: 'Prompt', 'Leelawadee UI', sans-serif; }
</style>`
    : `<style>text, tspan { font-family: 'Prompt', 'Leelawadee UI', sans-serif; }</style>`;

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '15mb' }));

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  }
  return out;
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const auth = req.headers.authorization || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const token = bearer || cookies.aker_session;
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
  }
  req.user = user;
  next();
}

function requireApprover(req, res, next) {
  if (!req.user || req.user.role !== 'approver') {
    return res.status(403).json({
      error: 'สิทธิ์ไม่เพียงพอ — เฉพาะผู้จัดการร้าน (Approver) เท่านั้นที่ดำเนินการนี้ได้',
    });
  }
  next();
}

function maskSecret(val) {
  if (!val) return '';
  if (val.length > 10) return `${val.slice(0, 6)}••••${val.slice(-4)}`;
  return '••••••';
}

function maskSettings(settings) {
  const fbToken = settings.accessToken || '';
  const geminiKey = settings.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const lineToken = settings.lineChannelAccessToken || '';
  return {
    pageId: settings.pageId || '',
    pageName: settings.pageName || 'Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV',
    pageUrl: settings.pageUrl || 'https://www.facebook.com/akertech.tireandauto',
    hasToken: Boolean(fbToken),
    tokenPreview: maskSecret(fbToken),
    hasGeminiKey: Boolean(geminiKey),
    geminiKeyPreview: maskSecret(geminiKey),
    hasLineToken: Boolean(lineToken),
    lineTokenPreview: maskSecret(lineToken),
    lineTargetId: settings.lineTargetId || '',
    notifyWebhookUrl: settings.notifyWebhookUrl || '',
    mode: fbToken && settings.pageId ? 'live' : 'demo',
  };
}

function cleanToken(val) {
  return String(val || '')
    .trim()
    .replace(/^Bearer\s+/i, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\s+/g, '');
}

async function sendLinePushNotification(promo, submitter) {
  const settings = getSettingsMap();
  const token = cleanToken(settings.lineChannelAccessToken);
  const targetId = cleanToken(settings.lineTargetId);
  if (!token || !targetId) return { sent: false, reason: 'not_configured' };

  const text = `🔔 [Project Aker] มีโปรโมชั่นใหม่รออนุมัติ!\n\n📌 หัวข้อ: ${promo.title}\n📂 หมวด: ${promo.category}\n💰 ราคา: ${promo.promoPrice || '-'}\n👤 ส่งโดย: ${submitter.name}\n\nกรุณาเข้าสู่ระบบแดชบอร์ดเพื่อตรวจสอบและกดอนุมัติครับ`;

  try {
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: targetId,
        messages: [{ type: 'text', text }],
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const detail = errData.details?.[0]?.message || errData.message || `HTTP ${res.status}`;
      console.error('[LINE Push Error]', res.status, detail);
      return { sent: false, status: res.status, error: detail };
    }
    console.log('[LINE Push] Sent approval notification to', targetId);
    return { sent: true, status: res.status };
  } catch (err) {
    console.error('[LINE Push Exception]', err.message);
    return { sent: false, error: err.message };
  }
}

async function sendApprovalWebhook(promo, submitter) {
  const settings = getSettingsMap();
  const webhookUrl = (settings.notifyWebhookUrl || '').trim();
  if (!webhookUrl) return { sent: false, reason: 'no_webhook' };

  const text = `🔔 [Aker Promo] มีโปรโมชั่นใหม่รออนุมัติ!\nหัวข้อ: ${promo.title}\nหมวด: ${promo.category} | ราคา: ${promo.promoPrice}\nส่งโดย: ${submitter.name}\nกรุณาเข้าสู่ระบบแดชบอร์ดเพื่อตรวจสอบและกดอนุมัติ`;

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'promotion.pending_approval',
        text,
        content: text,
        promotion: {
          id: promo.id,
          title: promo.title,
          category: promo.category,
          promoPrice: promo.promoPrice,
          submittedBy: submitter.name,
        },
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    return { sent: false, error: err.message };
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aker-promo-api', db: 'sqlite' });
});

// --- Auth Routes ---
app.post('/api/auth/login', (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      token,
      userRow.id,
      expires.toISOString(),
      now.toISOString()
    );

    res.setHeader(
      'Set-Cookie',
      `aker_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`
    );

    const user = {
      id: userRow.id,
      email: userRow.email,
      name: userRow.name,
      role: userRow.role,
    };
    logAudit('', 'LOGIN', user, 'เข้าสู่ระบบสำเร็จ');
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req);
  if (cookies.aker_session) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(cookies.aker_session);
  }
  res.setHeader('Set-Cookie', 'aker_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  res.json({ user });
});

// --- Team Users (Approver Only) ---
app.get('/api/users', requireAuth, requireApprover, (_req, res) => {
  const rows = db.prepare('SELECT id, email, name, role, created_at FROM users ORDER BY created_at ASC').all();
  res.json(rows);
});

app.post('/api/users', requireAuth, requireApprover, (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const name = (req.body.name || '').trim();
    const role = req.body.role === 'approver' ? 'approver' : 'creator';
    const password = req.body.password || '';
    if (!email || !name || password.length < 6) {
      return res.status(400).json({ error: 'กรุณาระบุอีเมล ชื่อ และรหัสผ่านอย่างน้อย 6 ตัวอักษร' });
    }
    const id = `user-${Date.now()}`;
    const now = new Date().toISOString();
    db.prepare('INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      email,
      name,
      role,
      hashPassword(password),
      now
    );
    logAudit('', 'CREATE_USER', req.user, `เพิ่มผู้ใช้ ${email} (${role})`);
    res.status(201).json({ id, email, name, role, created_at: now });
  } catch (err) {
    if (err.message?.includes('UNIQUE')) {
      return res.status(400).json({ error: 'อีเมลนี้มีอยู่ในระบบแล้ว' });
    }
    res.status(500).json({ error: err.message });
  }
});

// --- Promotions ---
app.get('/api/promotions', requireAuth, (_req, res) => {
  try {
    res.json({
      promotions: listPromotions(),
      audits: listRecentAudits(15),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/promotions', requireAuth, (req, res) => {
  try {
    const now = new Date().toISOString();
    const status = req.body.status === 'pending_approval' ? 'pending_approval' : 'draft';
    const item = upsertPromotion({
      ...req.body,
      id: req.body.id || `promo-${Date.now()}`,
      status,
      createdBy: req.user.name,
      submittedBy: status === 'pending_approval' ? req.user.name : '',
      submittedForApprovalAt: status === 'pending_approval' ? now : '',
      createdAt: now,
      updatedAt: now,
    });
    logAudit(item.id, 'CREATE_PROMO', req.user, `สร้างโปรโมชั่น "${item.title}"`);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/promotions/:id', requireAuth, (req, res) => {
  try {
    const existing = getPromotionById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Promotion not found' });
    }
    const nextStatus =
      req.body.status === 'approved' && req.user.role !== 'approver'
        ? existing.status
        : req.body.status || existing.status;

    const updated = upsertPromotion({
      ...existing,
      ...req.body,
      id: req.params.id,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    logAudit(updated.id, 'UPDATE_PROMO', req.user, `แก้ไข "${updated.title}"`);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/promotions/:id/submit-approval', requireAuth, async (req, res) => {
  try {
    const existing = getPromotionById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Promotion not found' });
    }
    const now = new Date().toISOString();
    const updated = upsertPromotion({
      ...existing,
      ...req.body,
      id: req.params.id,
      status: 'pending_approval',
      submittedBy: req.user.name,
      submittedForApprovalAt: now,
      updatedAt: now,
    });
    logAudit(updated.id, 'SUBMIT_APPROVAL', req.user, `ส่งเพื่ออนุมัติ "${updated.title}"`);
    const [webhookResult, lineResult] = await Promise.all([
      sendApprovalWebhook(updated, req.user),
      sendLinePushNotification(updated, req.user),
    ]);
    res.json({ promotion: updated, webhook: webhookResult, line: lineResult });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/promotions/:id/approve', requireAuth, requireApprover, (req, res) => {
  try {
    const existing = getPromotionById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Promotion not found' });
    }
    const now = new Date().toISOString();
    const updated = upsertPromotion({
      ...existing,
      ...req.body,
      id: req.params.id,
      status: 'approved',
      approvedBy: req.user.name,
      approvedAt: now,
      updatedAt: now,
    });
    logAudit(updated.id, 'APPROVE_PROMO', req.user, `อนุมัติ "${updated.title}"`);
    res.json({ promotion: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/promotions/:id', requireAuth, (req, res) => {
  try {
    const existing = getPromotionById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Promotion not found' });
    }
    deletePromotionById(req.params.id);
    logAudit(req.params.id, 'DELETE_PROMO', req.user, `ลบ "${existing.title}"`);
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Gemini AI Copy & Image Generation ---
function formatGeminiError(err, fallback) {
  console.error('[Gemini Error]', err?.message || err);
  const msg = String(err?.message || '');
  if (err?.status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    return {
      status: 429,
      error: 'โควตา Gemini API ชั่วคราวเต็ม กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
    };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid')) {
    return { status: 400, error: 'Gemini API Key ไม่ถูกต้อง กรุณาตรวจสอบในเมนู "ตั้งค่า API & ทีมงาน"' };
  }
  const shortDetail = msg.replace(/\s+/g, ' ').slice(0, 120);
  return { status: 500, error: shortDetail ? `${fallback}: ${shortDetail}` : fallback };
}

function injectPromptFont(svg) {
  if (!svg) return svg;
  return svg.replace(/<svg\b([^>]*)>/i, `<svg$1>\n${EMBEDDED_PROMPT_FONT_STYLE}`);
}

function extractSvg(rawText) {
  const match = (rawText || '').match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];
  if (!svg.includes('xmlns=')) {
    svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  svg = svg.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;');
  return injectPromptFont(svg);
}

function buildFallbackStudioSvg(category = '') {
  const isEv = category.includes('EV') || category.includes('Battery');
  const isBrake = category.includes('เบรก') || category.includes('ช่วงล่าง');
  const c1 = isEv ? '#0891b2' : isBrake ? '#b91c1c' : '#1d4ed8';
  const c2 = isEv ? '#06b6d4' : isBrake ? '#f97316' : '#3b82f6';
  const glow = isEv ? '#22d3ee' : '#fb923c';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">
  <defs>
    <radialGradient id="bg" cx="50%" cy="46%" r="72%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="55%" stop-color="#0a1f5c"/>
      <stop offset="100%" stop-color="#02081c"/>
    </radialGradient>
    <radialGradient id="flare" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${glow}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1080" fill="url(#bg)"/>
  <g opacity="0.45" stroke="${c2}" stroke-width="5">
    <line x1="-60" y1="260" x2="1140" y2="760"/>
    <line x1="-60" y1="840" x2="1140" y2="240"/>
    <line x1="200" y1="0" x2="1120" y2="520" stroke="${glow}" stroke-width="3"/>
  </g>
  <circle cx="860" cy="260" r="140" fill="url(#flare)"/>
  <circle cx="260" cy="640" r="240" fill="url(#flare)" opacity="0.35"/>
</svg>`;
}

app.post('/api/ai/caption', requireAuth, async (req, res) => {
  try {
    const settings = getSettingsMap();
    const apiKey = (settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'ยังไม่ได้ตั้งค่า Gemini API Key — กรุณาให้ผู้จัดการเพิ่ม Key ในเมนู "ตั้งค่า API & ทีมงาน"',
      });
    }

    const { promo, tone = 'urgent' } = req.body;
    const toneDesc =
      tone === 'pro'
        ? 'มืออาชีพ น่าเชื่อถือ เน้นมาตรฐานศูนย์บริการ'
        : tone === 'friendly'
          ? 'เป็นกันเอง อบอุ่น ชวนคุย'
          : 'โปรแรง กระตุ้นให้รีบทักแชทจองคิว';

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `คุณคือผู้เชี่ยวชาญการตลาดออนไลน์ของศูนย์บริการ "Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV"
จงเขียนแคปชั่นโพสต์ Facebook ภาษาไทย ให้น่าสนใจ อ่านง่าย มีอีโมจิพอเหมาะ และ Hashtag ท้ายโพสต์
โทนภาษา: ${toneDesc}
ข้อมูลโปรโมชั่น:
- หัวข้อ: ${promo?.title || ''}
- หมวดหมู่: ${promo?.category || ''}
- กลุ่มรถ: ${promo?.vehicleSegment || ''}
- ข้อเสนอพิเศษ: ${promo?.offerBadge || ''}
- ราคาโปรฯ: ${promo?.promoPrice || ''} (ราคาปกติ: ${promo?.originalPrice || '-'})
- ขนาด/สเปค: ${promo?.productSpec || ''}
- ยี่ห้อ/รุ่น: ${promo?.productBrand || ''}
- หมดเขต: ${promo?.validUntil || ''}
- CTA: ${promo?.cta || ''}
- เบอร์ติดต่อ: ${promo?.shopContact || 'เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888'}

ตอบกลับเฉพาะตัวแคปชั่นพร้อมโพสต์เท่านั้น ไม่ต้องมีคำอธิบายเพิ่มเติม`;

    let response;
    let lastErr;
    for (const model of ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro']) {
      try {
        response = await ai.models.generateContent({ model, contents: prompt });
        if (response?.text) break;
      } catch (e) {
        if (!lastErr || !String(e?.message || '').includes('404')) {
          lastErr = e;
        }
      }
    }
    if (!response?.text && lastErr) throw lastErr;

    const caption = response.text?.trim();
    if (!caption) throw new Error('Gemini ไม่ได้ส่งข้อความกลับมา');

    logAudit(promo?.id || '', 'AI_CAPTION', req.user, `สร้างแคปชั่นด้วย Gemini (${tone})`);
    res.json({ caption });
  } catch (err) {
    const formatted = formatGeminiError(err, 'ไม่สามารถสร้างแคปชั่นด้วย Gemini ได้');
    res.status(formatted.status).json({ error: formatted.error });
  }
});

app.post('/api/ai/banner-bg', requireAuth, async (req, res) => {
  try {
    const settings = getSettingsMap();
    const apiKey = (settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'ยังไม่ได้ตั้งค่า Gemini API Key — กรุณาให้ผู้จัดการเพิ่ม Key ในเมนู "ตั้งค่า API & ทีมงาน"',
      });
    }

    const { promo } = req.body;
    const ai = new GoogleGenAI({ apiKey });

    // 1. Try raster image generation (if Billing/Quota is available)
    try {
      const imagePrompt = `Create a sleek, high-impact commercial automotive advertising background image (1:1 square) for a tire & auto service center.
Category: ${promo?.category || 'Tire & Auto Service'}.
Product/Subject: ${promo?.productBrand || ''} ${promo?.title || 'high performance car tire and modern vehicle'}.
Style: Deep royal blue and dark carbon studio lighting with dynamic neon blue and warm orange-gold light streaks, clean dark space at the top and bottom for text overlay.
IMPORTANT: DO NOT render any text, letters, numbers, watermarks, or logos in the image. Purely visual photography/3D studio render.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: imagePrompt,
        config: { responseModalities: ['IMAGE'] },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (imgPart) {
        const mime = imgPart.inlineData.mimeType || 'image/png';
        const imageDataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
        logAudit(promo?.id || '', 'AI_IMAGE', req.user, `สร้างภาพพื้นหลังด้วย Gemini AI`);
        return res.json({ imageDataUrl, mode: 'image' });
      }
    } catch {
      // Free Tier has 0 quota for gemini-2.5-flash-image -> fall back to Gemini Free Tier SVG generation
    }

    // 2. Free Tier compatible: use gemini-2.5-flash to design a bespoke 1080x1080 SVG studio background
    let svgCode = null;
    try {
      const svgPrompt = `Design a bold, modern 1080x1080 SVG automotive studio background artwork for a Thai tire & auto service promo.
Category: ${promo?.category || 'ยางรถยนต์'}
Title: ${promo?.title || ''}
Requirements:
- Return ONLY raw <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">...</svg> code, no markdown fences, no explanation.
- Use rich <defs> with <radialGradient> and <linearGradient> (deep navy/royal blue/carbon dark tones + dynamic neon blue/gold/crimson speed rays and glowing bokeh/flare circles).
- NO <text> elements anywhere in the SVG.`;

      const svgRes = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: svgPrompt,
      });
      svgCode = extractSvg(svgRes.text);
    } catch {
      // ignore and use local studio SVG fallback
    }

    if (!svgCode) {
      svgCode = buildFallbackStudioSvg(promo?.category || '');
    }

    const imageDataUrl = `data:image/svg+xml;base64,${Buffer.from(svgCode, 'utf8').toString('base64')}`;
    logAudit(promo?.id || '', 'AI_IMAGE', req.user, `สร้างพื้นหลังด้วย Gemini AI (Free Tier SVG)`);
    res.json({ imageDataUrl, mode: 'svg-free-tier' });
  } catch (err) {
    const formatted = formatGeminiError(err, 'ไม่สามารถสร้างภาพด้วย Gemini AI ได้');
    res.status(formatted.status).json({ error: formatted.error });
  }
});

app.post('/api/ai/full-banner', requireAuth, async (req, res) => {
  try {
    const settings = getSettingsMap();
    const apiKey = (settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'ยังไม่ได้ตั้งค่า Gemini API Key — กรุณาให้ผู้จัดการเพิ่ม Key ในเมนู "ตั้งค่า API & ทีมงาน"',
      });
    }

    const { promo, brief = '' } = req.body;
    const detailsText =
      brief.trim() ||
      [
        promo?.title,
        promo?.productBrand,
        promo?.offerBadge,
        promo?.promoPrice,
        promo?.productSpec,
        promo?.compatibleCars,
        promo?.validUntil ? `หมดเขต ${promo.validUntil}` : '',
      ]
        .filter(Boolean)
        .join('\n');

    const ai = new GoogleGenAI({ apiKey });

    // 1. Try photorealistic studio visual via gemini-2.5-flash-image (NO text so Thai typography never garbles)
    try {
      const fullImgPrompt = `Create a photorealistic 1:1 commercial automotive studio product photograph for a tire & auto service center advertisement.
Category: ${promo?.category || 'Tire & Auto Service'}.
Subject based on this promo: ${detailsText}
Visual composition:
- Place the hero automotive subject (e.g., 4 sleek performance car tires with alloy rims, or modern car/EV/battery/brake components) prominently in the middle-left area.
- Deep royal blue (#0a2e8a) and dark carbon studio background with subtle diagonal neon blue and warm orange (#f97316) rim lighting streaks.
- Leave clean, uncluttered dark space at the top (top 32%) and bottom (bottom 15%) for text and logo overlay.
CRITICAL RULE: DO NOT render ANY text, words, letters, numbers, Thai characters, watermarks, badges, or logos anywhere in the image. Purely visual product photography only.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: fullImgPrompt,
        config: { responseModalities: ['IMAGE'] },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (imgPart) {
        const mime = imgPart.inlineData.mimeType || 'image/png';
        const imageDataUrl = `data:${mime};base64,${imgPart.inlineData.data}`;
        logAudit(promo?.id || '', 'AI_FULL_BANNER', req.user, `ให้ Gemini สร้างภาพสินค้า+พื้นหลัง (Hybrid No-Garble Text)`);
        return res.json({ imageDataUrl, mode: 'hybrid-image' });
      }
    } catch {
      // Free Tier -> fall back to Gemini Free Tier complete SVG poster design
    }

    // 2. Free Tier: let Gemini (gemini-2.5-flash / gemini-2.5-flash-lite) design the ENTIRE 1080x1080 SVG poster
    let svgCode = null;
    let lastErr = null;
    const svgPosterPrompt = `You are an expert Thai automotive graphic designer creating a complete 1080x1080 promotional poster in pure SVG for "Aker Tech Tire & Auto Center".
Category: ${promo?.category || 'ยางรถยนต์'}
User's Promotional Details (MUST include ALL key info accurately in Thai/English):
${detailsText}
Shop Footer: ${promo?.shopContact || 'ศูนย์บริการ Fast Fit ครบวงจร • เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888'}

Design Requirements:
1. Return ONLY raw valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">...</svg> code. No markdown fences, no commentary.
2. Escape any "&" inside text as "&amp;".
3. Use font-family="Prompt, Inter, sans-serif" for all <text> elements.
4. Design a rich, high-contrast commercial poster layout:
   - Deep navy/royal blue or dark carbon radial gradient background with dynamic neon speed streaks and spotlight flares.
   - Stylized vector graphic illustration fitting the category (e.g., bold 3D-style tire tread & alloy rim, or battery/brake/EV graphic) positioned cleanly without overlapping text.
   - Clear visual hierarchy: Brand/Model headline at top, eye-catching orange-gold or crimson discount/offer highlight box, pill badges for installment/promo terms, clean card/list for tire sizes/specs, expiry date badge, and a dark bottom bar with "Aker Tech Tire & Auto Center" + phone number.
5. Keep all text safely inside x=60..1020 and y=60..1020 so nothing is clipped.`;

    for (const model of ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro']) {
      try {
        const svgRes = await ai.models.generateContent({ model, contents: svgPosterPrompt });
        svgCode = extractSvg(svgRes.text);
        if (svgCode) break;
      } catch (e) {
        if (!lastErr || !String(e?.message || '').includes('404')) {
          lastErr = e;
        }
      }
    }

    if (!svgCode) {
      if (lastErr && String(lastErr.message || '').includes('API_KEY_INVALID')) {
        throw lastErr;
      }
      // Clean fallback SVG if model output wasn't valid SVG
      const escapeXml = (s) =>
        String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const lines = detailsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 5);
      svgCode = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">
  <defs>
    <radialGradient id="g" cx="50%" cy="40%" r="75%">
      <stop offset="0%" stop-color="#1d4ed8"/>
      <stop offset="55%" stop-color="#0a1f5c"/>
      <stop offset="100%" stop-color="#02081c"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1080" fill="url(#g)"/>
  <rect x="0" y="0" width="1080" height="16" fill="#dc2626"/>
  <text x="540" y="110" text-anchor="middle" fill="#facc15" font-family="Prompt, Inter, sans-serif" font-size="38" font-weight="700">AKER TECH TIRE &amp; AUTO CENTER</text>
  ${lines
    .map(
      (line, idx) =>
        `<text x="540" y="${260 + idx * 110}" text-anchor="middle" fill="${idx === 1 ? '#fb923c' : '#ffffff'}" font-family="Prompt, Inter, sans-serif" font-size="${idx === 1 ? 52 : 38}" font-weight="700">${escapeXml(line)}</text>`
    )
    .join('\n  ')}
  <rect x="0" y="940" width="1080" height="140" fill="#03081a"/>
  <text x="540" y="1020" text-anchor="middle" fill="#ffffff" font-family="Prompt, Inter, sans-serif" font-size="30" font-weight="600">${escapeXml(promo?.shopContact || 'เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888')}</text>
</svg>`;
      svgCode = injectPromptFont(svgCode);
    }

    const imageDataUrl = `data:image/svg+xml;base64,${Buffer.from(svgCode, 'utf8').toString('base64')}`;
    logAudit(promo?.id || '', 'AI_FULL_BANNER', req.user, `ให้ Gemini ออกแบบแบนเนอร์ทั้งหมด (Free Tier SVG)`);
    res.json({ imageDataUrl, mode: 'svg-free-tier' });
  } catch (err) {
    const formatted = formatGeminiError(err, 'ไม่สามารถให้ Gemini ออกแบบแบนเนอร์ได้');
    res.status(formatted.status).json({ error: formatted.error });
  }
});

// --- Settings ---
app.get('/api/settings', requireAuth, (_req, res) => {
  try {
    res.json(maskSettings(getSettingsMap()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', requireAuth, requireApprover, (req, res) => {
  try {
    const current = getSettingsMap();
    const next = {
      pageId: req.body.pageId ?? current.pageId,
      pageName: req.body.pageName || current.pageName,
      pageUrl: req.body.pageUrl || current.pageUrl,
      notifyWebhookUrl: req.body.notifyWebhookUrl ?? current.notifyWebhookUrl,
      lineTargetId: req.body.lineTargetId !== undefined ? cleanToken(req.body.lineTargetId) : current.lineTargetId,
      accessToken: req.body.clearToken
        ? ''
        : req.body.accessToken && req.body.accessToken.trim()
          ? req.body.accessToken.trim()
          : current.accessToken,
      geminiApiKey: req.body.clearGeminiKey
        ? ''
        : req.body.geminiApiKey && req.body.geminiApiKey.trim()
          ? req.body.geminiApiKey.trim()
          : current.geminiApiKey,
      lineChannelAccessToken: req.body.clearLineToken
        ? ''
        : req.body.lineChannelAccessToken && cleanToken(req.body.lineChannelAccessToken)
          ? cleanToken(req.body.lineChannelAccessToken)
          : current.lineChannelAccessToken,
    };
    saveSettingsMap(next);
    logAudit('', 'UPDATE_SETTINGS', req.user, 'อัปเดตการตั้งค่า API');
    res.json(maskSettings(next));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings/test', requireAuth, requireApprover, async (req, res) => {
  try {
    const saved = getSettingsMap();
    const pageId = (req.body.pageId || saved.pageId || '').trim();
    const accessToken = (req.body.accessToken || saved.accessToken || '').trim();

    if (!pageId || !accessToken) {
      return res.status(400).json({
        ok: false,
        error: 'กรุณาระบุทั้ง Facebook Page ID และ Page Access Token เพื่อทดสอบการเชื่อมต่อ',
      });
    }

    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}?fields=id,name,fan_count,link&access_token=${encodeURIComponent(accessToken)}`;
    const fbRes = await fetch(url);
    const data = await fbRes.json();

    if (!fbRes.ok || data.error) {
      return res.status(400).json({
        ok: false,
        error: data.error?.message || 'ไม่สามารถเชื่อมต่อกับ Facebook Graph API ได้',
      });
    }

    res.json({
      ok: true,
      page: { id: data.id, name: data.name, fanCount: data.fan_count, link: data.link },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/settings/test-line', requireAuth, requireApprover, async (req, res) => {
  try {
    const saved = getSettingsMap();
    const token = cleanToken(req.body.lineChannelAccessToken || saved.lineChannelAccessToken);
    const targetId = cleanToken(req.body.lineTargetId || saved.lineTargetId);

    if (!token || !targetId) {
      return res.status(400).json({
        ok: false,
        error: 'กรุณาระบุทั้ง LINE Channel Access Token และ LINE User/Group ID',
      });
    }

    const lineRes = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: targetId,
        messages: [
          {
            type: 'text',
            text: '✅ ทดสอบการเชื่อมต่อ LINE Messaging API จากแดชบอร์ด Project Aker สำเร็จ!',
          },
        ],
      }),
    });

    if (!lineRes.ok) {
      const errData = await lineRes.json().catch(() => ({}));
      return res.status(400).json({
        ok: false,
        error: errData.message || `LINE API ตอบกลับสถานะ ${lineRes.status}`,
      });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// --- Facebook Publish (Approver Only + Must be Approved) ---
app.post('/api/facebook/publish', requireAuth, requireApprover, async (req, res) => {
  try {
    const { promotion, mode = 'now', scheduledFor = '' } = req.body;
    if (!promotion || !promotion.caption) {
      return res.status(400).json({ error: 'กรุณาระบุข้อความแคปชั่นสำหรับโพสต์' });
    }

    const stored = promotion.id ? getPromotionById(promotion.id) : null;
    const effectiveStatus = stored ? stored.status : promotion.status;
    if (effectiveStatus !== 'approved') {
      return res.status(403).json({
        error: 'รออนุมัติ — กรุณากดอนุมัติโปรโมชั่นก่อนโพสต์ลง Facebook',
      });
    }

    const isScheduled = mode === 'schedule';
    if (isScheduled && !scheduledFor) {
      return res.status(400).json({ error: 'กรุณาเลือกวันและเวลาที่ต้องการตั้งเวลาโพสต์' });
    }

    const settings = getSettingsMap();
    const now = new Date().toISOString();
    let fbPostId = '';
    let demoMode = true;

    if (settings.pageId && settings.accessToken) {
      demoMode = false;
      const baseUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(settings.pageId)}`;

      if (promotion.imageDataUrl && promotion.imageDataUrl.startsWith('data:image/')) {
        const [meta, b64] = promotion.imageDataUrl.split(',');
        const mimeMatch = meta.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
        const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
        const buffer = Buffer.from(b64, 'base64');
        const blob = new Blob([buffer], { type: mimeType });

        const form = new FormData();
        form.append('source', blob, 'aker-promo.png');
        form.append('caption', promotion.caption);
        form.append('access_token', settings.accessToken);
        if (isScheduled) {
          const unixTs = Math.floor(new Date(scheduledFor).getTime() / 1000);
          form.append('published', 'false');
          form.append('scheduled_publish_time', String(unixTs));
        }

        const fbRes = await fetch(`${baseUrl}/photos`, { method: 'POST', body: form });
        const fbData = await fbRes.json();
        if (!fbRes.ok || fbData.error) {
          return res.status(400).json({
            error: fbData.error?.message || 'Facebook API ปฏิเสธการโพสต์รูปภาพ',
          });
        }
        fbPostId = fbData.post_id || fbData.id;
      } else {
        const params = new URLSearchParams({
          message: promotion.caption,
          access_token: settings.accessToken,
        });
        if (isScheduled) {
          const unixTs = Math.floor(new Date(scheduledFor).getTime() / 1000);
          params.set('published', 'false');
          params.set('scheduled_publish_time', String(unixTs));
        }
        const fbRes = await fetch(`${baseUrl}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params.toString(),
        });
        const fbData = await fbRes.json();
        if (!fbRes.ok || fbData.error) {
          return res.status(400).json({
            error: fbData.error?.message || 'Facebook API ปฏิเสธการโพสต์ข้อความ',
          });
        }
        fbPostId = fbData.id;
      }
    } else {
      fbPostId = `demo_aker_${Date.now()}`;
    }

    const savedPromo = upsertPromotion({
      ...stored,
      ...promotion,
      id: promotion.id || `promo-${Date.now()}`,
      status: isScheduled ? 'scheduled' : 'published',
      fbPostId,
      publishedAt: isScheduled ? '' : now,
      scheduledFor: isScheduled ? scheduledFor : '',
      updatedAt: now,
    });

    logAudit(
      savedPromo.id,
      isScheduled ? 'SCHEDULE_FB' : 'PUBLISH_FB',
      req.user,
      `${isScheduled ? 'ตั้งเวลาโพสต์' : 'โพสต์ลง Facebook'} (${demoMode ? 'Demo' : 'Live'})`
    );

    res.json({ ok: true, demoMode, fbPostId, promotion: savedPromo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Aker Promo API (SQLite + Auth + Gemini) listening on http://localhost:${PORT}`);
});
