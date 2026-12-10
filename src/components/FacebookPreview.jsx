import { useState } from 'react';
import { Globe, MessageCircle, Share2, Smartphone, Monitor, ThumbsUp, X } from 'lucide-react';

export default function FacebookPreview({ promo, pageName, onClearImage }) {
  const [device, setDevice] = useState('desktop');

  return (
    <div className="card preview-sticky">
      <div className="preview-header">
        <h3 className="card-title" style={{ margin: 0 }}>
          ตัวอย่างโพสต์ Facebook Page
        </h3>
        <div className="device-toggle" role="group" aria-label="สลับมุมมองตัวอย่าง">
          <button
            type="button"
            aria-pressed={device === 'desktop'}
            onClick={() => setDevice('desktop')}
          >
            <Monitor size={14} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={device === 'mobile'}
            onClick={() => setDevice('mobile')}
          >
            <Smartphone size={14} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} aria-hidden="true" />
            Mobile
          </button>
        </div>
      </div>

      <article className={`fb-mock ${device === 'mobile' ? 'mobile' : ''}`} aria-label="ตัวอย่างโพสต์ Facebook">
        <div className="fb-mock-head">
          <img
            src="/brand/logo-aker.jpg"
            alt="Aker Tech Tire & Auto Center"
            className="fb-avatar"
            style={{ objectFit: 'cover', background: '#ffffff', border: '1px solid #dadde1' }}
          />
          <div className="fb-page-meta">
            <h3>{pageName || 'Aker Tech Tire & Auto Center'}</h3>
            <span>
              เมื่อสักครู่ · <Globe size={12} aria-hidden="true" /> สาธารณะ
            </span>
          </div>
        </div>

        <div className="fb-mock-body">
          {promo.caption?.trim() ? (
            promo.caption
          ) : (
            <span style={{ color: '#65676b' }}>
              ข้อความแคปชั่นโปรโมชั่นจะแสดงที่นี่... กดปุ่ม "สร้างแคปชั่นอัตโนมัติ" หรือพิมพ์ข้อความของคุณได้เลย
            </span>
          )}
        </div>

        {promo.imageDataUrl ? (
          <div className="fb-mock-media" style={{ position: 'relative' }}>
            <img src={promo.imageDataUrl} alt="ภาพประกอบโปรโมชั่น Facebook" />
            <button
              type="button"
              onClick={onClearImage}
              className="btn btn-secondary btn-sm"
              style={{ position: 'absolute', top: 10, right: 10, minHeight: 32, padding: '0 0.5rem' }}
              aria-label="ลบรูปภาพออกจากโพสต์"
            >
              <X size={14} aria-hidden="true" /> ลบรูป
            </button>
          </div>
        ) : (
          <div
            className="fb-mock-media"
            style={{ padding: '2rem 1rem', color: '#65676b', fontSize: '0.84rem', textAlign: 'center' }}
          >
            ยังไม่ได้แนบรูปภาพ — กดปุ่ม &ldquo;ใช้ภาพแบนเนอร์นี้ในโพสต์&rdquo; หรืออัปโหลดรูปภาพด้านซ้าย
          </div>
        )}

        <div className="fb-mock-actions" aria-hidden="true">
          <div className="fb-mock-action-item">
            <ThumbsUp size={16} /> ถูกใจ
          </div>
          <div className="fb-mock-action-item">
            <MessageCircle size={16} /> แสดงความคิดเห็น
          </div>
          <div className="fb-mock-action-item">
            <Share2 size={16} /> แชร์
          </div>
        </div>
      </article>
    </div>
  );
}
