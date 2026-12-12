import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  VinaCopilotDrawer,
  VinaExportBar,
  VinaPageExportProvider,
  VinaI18nProvider,
  VinaLanguageSwitcher,
  VinaAppSwitcherButton,
  VinaNotifBell,
  VinaRowDetailHost,
  useVinaPageExportContext
} from './vinacore-ui/index.js';
import { OverviewPage } from './components/OverviewPage.jsx';
import { DocsCatalogPage } from './components/DocsCatalogPage.jsx';
import { GitHistoryPage } from './components/GitHistoryPage.jsx';
import { PlatformLibPage } from './components/PlatformLibPage.jsx';
import { ReleaseNotesPage } from './components/ReleaseNotesPage.jsx';
import { ReleaseNoteDetailPage } from './components/ReleaseNoteDetailPage.jsx';
import { ConsentAccessModal } from './components/ConsentAccessModal.jsx';

const MenuIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
);

const PanelLeftCloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="m16 15-3-3 3-3" />
  </svg>
);

const PanelLeftOpenIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="m14 9 3 3-3 3" />
  </svg>
);

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const LogOutIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" x2="9" y1="12" y2="12" />
  </svg>
);

const LayersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const BookOpenIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

function parseRoute(pathname) {
  const path = pathname || '/';
  if (path.startsWith('/docs/')) {
    return { view: 'docs', slug: decodeURIComponent(path.slice('/docs/'.length)) };
  }
  if (path === '/docs') return { view: 'docs', slug: null };
  if (path === '/git-history') return { view: 'git-history', slug: null };
  if (path === '/platform-lib') return { view: 'platform-lib', slug: null };
  if (path === '/release-notes/new') return { view: 'release-notes-detail', slug: null, releaseId: 'new' };
  if (path.startsWith('/release-notes/')) {
    return { view: 'release-notes-detail', slug: null, releaseId: decodeURIComponent(path.slice('/release-notes/'.length)) };
  }
  if (path === '/release-notes') return { view: 'release-notes', slug: null };
  return { view: 'overview', slug: null };
}

const NAV_ITEMS = [
  { key: 'overview', code: 'TQ', path: '/', label: 'Trang tổng quan', group: 'Điều hành' },
  { key: 'docs', code: 'TL', path: '/docs', label: 'Kho tài liệu & bản thiết kế', group: 'Tri thức' },
  { key: 'git-history', code: 'GT', path: '/git-history', label: 'Lịch sử thay đổi mã nguồn', group: 'Mã nguồn' },
  { key: 'platform-lib', code: 'PF', path: '/platform-lib', label: 'Thư viện dùng chung', group: 'Nền tảng' },
  { key: 'release-notes', code: 'RN', path: '/release-notes', label: 'Nhật ký phát hành', group: 'Phát hành' }
];

const DEFAULT_SESSION = {
  authenticated: false,
  checked: false,
  name: null,
  email: null,
  tenant: null,
  roles: [],
  ssoAuthority: 'https://minisso-pw2f.onrender.com',
  ssoLoginUrl: '/api/auth/sso/login',
  ssoRegisterUrl: 'https://minisso-pw2f.onrender.com/register',
  ssoPortalUrl: 'https://minisso-pw2f.onrender.com/portal'
};

