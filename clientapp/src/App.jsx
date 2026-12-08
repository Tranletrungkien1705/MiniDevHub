import React, { useEffect, useMemo, useState } from 'react';
import {
  VinaCopilotDrawer,
  VinaExportBar,
  VinaMobileDrawer
} from './vinacore-ui/index.js';
import { OverviewPage } from './components/OverviewPage.jsx';
import { DocsCatalogPage } from './components/DocsCatalogPage.jsx';
import { GitHistoryPage } from './components/GitHistoryPage.jsx';
import { PlatformLibPage } from './components/PlatformLibPage.jsx';
import { ReleaseNotesPage } from './components/ReleaseNotesPage.jsx';
import { ConsentAccessModal } from './components/ConsentAccessModal.jsx';

function parseRoute(pathname) {
  const path = pathname || '/';
  if (path.startsWith('/docs/')) {
    return { view: 'docs', slug: decodeURIComponent(path.slice('/docs/'.length)) };
  }
  if (path === '/docs') return { view: 'docs', slug: null };
  if (path === '/git-history') return { view: 'git-history', slug: null };
  if (path === '/platform-lib') return { view: 'platform-lib', slug: null };
  if (path === '/release-notes') return { view: 'release-notes', slug: null };
  return { view: 'overview', slug: null };
}

