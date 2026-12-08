import React, { useEffect, useState } from 'react';
import { VinaConsentCheckbox } from '../vinacore-ui/index.js';

export function ConsentAccessModal({ open, onClose, session, onSessionChanged, onToast }) {
  const [email, setEmail] = useState(session?.email || 'dev@vinacore.vn');
  const [fullName, setFullName] = useState(session?.authenticated ? session.fullName : 'Kỹ sư VinaCore');
  const [phone, setPhone] = useState('0909123456');
  const [role, setRole] = useState(session?.roles?.[0] && session.roles[0] !== 'Guest' ? session.roles[0] : 'Developer');
  const [tier1, setTier1] = useState(Boolean(session?.consentTier1));
  const [tier2, setTier2] = useState(Boolean(session?.consentTier2));
  const [showError, setShowError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consentHistory, setConsentHistory] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (session?.email) setEmail(session.email);
    if (session?.authenticated && session.fullName) setFullName(session.fullName);
    setTier1(Boolean(session?.consentTier1));
    setTier2(Boolean(session?.consentTier2));
    setShowError(false);

    if (session?.authenticated) {
      fetch(`/api/v1/consent/export?userId=${encodeURIComponent(session.userId)}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => setConsentHistory(data))
        .catch(() => {});
    } else {
      setConsentHistory(null);
    }
  }, [open, session]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tier1) {
      setShowError(true);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          fullName,
          phone,
          role,
          consentProfileAndLogin: tier1,
          consentPreferencesAndAiHistory: tier2
        })
      });
      const data = await res.json();
      if (!res.ok) {
        onToast?.(data.message || 'Không thể xác thực tài khoản.');
        return;
      }
      onSessionChanged?.(data.session);
      onToast?.(`Đã xác thực vai trò ${role} & lưu đồng thuận NĐ 13/2023.`);
      onClose?.();
    } catch {
      onToast?.('Lỗi kết nối khi lưu phiên làm việc.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (tier2Only) => {
    setBusy(true);
    try {
      const res = await fetch('/api/v1/consent/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          userId: session?.userId,
          email: session?.email,
          revokeTier2Only: tier2Only
        })
      });
      if (res.ok) {
        if (!tier2Only) {
          await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
          onSessionChanged?.(null);
          onToast?.('Đã thu hồi toàn bộ đồng thuận & đăng xuất.');
          onClose?.();
        } else {
          setTier2(false);
          onToast?.('Đã tắt đồng thuận Mức 2 (lịch sử hội thoại Copilot).');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    onSessionChanged?.(null);
    onToast?.('Đã chuyển về chế độ Khách (Guest).');
    onClose?.();
  };

  return (
    <div className="vc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Đăng nhập & Đồng thuận NĐ 13/2023" onClick={onClose}>
      <div className="vc-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
              Xác thực Vai trò & Đồng thuận Dữ liệu (NĐ 13/2023)
            </h3>
            <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '2px' }}>
              Kích hoạt quyền ghi Release Note qua DevHubCopilot và quản lý hồ sơ quyền riêng tư
            </div>
          </div>
          <button type="button" className="vc-btn" onClick={onClose}>
            Đóng
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
          <div className="vc-grid-2 vc-form-grid">
            <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
              Họ và tên
              <input
                type="text"
                className="vc-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>
            <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
              Email công việc
              <input
                type="email"
                className="vc-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="vc-grid-2 vc-form-grid">
            <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
              Số điện thoại
              <input
                type="text"
                className="vc-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
              Vai trò làm việc (RBAC)
              <select className="vc-select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="Developer">Developer (Đọc & Ghi Release Note)</option>
                <option value="ReleaseManager">ReleaseManager (Phê duyệt Phát hành)</option>
                <option value="Admin">Admin (Toàn quyền & Xem Audit Log)</option>
                <option value="Viewer">Viewer (Chỉ đọc — bị chặn ghi Copilot)</option>
              </select>
            </label>
          </div>

          <VinaConsentCheckbox
            consentProfileAndLogin={tier1}
            consentPreferencesAndAiHistory={tier2}
            onChange={({ consentProfileAndLogin, consentPreferencesAndAiHistory }) => {
              setTier1(consentProfileAndLogin);
              setTier2(consentPreferencesAndAiHistory);
            }}
            showError={showError}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="submit"
                className="vc-btn vc-btn-primary"
                disabled={busy || !tier1}
                title={!tier1 ? 'Cần tích đồng ý Mức 1 theo NĐ 13/2023/NĐ-CP' : ''}
              >
                {busy ? 'Đang lưu...' : 'Xác nhận & Lưu Phiên'}
              </button>
              {session?.authenticated ? (
                <button type="button" className="vc-btn" onClick={handleLogout} disabled={busy}>
                  Đăng xuất (Guest)
                </button>
              ) : null}
            </div>

            {session?.authenticated ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <a
                  href={`/api/v1/consent/export?userId=${encodeURIComponent(session.userId)}&download=1`}
                  className="vc-btn"
                >
                  Tải JSON Dữ liệu Cá nhân
                </a>
                {tier2 ? (
                  <button type="button" className="vc-btn" onClick={() => handleRevoke(true)} disabled={busy}>
                    Tắt Mức 2
                  </button>
                ) : null}
                <button
                  type="button"
                  className="vc-btn vc-btn-pdf"
                  onClick={() => handleRevoke(false)}
                  disabled={busy}
                >
                  Thu hồi Toàn bộ
                </button>
              </div>
            ) : null}
          </div>
        </form>

        {consentHistory?.history?.length ? (
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Lịch sử Đồng thuận đã ghi ({consentHistory.history.length} bản ghi)
            </div>
            <div className="vc-table-wrap">
              <table className="vc-table" style={{ fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th>Phiên bản</th>
                    <th>Mức 1</th>
                    <th>Mức 2 AI</th>
                    <th>Thời điểm UTC</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {consentHistory.history.slice(0, 5).map((h) => (
                    <tr key={h.id}>
                      <td>v{h.policyVersion}</td>
                      <td>{h.consentProfileAndLogin ? '✓' : '—'}</td>
                      <td>{h.consentPreferencesAndAiHistory ? '✓' : '—'}</td>
                      <td>{String(h.acceptedAtUtc).slice(0, 19).replace('T', ' ')}</td>
                      <td>{h.revokedAtUtc ? 'Đã thu hồi' : 'Hiệu lực'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
