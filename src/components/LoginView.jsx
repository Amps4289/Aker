import { useState } from 'react';
import { Eye, EyeOff, LogIn, ShieldCheck, UserCheck } from 'lucide-react';

export default function LoginView({ onLoggedIn }) {
  const [email, setEmail] = useState('manager@akertech.com');
  const [password, setPassword] = useState('aker1234');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      onLoggedIn(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (presetEmail) => {
    setEmail(presetEmail);
    setPassword('aker1234');
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: presetEmail, password: 'aker1234' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      onLoggedIn(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '1.5rem',
        background: 'var(--bg-app)',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 440, padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBlockEnd: '1.5rem' }}>
          <div className="brand-mark" aria-hidden="true">
            AK
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Project Aker</h1>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Aker Tech Tire &amp; Auto Center — ระบบจัดการโปรโมชั่น Facebook
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <div className="form-field">
            <label htmlFor="login-email">อีเมลผู้ใช้งาน</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">รหัสผ่าน</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '0.7rem 0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: '#fee2e2',
                color: '#991b1b',
                fontSize: '0.86rem',
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            <LogIn size={16} aria-hidden="true" />
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <div
          style={{
            marginBlockStart: '1.5rem',
            paddingBlockStart: '1.25rem',
            borderBlockStart: '1px solid var(--border-default)',
          }}
        >
          <p style={{ margin: '0 0 0.65rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            บัญชีเริ่มต้นสำหรับทดสอบแยกสิทธิ์ (รหัสผ่าน: <code>aker1234</code>)
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading}
              onClick={() => quickLogin('staff@akertech.com')}
            >
              <UserCheck size={14} aria-hidden="true" />
              Staff (ผู้สร้าง)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading}
              onClick={() => quickLogin('manager@akertech.com')}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              Manager (ผู้อนุมัติ)
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
