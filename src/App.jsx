import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  LayoutGrid,
  LogOut,
  Megaphone,
  Save,
  Send,
  SendToBack,
  Settings,
  Sparkles,
  Wand2,
} from 'lucide-react';
import BannerCanvas from './components/BannerCanvas';
import CampaignsTable from './components/CampaignsTable';
import FacebookPreview from './components/FacebookPreview';
import LoginView from './components/LoginView';
import SettingsView from './components/SettingsView';
import {
  BANNER_THEMES,
  CATEGORIES,
  PROMO_TEMPLATES,
  VEHICLE_SEGMENTS,
  generateCaption,
} from './data/presets';

function createEmptyPromo() {
  const base = {
    id: '',
    title: 'ยางสายลุย...สำหรับปิคอัพและ SUV',
    category: 'ยางรถยนต์',
    vehicleSegment: 'ทุกรุ่น (ญี่ปุ่น / ยุโรป / EV)',
    offerBadge: '4 เส้น',
    promoPrice: '15,599.-',
    originalPrice: '18,900.-',
    validUntil: '2026-12-31',
    cta: 'พร้อมเปลี่ยนให้เรียบร้อย',
    bannerTheme: 'aker-ad-blue',
    productSpec: 'ขนาด 265/65R17',
    productBrand: 'DUNLOP GRANDTREK AT5',
    productBadge: 'ยางใหม่ปี 26 จำนวนจำกัด',
    compatibleCars: 'Toyota Revo, Isuzu D-max, Ford Ranger',
    shopContact: 'เปิดบริการทุกวัน 08:00-19:00 น. โทร 097-028-9888',
    productImageUrl: '',
    aiBackgroundUrl: '',
    aiFullBannerUrl: '',
    aiDesignBrief:
      'Dunlop sport MAXX LUX made in Japan\nชุด 4 เส้น ส่วนลด 2,000 บาท ผ่อน 0% 10 เดือน\nขนาด 225/50R18, 245/50R19\nหมดเขต 31 ธันวาคม 2569',
    imageDataUrl: '',
    scheduledFor: '',
    status: 'draft',
  };
  return {
    ...base,
    caption: generateCaption(base, 'urgent'),
  };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [activeTab, setActiveTab] = useState('studio');
  const [promotions, setPromotions] = useState([]);
  const [audits, setAudits] = useState([]);
  const [settings, setSettings] = useState({
    pageId: '',
    pageName: 'Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV',
    pageUrl: 'https://www.facebook.com/akertech.tireandauto',
    hasToken: false,
    hasGeminiKey: false,
    mode: 'demo',
  });
  const [promo, setPromo] = useState(createEmptyPromo);
  const [scheduleMode, setScheduleMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const isApprover = user?.role === 'approver';

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadProtectedData = useCallback(async () => {
    try {
      const [promosRes, settingsRes] = await Promise.all([
        fetch('/api/promotions'),
        fetch('/api/settings'),
      ]);
      if (promosRes.ok) {
        const data = await promosRes.json();
        setPromotions(data.promotions || []);
        setAudits(data.audits || []);
      }
      if (settingsRes.ok) {
        const cfg = await settingsRes.json();
        setSettings(cfg);
      }
    } catch {
      notify('ไม่สามารถโหลดข้อมูลจากเซิร์ฟเวอร์ได้', 'error');
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
          loadProtectedData();
        }
        setAuthChecked(true);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [loadProtectedData]);

  const handleLoggedIn = (loggedInUser) => {
    setUser(loggedInUser);
    loadProtectedData();
    notify(`ยินดีต้อนรับ ${loggedInUser.name}`);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setPromotions([]);
    setAudits([]);
  };

  const updateField = (field, value) => {
    setPromo((prev) => ({ ...prev, [field]: value }));
  };

  const applyTemplate = (tpl) => {
    setPromo((prev) => {
      const next = {
        ...prev,
        id: '',
        title: tpl.title,
        category: tpl.category,
        vehicleSegment: tpl.vehicleSegment,
        offerBadge: tpl.offerBadge,
        promoPrice: tpl.promoPrice,
        originalPrice: tpl.originalPrice,
        cta: tpl.cta,
        bannerTheme: tpl.bannerTheme || prev.bannerTheme,
        status: 'draft',
      };
      next.caption = generateCaption(next, 'urgent');
      return next;
    });
    notify(`โหลดเทมเพลต "${tpl.label}" เรียบร้อยแล้ว`);
  };

  const handleGenerateCaption = (tone) => {
    const nextCaption = generateCaption(promo, tone);
    updateField('caption', nextCaption);
    notify('สร้างข้อความแคปชั่นโปรโมชั่นใหม่แล้ว');
  };

  const handleAiCaption = async (tone = 'urgent') => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promo, tone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'สร้างแคปชั่นด้วย Gemini ไม่สำเร็จ');
      updateField('caption', data.caption);
      notify('สร้างแคปชั่นด้วย Gemini AI เรียบร้อยแล้ว');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateAiBg = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/banner-bg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'สร้างภาพด้วย Gemini AI ไม่สำเร็จ');
      updateField('aiBackgroundUrl', data.imageDataUrl);
      notify('สร้างภาพพื้นหลังด้วย Gemini AI เรียบร้อยแล้ว! กด "ใช้ภาพแบนเนอร์นี้ในโพสต์" เพื่อนำไปใช้งาน');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateFullBanner = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/full-banner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promo, brief: promo.aiDesignBrief || '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ไม่สามารถให้ Gemini ออกแบบแบนเนอร์ได้');
      if (data.mode === 'hybrid-image') {
        setPromo((prev) => ({
          ...prev,
          aiBackgroundUrl: data.imageDataUrl,
          aiFullBannerUrl: '',
          bannerTheme: 'aker-ad-blue',
        }));
      } else {
        setPromo((prev) => ({
          ...prev,
          aiFullBannerUrl: data.imageDataUrl,
        }));
      }
      notify('Gemini ออกแบบแบนเนอร์เสร็จเรียบร้อย! กด "ใช้ภาพแบนเนอร์นี้ในโพสต์" เพื่อนำไปใช้งาน');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const savePromotionWithStatus = async (targetPromo, nextStatus, successMessage) => {
    if (!targetPromo.title?.trim()) {
      notify('กรุณาระบุชื่อโปรโมชั่นก่อนดำเนินการ', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let currentId = targetPromo.id;
      let saved;

      if (!currentId) {
        const createRes = await fetch('/api/promotions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...targetPromo, status: 'draft' }),
        });
        const created = await createRes.json();
        if (!createRes.ok) throw new Error(created.error || 'บันทึกไม่สำเร็จ');
        currentId = created.id;
        saved = created;
      }

      let finalMessage = successMessage;
      let finalType = 'success';

      if (nextStatus === 'pending_approval') {
        const res = await fetch(`/api/promotions/${currentId}/submit-approval`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...targetPromo, id: currentId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'ส่งเพื่ออนุมัติไม่สำเร็จ');
        saved = data.promotion;
        if (data.line?.sent) {
          finalMessage = `${successMessage} และส่งแจ้งเตือนเข้า LINE แล้ว`;
        } else if (data.line?.reason === 'not_configured') {
          finalMessage = `${successMessage} (ยังไม่ได้ตั้งค่า LINE Token/ID)`;
        } else if (data.line && !data.line.sent) {
          finalMessage = `${successMessage} แต่ส่ง LINE ไม่สำเร็จ: ${data.line.error || data.line.status}`;
          finalType = 'error';
        }
      } else if (nextStatus === 'approved') {
        const res = await fetch(`/api/promotions/${currentId}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...targetPromo, id: currentId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'อนุมัติไม่สำเร็จ');
        saved = data.promotion;
      } else if (targetPromo.id) {
        const res = await fetch(`/api/promotions/${currentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...targetPromo, status: nextStatus }),
        });
        saved = await res.json();
        if (!res.ok) throw new Error(saved.error || 'บันทึกไม่สำเร็จ');
      }

      if (promo.id === saved.id || targetPromo === promo) {
        setPromo(saved);
      }
      await loadProtectedData();
      notify(finalMessage, finalType);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = () =>
    savePromotionWithStatus(
      promo,
      promo.status === 'published' ? 'published' : 'draft',
      'บันทึกโปรโมชั่นลงคลังเรียบร้อยแล้ว'
    );

  const handleSubmitApproval = (target = promo) =>
    savePromotionWithStatus(
      target,
      'pending_approval',
      `ส่งโปรโมชั่น "${target.title}" เพื่อรออนุมัติเรียบร้อยแล้ว`
    );

  const handleApprove = (target = promo) =>
    savePromotionWithStatus(
      target,
      'approved',
      `อนุมัติโปรโมชั่น "${target.title}" เรียบร้อยแล้ว`
    );

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!isApprover) {
      notify('เฉพาะ Manager (ผู้อนุมัติ) เท่านั้นที่สามารถโพสต์ลง Facebook ได้', 'error');
      return;
    }
    if (promo.status !== 'approved') {
      notify('รออนุมัติ — ยังไม่สามารถโพสต์ลง Facebook ได้ กรุณากดอนุมัติก่อน', 'error');
      return;
    }
    if (!promo.caption.trim()) {
      notify('กรุณากรอกข้อความแคปชั่นสำหรับโพสต์ Facebook', 'error');
      return;
    }
    if (scheduleMode && !promo.scheduledFor) {
      notify('กรุณาเลือกวันและเวลาที่ต้องการตั้งเวลาโพสต์', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/facebook/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promotion: promo,
          mode: scheduleMode ? 'schedule' : 'now',
          scheduledFor: promo.scheduledFor,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โพสต์ไม่สำเร็จ');

      setPromo(data.promotion);
      await loadProtectedData();

      const modeLabel = data.demoMode ? '(โหมดทดลอง)' : '(Facebook Page จริง)';
      notify(
        scheduleMode
          ? `ตั้งเวลาโพสต์เรียบร้อย ${modeLabel}`
          : `โพสต์โปรโมชั่นลง Facebook สำเร็จ! ${modeLabel}`
      );
      setScheduleMode(false);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishFromTable = async (targetPromo) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/facebook/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promotion: targetPromo, mode: 'now' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โพสต์ไม่สำเร็จ');
      await loadProtectedData();
      notify(
        `โพสต์ "${data.promotion.title}" สำเร็จ! ${data.demoMode ? '(โหมดทดลอง)' : ''}`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/promotions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('ลบไม่สำเร็จ');
      if (promo.id === id) setPromo(createEmptyPromo());
      await loadProtectedData();
      notify('ลบโปรโมชั่นออกจากคลังแล้ว');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleEditPromo = (target) => {
    setPromo({ ...target });
    setScheduleMode(target.status === 'scheduled');
    setActiveTab('studio');
    notify(`โหลดโปรโมชั่น "${target.title}" เข้าสู่สตูดิโอแล้ว`);
  };

  const handleDuplicatePromo = (target) => {
    setPromo({
      ...target,
      id: '',
      title: `${target.title} (สำเนา)`,
      status: 'draft',
      fbPostId: '',
      publishedAt: '',
      scheduledFor: '',
    });
    setScheduleMode(false);
    setActiveTab('studio');
    notify('คัดลอกโปรโมชั่นเป็นฉบับใหม่แล้ว');
  };

  const handleNewPromo = () => {
    setPromo(createEmptyPromo());
    setScheduleMode(false);
    setActiveTab('studio');
  };

  if (!authChecked) {
    return (
      <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>กำลังโหลดระบบ Project Aker...</p>
      </main>
    );
  }

  if (!user) {
    return <LoginView onLoggedIn={handleLoggedIn} />;
  }

  const canPublishNow = isApprover && promo.status === 'approved';

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="เมนูหลัก">
        <div className="brand-block">
          <img
            src="/brand/logo-aker.jpg"
            alt="Aker Tech Logo"
            style={{
              width: 44,
              height: 44,
              objectFit: 'contain',
              borderRadius: 'var(--radius-sm)',
              background: '#ffffff',
              padding: 2,
              flexShrink: 0,
            }}
          />
          <div className="brand-text">
            <h1>Aker Tech</h1>
            <p>เกษตร-นวมินทร์ • 097-028-9888</p>
          </div>
        </div>

        <nav className="nav-list" aria-label="การนำทางแดชบอร์ด">
          <button
            type="button"
            className="nav-btn"
            aria-current={activeTab === 'studio' ? 'page' : undefined}
            onClick={() => setActiveTab('studio')}
          >
            <Megaphone size={18} aria-hidden="true" />
            สร้างโปรโมชั่น
          </button>

          <button
            type="button"
            className="nav-btn"
            aria-current={activeTab === 'campaigns' ? 'page' : undefined}
            onClick={() => setActiveTab('campaigns')}
          >
            <LayoutGrid size={18} aria-hidden="true" />
            คลังโปรโมชั่น &amp; คิว
            <span className="nav-badge">{promotions.length}</span>
          </button>

          <button
            type="button"
            className="nav-btn"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={18} aria-hidden="true" />
            ตั้งค่า API &amp; ทีมงาน
          </button>
        </nav>

        <div className="sidebar-footer">
          <div
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              background: '#181c24',
              border: '1px solid var(--border-dark)',
              fontSize: '0.8rem',
            }}
          >
            <div style={{ fontWeight: 600, color: '#ffffff' }}>{user.name}</div>
            <div style={{ color: '#9ca3af', fontSize: '0.74rem' }}>
              สิทธิ์: {isApprover ? 'Manager (ผู้อนุมัติ)' : 'Staff (ผู้สร้าง)'}
            </div>
          </div>

          <div className="fb-status-pill" role="status">
            <span className={`status-dot ${settings.mode === 'live' ? 'live' : 'demo'}`} aria-hidden="true" />
            <span>
              {settings.mode === 'live' ? 'เชื่อมต่อ Facebook API แล้ว' : 'โหมดทดลอง (Sandbox)'}
            </span>
          </div>

          <a
            href={settings.pageUrl}
            target="_blank"
            rel="noreferrer"
            className="fb-page-link"
          >
            เปิดเพจ Aker Tech Tire &amp; Auto <ExternalLink size={12} aria-hidden="true" />
          </a>

          <button
            type="button"
            className="nav-btn"
            onClick={handleLogout}
            style={{ color: '#fca5a5', minHeight: 38, padding: '0.4rem 0.75rem' }}
          >
            <LogOut size={16} aria-hidden="true" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <main className="main-content">
        {activeTab === 'studio' && (
          <>
            <header className="page-header">
              <div>
                <h2>สตูดิโอสร้างโปรโมชั่น Facebook</h2>
                <p>
                  ออกแบบแบนเนอร์ สร้างแคปชั่น และโพสต์ลงเพจ Aker Tech Tire &amp; Auto Center (ญี่ปุ่น • ยุโรป • EV)
                </p>
              </div>
              <div className="header-actions">
                <button type="button" className="btn btn-secondary" onClick={handleNewPromo}>
                  <FilePlus2 size={16} aria-hidden="true" />
                  สร้างโปรโมชั่นใหม่
                </button>
              </div>
            </header>

            <div className="template-bar" role="group" aria-label="เทมเพลตโปรโมชั่นด่วน">
              {PROMO_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="template-chip"
                  onClick={() => applyTemplate(tpl)}
                >
                  <Sparkles size={14} style={{ color: 'var(--brand-red)' }} aria-hidden="true" />
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="studio-grid">
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                <form className="card" onSubmit={handlePublish}>
                  <h3 className="card-title">รายละเอียดโปรโมชั่น &amp; แคปชั่น</h3>

                  <div className="form-grid">
                    <div className="form-field full">
                      <label htmlFor="promo-title">
                        ชื่อโปรโมชั่น / พาดหัวแบนเนอร์ <span className="req-star" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="promo-title"
                        type="text"
                        required
                        value={promo.title}
                        onChange={(e) => updateField('title', e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-category">หมวดหมู่บริการ</label>
                      <select
                        id="promo-category"
                        value={promo.category}
                        onChange={(e) => updateField('category', e.target.value)}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-segment">กลุ่มรถยนต์ที่รองรับ</label>
                      <select
                        id="promo-segment"
                        value={promo.vehicleSegment}
                        onChange={(e) => updateField('vehicleSegment', e.target.value)}
                      >
                        {VEHICLE_SEGMENTS.map((seg) => (
                          <option key={seg} value={seg}>
                            {seg}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-badge">ป้ายไฮไลต์ข้อเสนอ (Badge)</label>
                      <input
                        id="promo-badge"
                        type="text"
                        placeholder="เช่น 4 เส้น, ผ่อน 0% 10 เดือน"
                        value={promo.offerBadge}
                        onChange={(e) => updateField('offerBadge', e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-price">ราคาโปรโมชั่น</label>
                      <input
                        id="promo-price"
                        type="text"
                        placeholder="เช่น 15,599.-"
                        value={promo.promoPrice}
                        onChange={(e) => updateField('promoPrice', e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-original">ราคาปกติ (ไม่บังคับ)</label>
                      <input
                        id="promo-original"
                        type="text"
                        placeholder="เช่น 18,900.-"
                        value={promo.originalPrice}
                        onChange={(e) => updateField('originalPrice', e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="promo-valid">วันหมดเขตโปรโมชั่น</label>
                      <input
                        id="promo-valid"
                        type="date"
                        value={promo.validUntil}
                        onChange={(e) => updateField('validUntil', e.target.value)}
                      />
                    </div>

                    <div className="form-field full">
                      <label htmlFor="promo-cta">ข้อความ Call-to-Action (CTA)</label>
                      <input
                        id="promo-cta"
                        type="text"
                        value={promo.cta}
                        onChange={(e) => updateField('cta', e.target.value)}
                      />
                    </div>

                    <div className="form-field full">
                      <div className="caption-toolbar">
                        <label htmlFor="promo-caption">
                          แคปชั่นสำหรับโพสต์ Facebook <span className="req-star" aria-hidden="true">*</span>
                        </label>
                        <div className="tone-group">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAiCaption('urgent')}
                            disabled={aiLoading}
                          >
                            <Sparkles size={14} aria-hidden="true" />
                            {aiLoading ? 'กำลังเขียน...' : 'เขียนด้วย Gemini AI'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleGenerateCaption('urgent')}
                          >
                            <Wand2 size={14} aria-hidden="true" /> โทนโปรแรง
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleGenerateCaption('pro')}
                          >
                            <Wand2 size={14} aria-hidden="true" /> โทนมืออาชีพ
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleGenerateCaption('friendly')}
                          >
                            <Wand2 size={14} aria-hidden="true" /> โทนเป็นกันเอง
                          </button>
                        </div>
                      </div>
                      <textarea
                        id="promo-caption"
                        required
                        value={promo.caption}
                        onChange={(e) => updateField('caption', e.target.value)}
                      />
                    </div>

                    <div className="form-field full">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          id="schedule-toggle"
                          type="checkbox"
                          checked={scheduleMode}
                          onChange={(e) => setScheduleMode(e.target.checked)}
                          style={{ width: 18, height: 18, accentColor: 'var(--brand-red)' }}
                        />
                        <label htmlFor="schedule-toggle" style={{ cursor: 'pointer' }}>
                          ตั้งเวลาโพสต์ล่วงหน้า (Schedule Post)
                        </label>
                      </div>
                      {scheduleMode && (
                        <input
                          type="datetime-local"
                          aria-label="เลือกวันและเวลาที่ต้องการโพสต์"
                          value={promo.scheduledFor}
                          onChange={(e) => updateField('scheduledFor', e.target.value)}
                          required
                          style={{ marginBlockStart: '0.5rem' }}
                        />
                      )}
                    </div>
                  </div>

                  {promo.status !== 'approved' && promo.status !== 'published' && (
                    <div
                      role="alert"
                      style={{
                        marginBlockStart: '1rem',
                        padding: '0.75rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        background: '#fef3c7',
                        border: '1px solid #f59e0b',
                        color: '#92400e',
                        fontSize: '0.88rem',
                        fontWeight: 500,
                      }}
                    >
                      ⚠️ <strong>รออนุมัติ:</strong> ยังไม่สามารถโพสต์ลง Facebook ได้{' '}
                      {isApprover
                        ? 'กรุณากดปุ่ม "ส่งเพื่ออนุมัติ" และ "อนุมัติ" ก่อนจึงจะโพสต์ได้'
                        : 'กรุณากดปุ่ม "ส่งเพื่ออนุมัติ" เพื่อให้ Manager ตรวจสอบและอนุมัติ'}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBlockStart: '1.25rem' }}>
                    <button
                      type="submit"
                      className="btn btn-facebook"
                      disabled={submitting || !canPublishNow}
                      title={
                        promo.status !== 'approved'
                          ? 'รออนุมัติ — ต้องกดอนุมัติก่อนโพสต์ลง Facebook'
                          : !isApprover
                            ? 'เฉพาะ Manager (ผู้อนุมัติ) เท่านั้นที่โพสต์ได้'
                            : undefined
                      }
                    >
                      {scheduleMode ? <CalendarClock size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
                      {submitting
                        ? 'กำลังดำเนินการ...'
                        : promo.status !== 'approved'
                          ? 'รออนุมัติ (โพสต์ไม่ได้)'
                          : !isApprover
                            ? 'เฉพาะ Manager โพสต์ได้'
                            : scheduleMode
                              ? 'ตั้งเวลาโพสต์ลง Facebook'
                              : 'โพสต์ลง Facebook ทันที'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-submit-approval"
                      onClick={() => handleSubmitApproval(promo)}
                      disabled={submitting}
                    >
                      <SendToBack size={16} aria-hidden="true" />
                      ส่งเพื่ออนุมัติ
                    </button>
                    {isApprover && (
                      <button
                        type="button"
                        className="btn btn-approve"
                        onClick={() => handleApprove(promo)}
                        disabled={submitting}
                      >
                        <CheckCircle2 size={16} aria-hidden="true" />
                        อนุมัติ
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleSaveDraft}
                      disabled={submitting}
                    >
                      <Save size={16} aria-hidden="true" />
                      บันทึกร่าง
                    </button>
                  </div>
                </form>

                <section className="card" aria-label="เครื่องมือสร้างภาพแบนเนอร์">
                  <div className="preview-header">
                    <h3 className="card-title" style={{ margin: 0 }}>
                      สร้างภาพแบนเนอร์โปรโมชั่น (1:1 Facebook Post)
                    </h3>
                    <select
                      aria-label="เลือกธีมสีแบนเนอร์"
                      className="filter-select"
                      style={{ minHeight: 36 }}
                      value={promo.bannerTheme}
                      onChange={(e) => updateField('bannerTheme', e.target.value)}
                    >
                      {BANNER_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <BannerCanvas
                    promo={promo}
                    onUpdateField={updateField}
                    onGenerateAiBg={handleGenerateAiBg}
                    onGenerateFullBanner={handleGenerateFullBanner}
                    aiLoading={aiLoading}
                    onAttachBanner={(dataUrl) => {
                      updateField('imageDataUrl', dataUrl);
                      notify('แนบภาพแบนเนอร์เข้ากับโพสต์ Facebook แล้ว');
                    }}
                    onUploadImage={(dataUrl) => {
                      updateField('imageDataUrl', dataUrl);
                      notify('อัปโหลดรูปภาพเข้ากับโพสต์แล้ว');
                    }}
                  />
                </section>
              </div>

              <FacebookPreview
                promo={promo}
                pageName={settings.pageName}
                onClearImage={() => updateField('imageDataUrl', '')}
              />
            </div>
          </>
        )}

        {activeTab === 'campaigns' && (
          <>
            <header className="page-header">
              <div>
                <h2>คลังโปรโมชั่น &amp; คิวโพสต์ Facebook</h2>
                <p>จัดการโปรโมชั่นทั้งหมด ตรวจสอบสถานะอนุมัติ และดูประวัติการทำงาน (Audit Log)</p>
              </div>
              <div className="header-actions">
                <button type="button" className="btn btn-primary" onClick={handleNewPromo}>
                  <FilePlus2 size={16} aria-hidden="true" />
                  สร้างโปรโมชั่นใหม่
                </button>
              </div>
            </header>

            <CampaignsTable
              promotions={promotions}
              audits={audits}
              userRole={user.role}
              onEdit={handleEditPromo}
              onDuplicate={handleDuplicatePromo}
              onSubmitApproval={handleSubmitApproval}
              onApprove={handleApprove}
              onPublishNow={handlePublishFromTable}
              onDelete={handleDelete}
            />
          </>
        )}

        {activeTab === 'settings' && (
          <>
            <header className="page-header">
              <div>
                <h2>ตั้งค่า API &amp; จัดการบัญชีทีมงาน</h2>
                <p>ตั้งค่า Facebook Page, Gemini AI Key, Webhook แจ้งเตือน และสิทธิ์ผู้ใช้</p>
              </div>
            </header>

            <SettingsView
              settings={settings}
              user={user}
              onSaved={setSettings}
              onNotify={notify}
            />
          </>
        )}
      </main>

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`toast-banner ${toast.type}`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