const NAV_ITEMS = [
  { key: 'overview', path: '/', label: 'Tổng quan Lịch sử Dev', group: 'Điều hành' },
  { key: 'docs', path: '/docs', label: 'Kho Tài liệu & 36 Blueprints', group: 'Tri thức' },
  { key: 'git-history', path: '/git-history', label: 'Lịch sử Commit Git', group: 'Mã nguồn' },
  { key: 'platform-lib', path: '/platform-lib', label: 'Thư viện Chuẩn _platform', group: 'Nền tảng' },
  { key: 'release-notes', path: '/release-notes', label: 'Nhật ký Phát hành (DB)', group: 'Phát hành' }
];

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [overview, setOverview] = useState(null);
  const [quickDocs, setQuickDocs] = useState([]);
  const [session, setSession] = useState(null);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [releaseRefresh, setReleaseRefresh] = useState(0);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = (path) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoute(parseRoute(path));
    setMobileNavOpen(false);
  };

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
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
      .then((r) => r.json())
      .then((data) => setSession(data))
      .catch(() => {});
  }, []);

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

  const pageTitleMap = {
    overview: 'Tổng quan Lịch sử Dev & Hệ sinh thái VinaCore',
    docs: route.slug ? 'Trình đọc Tài liệu Markdown' : 'Kho Tài liệu & 36 Blueprints',
    'git-history': 'Lịch sử Commit Git Toàn hệ thống',
    'platform-lib': 'Lịch sử Thư viện Chuẩn _platform & Ma trận Đồng bộ',
    'release-notes': 'Nhật ký Phát hành & Ghi chú Dev'
  };

  const activeExportUrls = useMemo(() => {
    if (route.view === 'docs' && route.slug) {
      return {
        excel: '/api/v1/export/docs.xlsx',
        pdf: `/api/v1/export/docs/${encodeURIComponent(route.slug)}.pdf`
      };
    }
    if (route.view === 'docs') return { excel: '/api/v1/export/docs.xlsx', pdf: '/api/v1/export/docs.pdf' };
    if (route.view === 'git-history') return { excel: '/api/v1/export/git-history.xlsx', pdf: '/api/v1/export/git-history.pdf' };
    if (route.view === 'platform-lib') return { excel: '/api/v1/export/platform.xlsx', pdf: '/api/v1/export/platform.pdf' };
    if (route.view === 'release-notes') return { excel: '/api/v1/export/release-notes.xlsx', pdf: '/api/v1/export/release-notes.pdf' };
    return { excel: '/api/v1/export/overview.xlsx', pdf: '/api/v1/export/overview.pdf' };
  }, [route]);

  const roleBadgeText = session?.authenticated
    ? `${session.roles?.[0] || 'Developer'} · ${session.fullName}`
    : 'Guest · Chưa NĐ 13';

  return (
    <div className="vc-shell">
      <VinaMobileDrawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        brandTitle="MiniDevHub · VinaCore"
        footerSlot={
          <div style={{ display: 'grid', gap: '8px' }}>
            <button
              type="button"
              className="vc-btn vc-btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setMobileNavOpen(false);
                setAccessModalOpen(true);
              }}
            >
              {session?.authenticated ? 'Hồ sơ & NĐ 13/2023' : 'Đăng nhập & Đồng thuận NĐ 13'}
            </button>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', textAlign: 'center' }}>
              .NET 10 · React 19.3.1 · Vite 8.4.1
            </div>
          </div>
        }
      >
        <div className="dh-sidebar-search-wrap">
          <input
            type="search"
            className="dh-sidebar-search"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Lọc nhanh menu / 36 Blueprints..."
            aria-label="Lọc nhanh menu bên trái"
          />
        </div>

        <div className="dh-nav-group-label">Cổng Kỹ thuật VinaCore</div>
        {filteredNav.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`vc-nav-item ${route.view === item.key ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <span>{item.label}</span>
            {item.key === 'docs' && overview ? (
              <span className="dh-nav-badge">{overview.totalDocs}</span>
            ) : item.key === 'git-history' && overview ? (
              <span className="dh-nav-badge">{overview.totalCommits}</span>
            ) : item.key === 'platform-lib' && overview ? (
              <span className="dh-nav-badge">{overview.totalApps}</span>
            ) : null}
          </button>
        ))}

        <div className="dh-nav-group-label">
          {sidebarSearch.trim() ? 'Kết quả lọc Tài liệu' : 'Tài liệu Lõi Truy cập nhanh'}
        </div>
        {filteredSidebarDocs.map((doc) => (
          <button
            key={doc.slug}
            type="button"
            className={`vc-nav-item ${route.slug === doc.slug ? 'active' : ''}`}
            style={{ fontSize: '12.5px', minHeight: '34px', padding: '7px 12px' }}
            onClick={() => navigate(`/docs/${doc.slug}`)}
            title={doc.title}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doc.docType === 'blueprint' ? `[BP] ${doc.appName}` : doc.title}
            </span>
          </button>
        ))}
      </VinaMobileDrawer>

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
              ☰
            </button>
            <div className="vc-topbar-title">{pageTitleMap[route.view] || 'MiniDevHub'}</div>
          </div>

          <div className="dh-topbar-sub">
            <VinaExportBar
              excelUrl={activeExportUrls.excel}
              pdfUrl={activeExportUrls.pdf}
              extraActions={
                <>
                  <button
                    type="button"
                    className="vc-btn"
                    onClick={() => setCmdOpen(true)}
                    title="Tìm nhanh (Ctrl+K)"
                  >
                    Ctrl+K
                  </button>
                  <button
                    type="button"
                    className="vc-btn vc-btn-primary"
                    onClick={() => setAccessModalOpen(true)}
                  >
                    {roleBadgeText}
                  </button>
                </>
              }
            />
          </div>
        </header>

        <main className="vc-main-content">
          {route.view === 'overview' ? <OverviewPage overview={overview} onNavigate={navigate} /> : null}
          {route.view === 'docs' ? <DocsCatalogPage slug={route.slug} onNavigate={navigate} onToast={showToast} /> : null}
          {route.view === 'git-history' ? <GitHistoryPage onToast={showToast} /> : null}
          {route.view === 'platform-lib' ? <PlatformLibPage onToast={showToast} /> : null}
          {route.view === 'release-notes' ? (
            <ReleaseNotesPage refreshSignal={releaseRefresh} onToast={showToast} />
          ) : null}
        </main>
      </div>

      <ConsentAccessModal
        open={accessModalOpen}
        onClose={() => setAccessModalOpen(false)}
        session={session}
        onSessionChanged={(next) => {
          setSession(next || { authenticated: false, userId: 'guest', roles: ['Guest'] });
        }}
        onToast={showToast}
      />

      {cmdOpen ? (
        <div className="vc-modal-backdrop" role="dialog" aria-modal="true" aria-label="Tìm nhanh Ctrl+K" onClick={() => setCmdOpen(false)}>
          <div className="vc-modal" onClick={(e) => e.stopPropagation()}>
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
        key={`${session?.userId || 'guest'}-${session?.roles?.[0] || 'Guest'}-${session?.consentTier2 ? 't2' : 't1'}`}
        botName="DevHubCopilot"
        roleLabel={session?.roles?.[0] || 'Guest'}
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