function AppInner() {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [overview, setOverview] = useState(null);
  const [quickDocs, setQuickDocs] = useState([]);
  const [session, setSession] = useState(DEFAULT_SESSION);
  const [ssoError, setSsoError] = useState('');
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [accessModalTab, setAccessModalTab] = useState('login');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [releaseRefresh, setReleaseRefresh] = useState(0);
  const [toast, setToast] = useState(null);
  const cmdBackdropDownRef = useRef(false);

  const { exportConfig, setExportConfig } = useVinaPageExportContext();

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((path) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoute(parseRoute(path));
    setMobileNavOpen(false);
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    setExportConfig(null);
  }, [route.view, route.slug, setExportConfig]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ssoErr = params.get('sso_error');
    if (ssoErr) {
      setSsoError(ssoErr);
      showToast(`Đăng nhập tập trung MiniSSO chưa hoàn tất (${ssoErr}). Vui lòng thử lại.`);
      params.delete('sso_error');
      const clean = `${window.location.pathname}${params.toString() ? `?${params}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', clean);
    }
  }, [showToast]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setMobileNavOpen(false);
        setAccessModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    fetch('/api/overview')
      .then((r) => r.json())
      .then((data) => setOverview(data))
      .catch(() => showToast('Không tải được tổng quan MiniDevHub.'));

    fetch('/api/docs?page=1&pageSize=60')
      .then((r) => r.json())
      .then((data) => setQuickDocs(data?.items || []))
      .catch(() => {});

    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : DEFAULT_SESSION))
      .then((data) => setSession({ ...DEFAULT_SESSION, ...(data || {}), checked: true }))
      .catch(() => setSession({ ...DEFAULT_SESSION, checked: true }));
  }, [showToast]);

  const startSsoLogin = useCallback(() => {
    const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const base = session?.ssoLoginUrl || '/api/auth/sso/login';
    window.location.assign(`${base}?returnTo=${encodeURIComponent(returnTo)}`);
  }, [session?.ssoLoginUrl]);

  const ssoRetrying = Boolean(
    ssoError &&
      (() => {
        try {
          return sessionStorage.getItem('vc_sso_retried') !== '1';
        } catch {
          return false;
        }
      })()
  );

  useEffect(() => {
    if (session.authenticated) {
      try { sessionStorage.removeItem('vc_sso_retried'); } catch {}
      return;
    }
    if (!session.checked) return;
    if (!ssoError) {
      startSsoLogin();
      return;
    }
    try {
      if (sessionStorage.getItem('vc_sso_retried') !== '1') {
        const t = setTimeout(() => {
          try { sessionStorage.setItem('vc_sso_retried', '1'); } catch {}
          startSsoLogin();
        }, 1200);
        return () => clearTimeout(t);
      }
    } catch {}
  }, [session.checked, session.authenticated, ssoError, startSsoLogin]);

  const handleLogout = useCallback(async () => {
    let ssoLogoutUrl = null;
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      ssoLogoutUrl = data?.ssoLogoutUrl || null;
    } catch {}
    setSession((prev) => ({
      ...DEFAULT_SESSION,
      ssoAuthority: prev.ssoAuthority,
      ssoLoginUrl: prev.ssoLoginUrl,
      ssoRegisterUrl: prev.ssoRegisterUrl,
      ssoPortalUrl: prev.ssoPortalUrl
    }));
    setAccessModalOpen(false);
    if (ssoLogoutUrl) {
      window.location.assign(ssoLogoutUrl);
    } else {
      showToast('Đã đăng xuất phiên làm việc.');
    }
  }, [showToast]);

  const filteredNav = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter((it) => it.label.toLowerCase().includes(q) || it.group.toLowerCase().includes(q));
  }, [sidebarSearch]);

  const filteredSidebarDocs = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) {
      return quickDocs.filter((d) => d.docType === 'core').slice(0, 6);
    }
    return quickDocs
      .filter((d) => d.title.toLowerCase().includes(q) || d.appName.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q))
      .slice(0, 12);
  }, [quickDocs, sidebarSearch]);

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const pages = NAV_ITEMS.map((n) => ({ id: n.key, title: n.label, sub: n.path, path: n.path }));
    const docs = quickDocs.map((d) => ({
      id: d.slug,
      title: `${d.appName}: ${d.title}`,
      sub: d.category,
      path: `/docs/${d.slug}`
    }));
    const all = [...pages, ...docs];
    if (!q) return all.slice(0, 12);
    return all.filter((x) => x.title.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)).slice(0, 14);
  }, [cmdQuery, quickDocs]);

  const activeNavKey = route.view === 'release-notes-detail' ? 'release-notes' : route.view;
  const currentNav = NAV_ITEMS.find((n) => n.key === activeNavKey) || NAV_ITEMS[0];
  const currentBreadcrumbLabel = route.view === 'docs' && route.slug
    ? route.slug
    : route.view === 'release-notes-detail'
      ? (route.releaseId === 'new' ? 'Tạo Release Note mới' : `Release Note #${route.releaseId}`)
      : currentNav.label;

  const userDisplayText = session?.authenticated
    ? `${session.tenant ? `[${session.tenant}] ` : ''}${session.name || session.fullName || session.email || 'Tài khoản'}`
    : 'Đăng nhập';

  const ssoPortalUrl = session?.ssoPortalUrl || 'https://minisso-pw2f.onrender.com/portal';
  const ssoRegisterUrl = session?.ssoRegisterUrl || 'https://minisso-pw2f.onrender.com/register';

  if (!session.checked || (!session.authenticated && (!ssoError || ssoRetrying))) {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#0f172a', padding: 20 }}>
        <div style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: 28, background: '#1e293b', color: '#f8fafc', borderRadius: 16, border: '1px solid rgba(148,163,184,0.25)' }}>
          <div className="dh-brand-mark" style={{ margin: '0 auto 12px', width: 44, height: 44, fontSize: 15 }}>MD</div>
          <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800 }}>MiniDevHub · Đang chuyển tới MiniSSO</h2>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: 14 }}>Đang đồng bộ phiên đăng nhập tập trung MiniSSO...</p>
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#0f172a', padding: 20 }}>
        <div style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: 28, background: '#1e293b', color: '#f8fafc', borderRadius: 16, border: '1px solid rgba(148,163,184,0.25)' }}>
          <div className="dh-brand-mark" style={{ margin: '0 auto 12px', width: 44, height: 44, fontSize: 15 }}>MD</div>
          <h2 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 800 }}>Đăng nhập tập trung MiniSSO</h2>
          <p style={{ margin: '0 0 18px', color: '#cbd5e1', fontSize: 14, lineHeight: 1.5 }}>
            Phiên đăng nhập chưa hoàn tất ({ssoError}). Vui lòng xác thực tập trung qua MiniSSO.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="vc-btn vc-btn-primary" onClick={startSsoLogin}>
              Đăng nhập qua MiniSSO
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasSidebarFilter = Boolean(sidebarSearch.trim());
  const isCoreOpen = hasSidebarFilter || Boolean(openGroups.core);
  const isDocsOpen = hasSidebarFilter || Boolean(openGroups.docs);
  const showPageExport = Boolean(exportConfig?.onExportExcel || exportConfig?.onExportPdf);

  return (
    <div className={`vc-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <VinaRowDetailHost />
      {mobileNavOpen ? (
        <div
          className="vc-mobile-backdrop mobile-nav-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`vc-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileNavOpen ? 'mobile-open' : ''}`}
        aria-label="Thanh điều hướng chính"
      >
        <div className="vc-sidebar-header">
          <div className="dh-sidebar-brand-block">
            <span className="dh-brand-mark" aria-hidden="true">MD</span>
            <div style={{ minWidth: 0 }}>
              <div className="vc-sidebar-brand dh-sidebar-brand-text">MiniDevHub</div>
              <div className="dh-sidebar-brand-sub">Tài liệu · Mã nguồn · Nền tảng</div>
            </div>
          </div>
          <button
            type="button"
            className="vc-sidebar-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Đóng menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="vc-sidebar-nav">
          <div className="dh-sidebar-search-wrap">
            <input
              type="search"
              className="dh-sidebar-search"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Tìm nhanh trong menu..."
              aria-label="Lọc nhanh menu bên trái"
            />
          </div>

          <div className="dh-sidebar-group">
            <button
              type="button"
              className="dh-nav-group-btn"
              aria-expanded={isCoreOpen}
              onClick={() => setOpenGroups((prev) => ({ ...prev, core: !prev.core }))}
            >
              <span className="dh-nav-group-label-wrap">
                <span className="dh-nav-group-ico" aria-hidden="true"><LayersIcon /></span>
                <span>Chức năng chính</span>
              </span>
              <span className="dh-nav-group-chev" aria-hidden="true">
                {isCoreOpen ? <ChevronDownIcon /> : <ChevronRightIcon />}
              </span>
            </button>
            {isCoreOpen && filteredNav.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`vc-nav-item ${activeNavKey === item.key ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
                title={item.label}
              >
                <span className="dh-nav-code" aria-hidden="true">{item.code}</span>
                <span className="dh-nav-label">{item.label}</span>
                {item.key === 'docs' && overview ? (
                  <span className="dh-nav-badge">{overview.totalDocs}</span>
                ) : item.key === 'git-history' && overview ? (
                  <span className="dh-nav-badge">{overview.totalCommits}</span>
                ) : item.key === 'platform-lib' && overview ? (
                  <span className="dh-nav-badge">{overview.totalApps}</span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="dh-sidebar-group dh-sidebar-docs-block">
            <button
              type="button"
              className="dh-nav-group-btn"
              aria-expanded={isDocsOpen}
              onClick={() => setOpenGroups((prev) => ({ ...prev, docs: !prev.docs }))}
            >
              <span className="dh-nav-group-label-wrap">
                <span className="dh-nav-group-ico" aria-hidden="true"><BookOpenIcon /></span>
                <span>{hasSidebarFilter ? 'Tài liệu tìm thấy' : 'Tài liệu xem nhanh'}</span>
              </span>
              <span className="dh-nav-group-chev" aria-hidden="true">
                {isDocsOpen ? <ChevronDownIcon /> : <ChevronRightIcon />}
              </span>
            </button>
            {isDocsOpen && filteredSidebarDocs.map((doc) => (
              <button
                key={doc.slug}
                type="button"
                className={`vc-nav-item ${route.slug === doc.slug ? 'active' : ''}`}
                style={{ fontSize: '13px', minHeight: '36px', padding: '7px 10px' }}
                onClick={() => navigate(`/docs/${doc.slug}`)}
                title={doc.title}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.docType === 'blueprint' ? `Thiết kế: ${doc.appName}` : doc.title}
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className="dh-sidebar-footer">
          <div style={{ display: 'grid', gap: '8px' }}>
            <button
              type="button"
              className="vc-btn vc-btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setMobileNavOpen(false);
                setAccessModalTab('login');
                setAccessModalOpen(true);
              }}
            >
              Tài khoản & quyền riêng tư
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', gap: '6px' }}>
              <a href={ssoPortalUrl} target="_blank" rel="noreferrer" className="dh-sidebar-portal-link">
                ← Cổng ứng dụng
              </a>
            </div>
          </div>
        </div>
      </aside>

      <div className="vc-main-wrap">
        <header className="vc-topbar">
          <div className="vc-topbar-left">
            <button
              type="button"
              className="vc-hamburger-btn"
              onClick={() => setMobileNavOpen((p) => !p)}
              aria-label="Mở menu"
              aria-expanded={mobileNavOpen}
            >
              <MenuIcon />
            </button>
            <button
              type="button"
              className="vc-sidebar-toggle-btn dh-desktop-toggle"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? 'Mở rộng menu trái' : 'Thu gọn menu trái'}
              aria-label={sidebarCollapsed ? 'Mở rộng menu trái' : 'Thu gọn menu trái'}
            >
              {sidebarCollapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
            </button>
            <VinaAppSwitcherButton />
            <button
              type="button"
              className="dh-brand-btn"
              onClick={() => navigate('/')}
              title="Trang chủ MiniDevHub"
            >
              <span className="dh-brand-mark">MD</span>
              <span className="dh-brand-name">MiniDevHub</span>
            </button>
            <div className="dh-topbar-crumb" aria-label="Vị trí hiện tại">
              <span className="dh-crumb-group">{currentNav.group}</span>
              <span className="dh-crumb-sep">/</span>
              <strong className="dh-crumb-label">{currentBreadcrumbLabel}</strong>
            </div>
          </div>

          <div className="vc-topbar-actions dh-topbar-sub">
            <button
              type="button"
              className="vc-tb-btn"
              onClick={() => setCmdOpen(true)}
              title="Tìm nhanh (Ctrl+K)"
            >
              <SearchIcon />
              <span className="dh-tb-label">Tìm nhanh</span>
            </button>
            <VinaNotifBell />
            <VinaLanguageSwitcher />
            <button
              type="button"
              className="vc-btn vc-btn-primary dh-user-btn"
              onClick={() => {
                setAccessModalTab('login');
                setAccessModalOpen(true);
              }}
              title="Thông tin Tài khoản & Tổ chức MiniSSO"
            >
              <span className="dh-user-text">{userDisplayText}</span>
            </button>
            <button type="button" className="vc-btn dh-logout-btn" onClick={handleLogout} title="Đăng xuất">
              <LogOutIcon />
              <span className="dh-tb-label">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="vc-main-content">
          {showPageExport ? (
            <div className="dh-page-subbar" role="toolbar" aria-label="Xuất dữ liệu màn hình hiện tại">
              <span className="dh-subbar-title">{exportConfig?.title || currentBreadcrumbLabel}</span>
              <VinaExportBar
                onExportExcel={exportConfig?.onExportExcel}
                onExportPdf={exportConfig?.onExportPdf}
                excelLabel={exportConfig?.excelLabel || 'Xuất Excel (.xlsx)'}
                pdfLabel={exportConfig?.pdfLabel || 'In / Tải PDF'}
              />
            </div>
          ) : null}
          {route.view === 'overview' ? <OverviewPage overview={overview} onNavigate={navigate} onToast={showToast} /> : null}
          {route.view === 'docs' ? <DocsCatalogPage slug={route.slug} onNavigate={navigate} onToast={showToast} /> : null}
          {route.view === 'git-history' ? <GitHistoryPage onToast={showToast} /> : null}
          {route.view === 'platform-lib' ? <PlatformLibPage onToast={showToast} /> : null}
          {route.view === 'release-notes' ? (
            <ReleaseNotesPage refreshSignal={releaseRefresh} onNavigate={navigate} onToast={showToast} />
          ) : null}
          {route.view === 'release-notes-detail' ? (
            <ReleaseNoteDetailPage
              id={route.releaseId}
              onNavigate={navigate}
              onSaved={() => setReleaseRefresh((n) => n + 1)}
              onToast={showToast}
            />
          ) : null}
        </main>
      </div>

      <ConsentAccessModal
        open={accessModalOpen}
        initialTab={accessModalTab}
        onClose={() => setAccessModalOpen(false)}
        session={session}
        onSessionChanged={(next) => {
          setSession({ ...DEFAULT_SESSION, ...(next || {}) });
        }}
        onLogout={handleLogout}
        onToast={showToast}
      />

      {cmdOpen ? (
        <div
          className="vc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm nhanh Ctrl+K"
          onMouseDown={(e) => {
            cmdBackdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (cmdBackdropDownRef.current && e.target === e.currentTarget) {
              setCmdOpen(false);
            }
            cmdBackdropDownRef.current = false;
          }}
        >
          <div className="vc-modal">
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input
                type="search"
                className="vc-input"
                style={{ flex: 1 }}
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Gõ tên phân hệ, 36 Blueprints, tài liệu kiến trúc..."
              />
              <button type="button" className="vc-btn" onClick={() => setCmdOpen(false)}>ESC</button>
            </div>
            <div style={{ display: 'grid', gap: '6px', maxHeight: '55dvh', overflowY: 'auto' }}>
              {cmdMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="vc-btn"
                  style={{ justifyContent: 'space-between', textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '9px 12px' }}
                  onClick={() => {
                    setCmdOpen(false);
                    navigate(m.path);
                  }}
                >
                  <span>{m.title}</span>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>{m.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <VinaCopilotDrawer
        key={`${session?.email || session?.userId || 'guest'}-${(session?.roles || ['Guest']).join(',')}`}
        botName="DevHubCopilot"
        ssoLoginUrl="/api/auth/sso/login"
        roleLabel={(session?.roles && session.roles.join(', ')) || 'Guest'}
        suggestedPrompts={[
          'Tìm tài liệu Mobile Responsive 390x844',
          'Tra cứu lịch sử commit MiniSales',
          'Kiểm tra SHA256 VinaCore.Core',
          'Kiểm tra ma trận đồng bộ hệ sinh thái',
          'Ghi nhận release note mới cho MiniDevHub'
        ]}
        onActionConfirmed={() => {
          setReleaseRefresh((n) => n + 1);
          showToast('DevHubCopilot đã xác nhận ghi Release Note.');
        }}
      />

      {toast ? (
        <div className="dh-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <VinaI18nProvider>
      <VinaPageExportProvider>
        <AppInner />
      </VinaPageExportProvider>
    </VinaI18nProvider>
  );
}
