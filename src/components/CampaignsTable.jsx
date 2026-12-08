import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Copy, Edit3, Send, SendToBack, Trash2 } from 'lucide-react';
import { CATEGORIES } from '../data/presets';

const STATUS_LABELS = {
  published: 'โพสต์แล้ว',
  scheduled: 'ตั้งเวลา',
  pending_approval: 'รออนุมัติ',
  approved: 'อนุมัติแล้ว',
  draft: 'แบบร่าง',
};

function formatDisplayDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CampaignsTable({
  promotions,
  audits = [],
  userRole = 'creator',
  onEdit,
  onDuplicate,
  onSubmitApproval,
  onApprove,
  onPublishNow,
  onDelete,
}) {
  const isApprover = userRole === 'approver';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [pendingDelete, setPendingDelete] = useState(null);
  const dialogRef = useRef(null);

  const counts = useMemo(() => {
    return {
      total: promotions.length,
      published: promotions.filter((p) => p.status === 'published').length,
      pending: promotions.filter((p) => p.status === 'pending_approval').length,
      approved: promotions.filter((p) => p.status === 'approved').length,
      scheduled: promotions.filter((p) => p.status === 'scheduled').length,
    };
  }, [promotions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return promotions.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.caption?.toLowerCase().includes(q) ||
        p.vehicleSegment?.toLowerCase().includes(q)
      );
    });
  }, [promotions, query, statusFilter, categoryFilter]);

  const openDeleteConfirm = (promo) => {
    setPendingDelete(promo);
    dialogRef.current?.showModal();
  };

  const handleDialogClose = () => {
    if (!dialogRef.current) return;
    const action = dialogRef.current.returnValue;
    dialogRef.current.returnValue = '';
    if (action === 'confirm' && pendingDelete) {
      onDelete(pendingDelete.id);
    }
    setPendingDelete(null);
  };

  return (
    <div>
      <section className="metrics-row" aria-label="สรุปสถานะโปรโมชั่น">
        <div className="metric-card">
          <p className="metric-label">โปรโมชั่นทั้งหมด</p>
          <p className="metric-value">{counts.total}</p>
        </div>
        <div className="metric-card">
          <p className="metric-label">รออนุมัติ</p>
          <p className="metric-value" style={{ color: '#b45309' }}>
            {counts.pending}
          </p>
        </div>
        <div className="metric-card">
          <p className="metric-label">อนุมัติแล้ว</p>
          <p className="metric-value" style={{ color: '#1e40af' }}>
            {counts.approved}
          </p>
        </div>
        <div className="metric-card">
          <p className="metric-label">รอโพสต์ตามเวลา</p>
          <p className="metric-value" style={{ color: 'var(--status-scheduled-fg)' }}>
            {counts.scheduled}
          </p>
        </div>
        <div className="metric-card">
          <p className="metric-label">โพสต์ลง Facebook แล้ว</p>
          <p className="metric-value" style={{ color: 'var(--status-published-fg)' }}>
            {counts.published}
          </p>
        </div>
      </section>

      <div className="card">
        <div className="filter-bar">
          <search>
            <input
              type="search"
              className="search-input"
              placeholder="ค้นหาชื่อโปรโมชั่น, แคปชั่น, ประเภทรถ..."
              aria-label="ค้นหาโปรโมชั่น"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="filter-select"
              aria-label="กรองตามสถานะ"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">ทุกสถานะ</option>
              <option value="pending_approval">รออนุมัติ</option>
              <option value="approved">อนุมัติแล้ว</option>
              <option value="published">โพสต์แล้ว</option>
              <option value="scheduled">ตั้งเวลา</option>
              <option value="draft">แบบร่าง</option>
            </select>
            <select
              className="filter-select"
              aria-label="กรองตามหมวดหมู่"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">ทุกหมวดหมู่</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </search>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="promo-table-caption"
          className="table-wrapper"
        >
          <table className="promo-table">
            <caption id="promo-table-caption">รายการโปรโมชั่นและคิวโพสต์ Facebook</caption>
            <thead>
              <tr>
                <th>ชื่อโปรโมชั่น</th>
                <th>หมวดหมู่ / รถ</th>
                <th>ราคาโปรฯ</th>
                <th>สถานะ</th>
                <th>เวลาอัปเดต / โพสต์</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    ไม่พบรายการโปรโมชั่นที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              ) : (
                filtered.map((promo) => (
                  <tr key={promo.id}>
                    <th scope="row">
                      <div>{promo.title}</div>
                      {promo.offerBadge && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--brand-red)', fontWeight: 500 }}>
                          {promo.offerBadge}
                        </span>
                      )}
                    </th>
                    <td data-label="หมวดหมู่ / รถ">
                      <div>{promo.category}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {promo.vehicleSegment}
                      </div>
                    </td>
                    <td data-label="ราคาโปรฯ" style={{ fontWeight: 600 }}>
                      {promo.promoPrice || '—'}
                    </td>
                    <td data-label="สถานะ">
                      <span className={`badge ${promo.status}`}>
                        {STATUS_LABELS[promo.status] || promo.status}
                      </span>
                    </td>
                    <td data-label="เวลาอัปเดต" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {promo.status === 'published'
                        ? formatDisplayDate(promo.publishedAt)
                        : promo.status === 'scheduled'
                          ? `ตั้งเวลา: ${formatDisplayDate(promo.scheduledFor)}`
                          : promo.status === 'approved'
                            ? `อนุมัติ: ${formatDisplayDate(promo.approvedAt || promo.updatedAt)}`
                            : `แก้ไขล่าสุด: ${formatDisplayDate(promo.updatedAt)}`}
                    </td>
                    <td data-label="จัดการ">
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(promo)}
                        >
                          <Edit3 size={14} aria-hidden="true" /> แก้ไข
                        </button>
                        {promo.status === 'draft' && (
                          <button
                            type="button"
                            className="btn btn-submit-approval btn-sm"
                            onClick={() => onSubmitApproval(promo)}
                          >
                            <SendToBack size={14} aria-hidden="true" /> ส่งเพื่ออนุมัติ
                          </button>
                        )}
                        {isApprover && (promo.status === 'pending_approval' || promo.status === 'draft') && (
                          <button
                            type="button"
                            className="btn btn-approve btn-sm"
                            onClick={() => onApprove(promo)}
                          >
                            <CheckCircle2 size={14} aria-hidden="true" /> อนุมัติ
                          </button>
                        )}
                        {promo.status !== 'published' && (
                          <button
                            type="button"
                            className="btn btn-facebook btn-sm"
                            disabled={!isApprover || promo.status !== 'approved'}
                            title={
                              promo.status !== 'approved'
                                ? 'รออนุมัติ — ต้องกดอนุมัติก่อนโพสต์ลง Facebook'
                                : !isApprover
                                  ? 'เฉพาะ Manager (ผู้อนุมัติ) เท่านั้นที่โพสต์ได้'
                                  : 'โพสต์ลง Facebook ทันที'
                            }
                            onClick={() => onPublishNow(promo)}
                          >
                            <Send size={14} aria-hidden="true" />{' '}
                            {promo.status !== 'approved' ? 'รออนุมัติ' : 'โพสต์เลย'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onDuplicate(promo)}
                          title="ทำซ้ำโปรโมชั่น"
                        >
                          <Copy size={14} aria-hidden="true" /> คัดลอก
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => openDeleteConfirm(promo)}
                          aria-label={`ลบโปรโมชั่น ${promo.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {audits.length > 0 && (
        <section className="card" style={{ marginBlockStart: '1.25rem' }} aria-label="ประวัติการทำงานล่าสุด">
          <h3 className="card-title">ประวัติการทำงานล่าสุด (Audit Log)</h3>
          <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.84rem' }}>
            {audits.slice(0, 8).map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  padding: '0.45rem 0.65rem',
                  background: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <span>
                  <strong>{log.actor_name}</strong> — {log.detail || log.action}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                  {formatDisplayDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <dialog
        ref={dialogRef}
        className="aker-dialog"
        aria-labelledby="delete-dialog-title"
        onClose={handleDialogClose}
      >
        <h1 id="delete-dialog-title" style={{ margin: '0 0 0.5rem', fontSize: '1.15rem' }}>
          ยืนยันการลบโปรโมชั่น
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          คุณต้องการลบโปรโมชั่น &ldquo;{pendingDelete?.title}&rdquo; ออกจากคลังหรือไม่? การลบนี้ไม่สามารถย้อนกลับได้
        </p>
        <form method="dialog" className="dialog-actions">
          <button value="cancel" className="btn btn-secondary" autoFocus>
            ยกเลิก
          </button>
          <button value="confirm" className="btn btn-danger">
            ยืนยันการลบ
          </button>
        </form>
      </dialog>
    </div>
  );
}
