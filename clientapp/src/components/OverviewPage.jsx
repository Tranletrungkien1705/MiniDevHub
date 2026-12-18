import React from 'react';
import { VinaWorkflowMap, useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';

export function OverviewPage({ overview, onNavigate, onToast }) {
  useVinaPageExport(
    {
      title: 'Tổng quan Lịch sử Phát triển & Hệ sinh thái VinaCore',
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () => downloadExportFile('/api/v1/export/overview.xlsx', 'MiniDevHub-TongQuan.xlsx', onToast),
      onExportPdf: () => downloadExportFile('/api/v1/export/overview.pdf', 'MiniDevHub-TongQuan.pdf', onToast)
    },
    [onToast]
  );

  if (!overview) {
    return <div className="vc-card">Đang tải tổng quan hệ sinh thái VinaCore...</div>;
  }

  const maxDayCommits = Math.max(1, ...(overview.commitsByDay || []).map((d) => d.commits));
  const totalWaveCommits = Math.max(1, (overview.commitsByWave || []).reduce((acc, w) => acc + w.count, 0));

  const devHubSteps = [
    {
      id: 'wf-docs',
      stepNo: 1,
      phase: 'input',
      title: '36 Blueprint Nghiệp vụ',
      subtitle: 'Tra cứu đặc tả luồng, Master & Báo cáo chuẩn toàn hệ sinh thái',
      role: 'BA / Architect',
      count: overview.blueprintCount,
      countLabel: 'hồ sơ',
      status: 'ok',
      route: '/docs'
    },
    {
      id: 'wf-platform',
      stepNo: 2,
      phase: 'process',
      title: 'Thư viện Chuẩn _platform',
      subtitle: `Kiểm tra SHA-256 VinaCore.Core v${overview.coreVersion} & @vinacore/ui-kit v${overview.uiKitVersion}`,
      role: 'Platform Eng',
      count: (overview.coreFileCount || 0) + (overview.uiKitFileCount || 0),
      countLabel: 'tệp chuẩn',
      status: 'ok',
      route: '/platform-lib'
    },
    {
      id: 'wf-git',
      stepNo: 3,
      phase: 'process',
      title: 'Lịch sử Commit 39+ Repo',
      subtitle: 'Truy vết thay đổi từng dòng code theo Wave & ứng dụng',
      role: 'Developer',
      count: overview.totalCommits,
      countLabel: 'commits',
      status: 'ok',
      route: '/git-history'
    },
    {
      id: 'wf-matrix',
      stepNo: 4,
      phase: 'approve',
      title: 'Ma trận Phủ chuẩn 39/39',
      subtitle: 'Xác thực PdfSharpCore, Mobile 390×844, Copilot AI & Consent NĐ 13',
      role: 'QA / Security',
      count: overview.totalApps,
      countLabel: 'ứng dụng',
      status: 'ok',
      route: '/platform-lib',
      passLabel: 'Đạt chuẩn → Nhật ký Phát hành',
      passRoute: '/release-notes',
      failLabel: 'Thiếu chuẩn → Truy vết Git',
      failRoute: '/git-history'
    },
    {
      id: 'wf-release',
      stepNo: 5,
      phase: 'done',
      title: 'Nhật ký Phát hành & Xuất BI',
      subtitle: 'Ghi nhận Release Note xuống DB & xuất báo cáo Excel/PDF tiếng Việt',
      role: 'Release Manager',
      countLabel: 'Sẵn sàng',
      status: 'ok',
      route: '/release-notes'
    }
  ];

  const coverageBars = [
    { label: 'PdfSharpCore (Chống OOM 512MB)', pct: overview.pdfSharpCoveragePct, count: `${overview.matrixSummary?.withPdfSharpCore ?? 0}/${overview.totalApps}` },
    { label: 'Pure React SPA (0 HTML/CSHTML)', pct: overview.pureReactCoveragePct, count: `${overview.matrixSummary?.pureReactClean ?? 0}/${overview.totalApps}` },
    { label: 'Mobile Responsive 390×844', pct: overview.mobileCoveragePct, count: `${overview.matrixSummary?.withMobile ?? 0}/${overview.totalApps}` },
    { label: 'Actionable Copilot (VinaCore.Core)', pct: overview.copilotCoveragePct, count: `${overview.matrixSummary?.withCopilot ?? 0}/${overview.totalApps}` },
    { label: 'Consent NĐ 13/2023 (2 Mức)', pct: overview.consentCoveragePct, count: `${overview.matrixSummary?.withConsent ?? 0}/${overview.totalApps}` }
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px', minWidth: 0 }}>
      <VinaWorkflowMap
        title="Bản đồ Luồng Quản trị Kỹ thuật & Phát hành VinaCore"
        subtitle="Theo dõi liền mạch từ 36 hồ sơ nghiệp vụ → Thư viện chuẩn _platform → Lịch sử Git → Ma trận Kiểm định → Nhật ký Phát hành."
        steps={devHubSteps}
        activeStepId="wf-matrix"
        onSelectStep={(step) => step?.route && onNavigate(step.route)}
      />

      <div className="vc-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
            Tổng quan Lịch sử Phát triển & Hạ tầng Chuẩn VinaCore
          </h2>
          <div style={{ fontSize: '13px', color: '#475569', marginTop: '4px' }}>
            Cập nhật snapshot offline: <strong>{overview.generatedAtUtc ? overview.generatedAtUtc.slice(0, 19).replace('T', ' ') : '—'} UTC</strong> ·{' '}
            <code>VinaCore.Core v{overview.coreVersion || '1.0.0'}</code> ({overview.dotnetTarget || 'net10.0;net8.0'}) ·{' '}
            <code>@vinacore/ui-kit v{overview.uiKitVersion || '1.0.0'}</code> (React {overview.reactVersion || '19.3.1'})
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="vc-grid-4">
        <div className="dh-kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('/platform-lib')}>
          <span className="dh-kpi-label">Ứng dụng Toàn hệ sinh thái</span>
          <span className="dh-kpi-value">{overview.totalApps}</span>
          <span className="dh-kpi-sub">{overview.totalReposWithGit} repo có lịch sử Git</span>
        </div>
        <div className="dh-kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('/git-history')}>
          <span className="dh-kpi-label">Commits Lịch sử Đã Nạp</span>
          <span className="dh-kpi-value">{Number(overview.totalCommits ?? 0).toLocaleString('vi-VN')}</span>
          <span className="dh-kpi-sub">Quét tối đa 40 commit/repo</span>
        </div>
        <div className="dh-kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('/docs')}>
          <span className="dh-kpi-label">Kho Tài liệu & Blueprints</span>
          <span className="dh-kpi-value">{overview.totalDocs ?? 0}</span>
          <span className="dh-kpi-sub">{overview.coreDocCount ?? 0} tài liệu lõi + {overview.blueprintCount ?? 0} Blueprint</span>
        </div>
        <div className="dh-kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('/platform-lib')}>
          <span className="dh-kpi-label">Thư viện Chuẩn _platform</span>
          <span className="dh-kpi-value">v{overview.coreVersion || '1.0.0'}</span>
          <span className="dh-kpi-sub">{overview.coreFileCount ?? 0} tệp C# · {overview.uiKitFileCount ?? 0} tệp UI-Kit</span>
        </div>
      </div>

      {/* Charts + Coverage */}
      <div className="vc-grid-2">
        <div className="vc-card">
          <h3 className="dh-section-title">Biểu đồ Commit theo Ngày (14 ngày hoạt động gần nhất)</h3>
          <svg className="vc-svg-chart" viewBox="0 0 540 200" role="img" aria-label="Biểu đồ số commit theo ngày">
            {(overview.commitsByDay || []).map((d, idx) => {
              const count = overview.commitsByDay.length;
              const slotW = 500 / Math.max(1, count);
              const barW = Math.max(12, slotW - 8);
              const x = 20 + idx * slotW + (slotW - barW) / 2;
              const h = Math.max(6, Math.round((d.commits / maxDayCommits) * 130));
              const y = 160 - h;
              return (
                <g key={d.date}>
                  <rect x={x} y={y} width={barW} height={h} rx="4" fill="#2563eb" opacity="0.9" />
                  <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                    {d.commits}
                  </text>
                  <text x={x + barW / 2} y="182" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    {d.date.slice(5)}
                  </text>
                </g>
              );
            })}
            <line x1="16" y1="162" x2="524" y2="162" stroke="#cbd5e1" strokeWidth="1" />
          </svg>
        </div>

        <div className="vc-card" style={{ display: 'grid', gap: '12px' }}>
          <h3 className="dh-section-title" style={{ marginBottom: 0 }}>Tỷ lệ Phủ Chuẩn Hệ sinh thái & Phân bổ Wave</h3>
          <div style={{ display: 'grid', gap: '10px' }}>
            {coverageBars.map((b) => (
              <div key={b.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 600, color: '#1e293b' }}>{b.label}</span>
                  <span style={{ fontWeight: 700, color: '#1d4ed8' }}>{b.pct}% ({b.count})</span>
                </div>
                <div className="dh-progress-track">
                  <div className="dh-progress-fill" style={{ width: `${Math.min(100, b.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '6px', borderTop: '1px solid #e2e8f0' }}>
            {(overview.commitsByWave || []).map((w) => (
              <span key={w.wave} className="dh-badge dh-badge-slate">
                {w.wave}: {w.count} ({Math.round((w.count * 100) / totalWaveCommits)}%)
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Commits + Active Repos */}
      <div className="vc-grid-2">
        <div className="vc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 className="dh-section-title" style={{ margin: 0 }}>Cập nhật Git Mới nhất</h3>
            <button type="button" className="vc-btn" onClick={() => onNavigate('/git-history')}>
              Xem tất cả
            </button>
          </div>
          <div className="vc-table-wrap">
            <table className="vc-table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>App</th>
                  <th>SHA</th>
                  <th>Wave</th>
                  <th>Thông điệp</th>
                </tr>
              </thead>
              <tbody>
                {(overview.topRecentCommits || []).slice(0, 8).map((c) => (
                  <tr key={c.id}>
                    <td className="vc-cell-nowrap" style={{ fontWeight: 700 }}>{c.app}</td>
                    <td><span className="dh-sha">{c.shortSha}</span></td>
                    <td className="vc-cell-nowrap"><span className="dh-badge dh-badge-blue">{c.waveTag}</span></td>
                    <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.subject}>
                      {c.subject}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="vc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 className="dh-section-title" style={{ margin: 0 }}>Top Repository Hoạt động</h3>
            <button type="button" className="vc-btn" onClick={() => onNavigate('/docs')}>
              Mở 36 Blueprints
            </button>
          </div>
          <div className="vc-table-wrap">
            <table className="vc-table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Repository</th>
                  <th className="vc-cell-num">Commits</th>
                  <th>SHA cuối</th>
                  <th>Ngày cuối</th>
                </tr>
              </thead>
              <tbody>
                {(overview.topActiveApps || []).slice(0, 8).map((a) => (
                  <tr key={a.app}>
                    <td style={{ fontWeight: 700 }}>{a.app}</td>
                    <td className="vc-cell-num">{a.commits ?? 0}</td>
                    <td><span className="dh-sha">{a.latestSha || a.lastSha || '—'}</span></td>
                    <td className="vc-cell-nowrap">{(a.latestDate || a.lastDateIso) ? String(a.latestDate || a.lastDateIso).slice(0, 10) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
