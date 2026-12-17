import React, { useEffect, useRef, useState } from 'react';
import { VinaConsentCheckbox } from '../vinacore-ui/index.js';

export function ConsentAccessModal({
  open,
  initialTab = 'login',
  onClose,
  session,
  onSessionChanged,
  onLogout,
  onToast
}) {
  const [tab, setTab] = useState(initialTab);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('Developer');
  const [tier1, setTier1] = useState(false);
  const [tier2, setTier2] = useState(false);
  const [showError, setShowError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consentHistory, setConsentHistory] = useState(null);
  const backdropDownRef = useRef(false);

  const ssoAuthority = session?.ssoAuthority || 'https://minisso-pw2f.onrender.com';
  const ssoLoginUrl = session?.ssoLoginUrl || '/api/auth/sso/login';
  const ssoRegisterUrl = session?.ssoRegisterUrl || `${ssoAuthority}/register`;
  const ssoPortalUrl = session?.ssoPortalUrl || `${ssoAuthority}/portal`;

  useEffect(() => {
    if (!open) return;
    setTab(initialTab || 'login');
    setShowError(false);

    if (session?.authenticated) {
      const uid = session.userId || session.email || '';
      const em = session.email || '';
      if (uid || em) {
        fetch(`/api/v1/consent/export?userId=${encodeURIComponent(uid)}&email=${encodeURIComponent(em)}`, {
          credentials: 'include'
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => setConsentHistory(data))
          .catch((err) => {
            console.warn('[MiniDevHub] consent export fetch failed:', err?.message || err);
            setConsentHistory(null);
          });
      }
    } else {
      setConsentHistory(null);
    }
  }, [open, initialTab, session]);

  if (!open) return null;

  const startSsoLogin = () => {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`${ssoLoginUrl}?returnTo=${encodeURIComponent(returnTo)}`);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!tier1) {
      setShowError(true);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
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
        onToast?.(data.message || 'Không thể đăng ký tài khoản.');
        return;
      }
      const nextSession = {
        authenticated: true,
        name: data.session?.fullName || fullName,
        email: data.session?.email || email,
        tenant: data.session?.tenant || 'VinaCore',
        roles: data.session?.roles || [role],
        consentTier1: true,
        consentTier2: Boolean(tier2),
        ssoAuthority,
        ssoLoginUrl,
        ssoRegisterUrl,
        ssoPortalUrl
      };
      onSessionChanged?.(nextSession);
      onToast?.(`Đã đăng ký vai trò ${role} & lưu đồng thuận NĐ 13/2023.`);
      onClose?.();
    } catch {
      onToast?.('Lỗi kết nối khi đăng ký tài khoản.');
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
          userId: session?.userId || session?.email,
          email: session?.email,
          revokeTier2Only: tier2Only
        })
      });
      if (res.ok) {
        if (!tier2Only) {
          await onLogout?.();
        } else {
          setTier2(false);
          onToast?.('Đã tắt đồng thuận Mức 2 (lịch sử hội thoại Copilot).');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const displayName = session?.name || session?.fullName || session?.email || 'Người dùng';
  const displayRoles = (session?.roles || []).join(', ') || 'Developer';

  return (
    <div
      className="vc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={session?.authenticated ? 'Tài khoản & Tổ chức MiniSSO' : 'Đăng nhập & Đăng ký MiniSSO'}
      onMouseDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) {
          onClose?.();
        }
        backdropDownRef.current = false;
      }}
    >
      <div className="vc-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
              {session?.authenticated
                ? 'Tài khoản & Tổ chức (MiniSSO Tập trung)'
                : 'Cổng Định danh Tập trung MiniSSO'}
            </h3>
            <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '2px' }}>
              {session?.authenticated
                ? 'Phiên làm việc dùng chung toàn hệ sinh thái VinaCore & quyền dữ liệu NĐ 13/2023'
                : 'Đăng nhập một lần (OIDC / PKCE) cho toàn bộ 39 ứng dụng VinaCore'}
            </div>
          </div>
          <button type="button" className="vc-btn" onClick={onClose}>
            Đóng
          </button>
        </div>

        {session?.authenticated ? (
          <div style={{ display: 'grid', gap: '14px' }}>
            <div className="dh-profile-grid">
              <div className="dh-profile-item">
                <span className="dh-profile-k">Tổ chức (Tenant)</span>
                <span className="dh-profile-v">{session.tenant || 'VinaCore'}</span>
              </div>
              <div className="dh-profile-item">
                <span className="dh-profile-k">Người dùng</span>
                <span className="dh-profile-v">{displayName}</span>
              </div>
              <div className="dh-profile-item">
                <span className="dh-profile-k">Email</span>
                <span className="dh-profile-v">{session.email || '—'}</span>
              </div>
              <div className="dh-profile-item">
                <span className="dh-profile-k">Vai trò (RBAC)</span>
                <span className="dh-profile-v">{displayRoles}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <a
                  href={`${ssoAuthority}/privacy-consent`}
                  target="_blank"
                  rel="noreferrer"
                  className="vc-btn vc-btn-primary"
                >
                  Quản trị tài khoản &amp; NĐ 13
                </a>
                <a href={ssoPortalUrl} target="_blank" rel="noreferrer" className="vc-btn">
                  Cổng 39 Ứng dụng
                </a>
              </div>
              <button type="button" className="vc-btn vc-btn-pdf" onClick={() => onLogout?.()} disabled={busy}>
                Đăng xuất
              </button>
            </div>

            {consentHistory?.history?.length ? (
              <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0', display: 'grid', gap: '10px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}>
                    Lịch sử Đồng thuận NĐ 13/2023 ({consentHistory.history.length} bản ghi)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    <a
                      href={`/api/v1/consent/export?userId=${encodeURIComponent(session.userId || session.email || '')}&email=${encodeURIComponent(session.email || '')}&download=1`}
                      className="vc-btn"
                    >
                      Tải JSON Dữ liệu Cá nhân
                    </a>
                    <button type="button" className="vc-btn" onClick={() => handleRevoke(true)} disabled={busy}>
                      Tắt Mức 2
                    </button>
                    <button type="button" className="vc-btn vc-btn-pdf" onClick={() => handleRevoke(false)} disabled={busy}>
                      Thu hồi Toàn bộ
                    </button>
                  </div>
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
        ) : (
          <div style={{ display: 'grid', gap: '14px' }}>
            <div className="dh-tabs" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`dh-tab-btn ${tab === 'login' ? 'active' : ''}`}
                onClick={() => setTab('login')}
              >
                Đăng nhập (MiniSSO)
              </button>
              <button
                type="button"
                className={`dh-tab-btn ${tab === 'register' ? 'active' : ''}`}
                onClick={() => setTab('register')}
              >
                Đăng ký (NĐ 13/2023)
              </button>
            </div>

            {tab === 'login' ? (
              <div style={{ display: 'grid', gap: '12px', padding: '4px 0' }}>
                <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.55, color: '#334155' }}>
                  Hệ thống sử dụng <strong>MiniSSO Tập trung</strong> để xác thực tài khoản &amp; tổ chức dùng chung cho toàn bộ hệ sinh thái VinaCore. Nếu bạn đã đăng nhập trên MiniSSO, phiên làm việc sẽ tự động kết nối trong 1 lần bấm.
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="vc-btn vc-btn-primary"
                    style={{ flex: '1 1 220px' }}
                    onClick={startSsoLogin}
                  >
                    Đăng nhập tập trung qua MiniSSO →
                  </button>
                  <a
                    href={ssoRegisterUrl}
                    className="vc-btn"
                    style={{ flex: '0 1 auto' }}
                  >
                    Đăng ký tài khoản mới
                  </a>
                </div>

                <div style={{ fontSize: '12.5px', color: '#64748b', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <a href={ssoPortalUrl} style={{ color: '#2563eb', textDecoration: 'underline' }}>
                    ← Quay lại Cổng 39 Ứng dụng VinaCore
                  </a>
                  <button
                    type="button"
                    className="vc-consent-policy-link"
                    onClick={() => setTab('register')}
                  >
                    Hoặc đăng ký tài khoản thử nghiệm NĐ 13 tại đây
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                <div className="dh-callout" style={{ margin: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                  <span>Khuyên dùng: Đăng ký tài khoản tập trung một lần cho tất cả 39 ứng dụng tại MiniSSO.</span>
                  <a href={ssoRegisterUrl} className="vc-btn vc-btn-primary">
                    Đăng ký tài khoản mới trên MiniSSO →
                  </a>
                </div>

                <form onSubmit={handleRegisterSubmit} style={{ display: 'grid', gap: '12px' }}>
                  <div className="vc-grid-2 vc-form-grid">
                    <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                      Họ và tên
                      <input
                        type="text"
                        className="vc-input"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nguyễn Văn A"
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
                        placeholder="dev@vinacore.vn"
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
                        placeholder="0909xxxxxx"
                      />
                    </label>
                    <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                      Vai trò làm việc (RBAC)
                      <select className="vc-select" value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value="Developer">Developer (Đọc &amp; Ghi Release Note)</option>
                        <option value="ReleaseManager">ReleaseManager (Phê duyệt Phát hành)</option>
                        <option value="Admin">Admin (Toàn quyền &amp; Xem Audit Log)</option>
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
                    <button
                      type="submit"
                      className="vc-btn vc-btn-primary"
                      disabled={busy || !tier1}
                      title={!tier1 ? 'Cần tích đồng ý Mức 1 theo NĐ 13/2023/NĐ-CP' : ''}
                    >
                      {busy ? 'Đang đăng ký...' : 'Hoàn tất Đăng ký & Lưu Đồng thuận'}
                    </button>
                    <button type="button" className="vc-btn" onClick={() => setTab('login')}>
                      Đã có tài khoản? Đăng nhập MiniSSO
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
