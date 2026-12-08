import { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Eye, EyeOff, PlugZap, Save, Sparkles, UserPlus } from 'lucide-react';

export default function SettingsView({ settings, user, onSaved, onNotify }) {
  const [pageId, setPageId] = useState(settings.pageId || '');
  const [pageName, setPageName] = useState(
    settings.pageName || 'Aker Tech Tire & Auto Center ศูนย์บริการยางและรถยนต์ ญี่ปุ่น ยุโรป EV'
  );
  const [pageUrl, setPageUrl] = useState(
    settings.pageUrl || 'https://www.facebook.com/akertech.tireandauto'
  );
  const [accessToken, setAccessToken] = useState('');
  const [showToken, setShowToken] = useState(false);

  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  const [notifyWebhookUrl, setNotifyWebhookUrl] = useState(settings.notifyWebhookUrl || '');
  const [lineChannelAccessToken, setLineChannelAccessToken] = useState('');
  const [showLineToken, setShowLineToken] = useState(false);
  const [lineTargetId, setLineTargetId] = useState(settings.lineTargetId || '');
  const [testingLine, setTestingLine] = useState(false);

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const [users, setUsers] = useState([]);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState('creator');
  const [newUserPass, setNewUserPass] = useState('');

  const isApprover = user?.role === 'approver';

  useEffect(() => {
    if (!isApprover) return;
    fetch('/api/users')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setUsers(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  }, [isApprover]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId,
          pageName,
          pageUrl,
          accessToken,
          geminiApiKey,
          notifyWebhookUrl,
          lineChannelAccessToken,
          lineTargetId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกการตั้งค่าไม่สำเร็จ');
      onSaved(data);
      setAccessToken('');
      setGeminiApiKey('');
      setLineChannelAccessToken('');
      onNotify('บันทึกการตั้งค่าทั้งหมดเรียบร้อยแล้ว', 'success');
    } catch (err) {
      onNotify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestLine = async () => {
    setTestingLine(true);
    try {
      const res = await fetch('/api/settings/test-line', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lineChannelAccessToken, lineTargetId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'ส่งข้อความทดสอบเข้า LINE ไม่สำเร็จ');
      onNotify('ส่งข้อความทดสอบเข้า LINE Messaging API สำเร็จ!', 'success');
    } catch (err) {
      onNotify(err.message, 'error');
    } finally {
      setTestingLine(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId, accessToken }),
      });
      const data = await res.json();
      setTestResult(data);
      if (data.ok) {
        if (data.page?.name) setPageName(data.page.name);
        onNotify(`เชื่อมต่อเพจ "${data.page?.name}" สำเร็จ!`, 'success');
      } else {
        onNotify(data.error || 'การเชื่อมต่อล้มเหลว', 'error');
      }
    } catch (err) {
      setTestResult({ ok: false, error: err.message });
      onNotify(err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUserEmail,
          name: newUserName,
          role: newUserRole,
          password: newUserPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เพิ่มผู้ใช้ไม่สำเร็จ');
      setUsers((prev) => [...prev, data]);
      setNewUserEmail('');
      setNewUserName('');
      setNewUserPass('');
      onNotify(`เพิ่มบัญชี "${data.name}" เรียบร้อยแล้ว`);
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  if (!isApprover) {
    return (
      <div className="card">
        <h3 className="card-title">การตั้งค่าระบบและทีมงาน</h3>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          บัญชีของคุณอยู่ในสิทธิ์ <strong>Staff (ผู้สร้าง)</strong> — เฉพาะบัญชี{' '}
          <strong>Manager (ผู้อนุมัติ)</strong> เท่านั้นที่สามารถแก้ไข API Key, Facebook Token และจัดการบัญชีทีมงานได้
        </p>
      </div>
    );
  }

  return (
    <div className="studio-grid">
      <form className="card" onSubmit={handleSave}>
        <h3 className="card-title">1. เชื่อมต่อ Facebook, Gemini AI &amp; Webhook แจ้งเตือน</h3>

        <div className="form-grid">
          <div className="form-field full">
            <label htmlFor="fb-page-name">ชื่อเพจ Facebook</label>
            <input
              id="fb-page-name"
              type="text"
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              required
            />
          </div>

          <div className="form-field full">
            <label htmlFor="fb-page-url">ลิงก์เพจ Facebook</label>
            <input
              id="fb-page-url"
              type="url"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
            />
          </div>

          <div className="form-field full">
            <label htmlFor="fb-page-id">Facebook Page ID</label>
            <input
              id="fb-page-id"
              type="text"
              placeholder="เช่น 104829102938475"
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
            />
          </div>

          <div className="form-field full">
            <label htmlFor="fb-access-token">
              Facebook Page Access Token {settings.hasToken && `(บันทึกแล้ว: ${settings.tokenPreview})`}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="fb-access-token"
                type={showToken ? 'text' : 'password'}
                placeholder={
                  settings.hasToken
                    ? 'เว้นว่างไว้หากใช้ Token เดิม หรือวาง Token ใหม่'
                    : 'วาง Page Access Token (EAA...)'
                }
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                autocorrect="off"
                autocapitalize="none"
                spellcheck="false"
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={showToken}
                aria-label={showToken ? 'ซ่อน Token' : 'แสดง Token'}
                onClick={() => setShowToken((v) => !v)}
              >
                {showToken ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="form-field full">
            <label htmlFor="gemini-api-key">
              <Sparkles size={14} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />
              Gemini API Key {settings.hasGeminiKey && `(บันทึกแล้ว: ${settings.geminiKeyPreview})`}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="gemini-api-key"
                type={showGeminiKey ? 'text' : 'password'}
                placeholder={
                  settings.hasGeminiKey
                    ? 'เว้นว่างไว้หากใช้ Key เดิม หรือวาง Key ใหม่'
                    : 'วาง Gemini API Key (AIza...)'
                }
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                autocorrect="off"
                autocapitalize="none"
                spellcheck="false"
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={showGeminiKey}
                aria-label={showGeminiKey ? 'ซ่อน Gemini Key' : 'แสดง Gemini Key'}
                onClick={() => setShowGeminiKey((v) => !v)}
              >
                {showGeminiKey ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            <span className="field-hint">
              ใช้สำหรับปุ่ม &ldquo;สร้างแคปชั่นด้วย Gemini AI&rdquo; และ &ldquo;สร้างพื้นหลังด้วย Gemini AI&rdquo;
            </span>
          </div>

          <div className="form-field full">
            <label htmlFor="line-channel-token">
              <BellRing size={14} style={{ verticalAlign: '-2px', marginInlineEnd: 4, color: '#059669' }} aria-hidden="true" />
              LINE Messaging API — Channel Access Token {settings.hasLineToken && `(บันทึกแล้ว: ${settings.lineTokenPreview})`}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="line-channel-token"
                type={showLineToken ? 'text' : 'password'}
                placeholder={
                  settings.hasLineToken
                    ? 'เว้นว่างไว้หากใช้ Token เดิม หรือวาง Token ใหม่'
                    : 'วาง Channel Access Token (long-lived) จาก LINE Developers'
                }
                value={lineChannelAccessToken}
                onChange={(e) => setLineChannelAccessToken(e.target.value)}
                autocorrect="off"
                autocapitalize="none"
                spellcheck="false"
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={showLineToken}
                aria-label={showLineToken ? 'ซ่อน LINE Token' : 'แสดง LINE Token'}
                onClick={() => setShowLineToken((v) => !v)}
              >
                {showLineToken ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="form-field full">
            <label htmlFor="line-target-id">LINE User ID หรือ Group ID (ปลายทางรับแจ้งเตือน)</label>
            <input
              id="line-target-id"
              type="text"
              placeholder="เช่น U4af4980629... หรือ C9f1a2b3c..."
              value={lineTargetId}
              onChange={(e) => setLineTargetId(e.target.value)}
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
            />
            <span className="field-hint">
              ระบบจะยิงตรงเข้า LINE OA ทันทีเมื่อทีมงานกด &ldquo;ส่งเพื่ออนุมัติ&rdquo; (ไม่ต้องผ่าน n8n/Make)
            </span>
          </div>

          <div className="form-field full">
            <label htmlFor="notify-webhook">
              Webhook แจ้งเตือนสำรอง (Telegram / Discord / Make / n8n)
            </label>
            <input
              id="notify-webhook"
              type="url"
              placeholder="https://..."
              value={notifyWebhookUrl}
              onChange={(e) => setNotifyWebhookUrl(e.target.value)}
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginBlockStart: '1.25rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} aria-hidden="true" />
            {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
          </button>
          <button
            type="button"
            className="btn btn-approve"
            onClick={handleTestLine}
            disabled={testingLine}
          >
            <BellRing size={16} aria-hidden="true" />
            {testingLine ? 'กำลังส่ง LINE...' : 'ทดสอบส่งเข้า LINE'}
          </button>
          <button
            type="button"
            className="btn btn-facebook"
            onClick={handleTest}
            disabled={testing}
          >
            <PlugZap size={16} aria-hidden="true" />
            {testing ? 'กำลังทดสอบ...' : 'ทดสอบเชื่อมต่อ Facebook'}
          </button>
        </div>

        {testResult && (
          <div
            role="status"
            style={{
              marginBlockStart: '1rem',
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-sm)',
              background: testResult.ok ? 'var(--status-published-bg)' : '#fee2e2',
              color: testResult.ok ? 'var(--status-published-fg)' : '#991b1b',
              fontSize: '0.88rem',
            }}
          >
            {testResult.ok ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <CheckCircle2 size={18} aria-hidden="true" />
                เชื่อมต่อสำเร็จกับเพจ <strong>{testResult.page?.name}</strong> (ID: {testResult.page?.id})
              </span>
            ) : (
              <span>ข้อผิดพลาด: {testResult.error}</span>
            )}
          </div>
        )}
      </form>

      <aside className="card">
        <h3 className="card-title">2. จัดการบัญชีทีมงาน (Staff &amp; Manager)</h3>

        <div style={{ display: 'grid', gap: '0.5rem', marginBlockEnd: '1.25rem' }}>
          {users.map((u) => (
            <div
              key={u.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.6rem 0.8rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-subtle)',
                fontSize: '0.86rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{u.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
              </div>
              <span className={`badge ${u.role === 'approver' ? 'approved' : 'draft'}`}>
                {u.role === 'approver' ? 'Manager (ผู้อนุมัติ)' : 'Staff (ผู้สร้าง)'}
              </span>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateUser} style={{ display: 'grid', gap: '0.75rem' }}>
          <h4 style={{ margin: 0, fontSize: '0.92rem' }}>เพิ่มบัญชีทีมงานใหม่</h4>
          <div className="form-field">
            <label htmlFor="new-user-name">ชื่อ-นามสกุล / ตำแหน่ง</label>
            <input
              id="new-user-name"
              type="text"
              required
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="new-user-email">อีเมล</label>
            <input
              id="new-user-email"
              type="email"
              required
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="new-user-role">สิทธิ์การใช้งาน</label>
            <select
              id="new-user-role"
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value)}
            >
              <option value="creator">Staff (ผู้สร้าง — ส่งอนุมัติได้เท่านั้น)</option>
              <option value="approver">Manager (ผู้อนุมัติ — อนุมัติและโพสต์ FB ได้)</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="new-user-pass">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)</label>
            <input
              id="new-user-pass"
              type="password"
              required
              minLength={6}
              value={newUserPass}
              onChange={(e) => setNewUserPass(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            <UserPlus size={16} aria-hidden="true" />
            เพิ่มบัญชีผู้ใช้
          </button>
        </form>
      </aside>
    </div>
  );
}
