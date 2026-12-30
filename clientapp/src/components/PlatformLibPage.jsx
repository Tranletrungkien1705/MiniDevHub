import '../styles/dhx-workbench-v2.css'
import React, { useEffect, useMemo, useState } from 'react';
import { VinaDataGrid, useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';

export function PlatformLibPage({ onToast }) {
  const [group, setGroup] = useState('all');
  const [gap, setGap] = useState('all');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('matrix');
  const [data, setData] = useState(null);
  const [allGroups, setAllGroups] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams({ group, gap, q: query });
    fetch(`/api/platform?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        setData(res);
        if (group === 'all' && gap === 'all' && !query) {
          const distinct = Array.from(
            new Set((res?.ecosystemMatrix || []).map((m) => m.group).filter(Boolean))
          );
          if (distinct.length > 0) setAllGroups(distinct);
        }
      })
      .catch(() => onToast?.('Lỗi tải thông tin thư viện _platform.'));
  }, [group, gap, query]);

  const groups = useMemo(() => {
    if (allGroups.length > 0) return allGroups;
    const set = new Set((data?.ecosystemMatrix || []).map((m) => m.group).filter(Boolean));
    return Array.from(set);
  }, [allGroups, data]);

  const exportParams = new URLSearchParams({ group, gap, query, tab }).toString();

  const tabExportMeta = useMemo(() => {
    if (tab === 'files') {
      return {
        title: 'Kiểm kê SHA-256 Thư viện Chuẩn _platform',
        xlsx: 'MiniDevHub-ThuVienPlatform-SHA256.xlsx',
        pdf: 'MiniDevHub-ThuVienPlatform-SHA256.pdf'
      };
    }
    if (tab === 'commits') {
      return {
        title: 'Lịch sử Commit Thư viện Chuẩn _platform',
        xlsx: 'MiniDevHub-PlatformCommits.xlsx',
        pdf: 'MiniDevHub-PlatformCommits.pdf'
      };
    }
    return {
      title: 'Ma trận Đồng bộ Thư viện Chuẩn Hệ sinh thái',
      xlsx: 'MiniDevHub-MaTranDongBo.xlsx',
      pdf: 'MiniDevHub-MaTranDongBo.pdf'
    };
  }, [tab]);

  useVinaPageExport(
    {
      title: tabExportMeta.title,
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () =>
        downloadExportFile(`/api/v1/export/platform.xlsx?${exportParams}`, tabExportMeta.xlsx, onToast),
      onExportPdf: () =>
        downloadExportFile(`/api/v1/export/platform.pdf?${exportParams}`, tabExportMeta.pdf, onToast)
    },
    [exportParams, tabExportMeta, onToast]
  );

  const matrixColumns = [
    { key: 'app', header: 'Ứng dụng', render: (v) => <strong>{v}</strong> },
    { key: 'group', header: 'Phân hệ' },
    { key: 'csprojTfm', header: '.NET', render: (v) => v || '—' },
    { key: 'reactVersion', header: 'React', render: (v) => v || '—' },
    {
      key: 'hasVinaCore',
      header: 'VinaCore',
      render: (v) => <span className={`dh-badge ${v ? 'dh-badge-green' : 'dh-badge-amber'}`}>{v ? '✓ Đã gắn' : 'Chưa'}</span>
    },
    {
      key: 'hasUiKit',
      header: 'UI-Kit',
      render: (v) => <span className={`dh-badge ${v ? 'dh-badge-green' : 'dh-badge-amber'}`}>{v ? '✓ Đã gắn' : 'Chưa'}</span>
    },
    {
      key: 'hasCopilot',
      header: 'Copilot',
      render: (v) => <span className={`dh-badge ${v ? 'dh-badge-green' : 'dh-badge-amber'}`}>{v ? '✓ Đã gắn' : 'Chưa'}</span>
    },
    {
      key: 'hasConsent',
      header: 'Consent',
      render: (v) => <span className={`dh-badge ${v ? 'dh-badge-green' : 'dh-badge-amber'}`}>{v ? '✓ Đã gắn' : 'Chưa'}</span>
    },
    {
      key: 'hasPdfSharpCore',
      header: 'PdfSharpCore',
      render: (v, row) => (
        <span className={`dh-badge ${v ? 'dh-badge-green' : row.usesQuestPdf ? 'dh-badge-red' : 'dh-badge-slate'}`}>
          {v ? '✓ Chuẩn' : row.usesQuestPdf ? 'QuestPDF' : 'Chưa'}
        </span>
      )
    },
    {
      key: 'hasMobileResponsive',
      header: 'Mobile',
      render: (v) => <span className={`dh-badge ${v ? 'dh-badge-green' : 'dh-badge-amber'}`}>{v ? '✓ Chuẩn' : 'Chưa'}</span>
    },
    {
      key: 'residue',
      header: 'HTML dư',
      numeric: true,
      accessor: (r) => `${r.htmlResidueCount}/${r.cshtmlCount}`,
      render: (_, r) => (
        <span className={`dh-badge ${r.htmlResidueCount === 0 && r.cshtmlCount === 0 ? 'dh-badge-green' : 'dh-badge-red'}`}>
          {r.htmlResidueCount} / {r.cshtmlCount}
        </span>
      )
    },
    {
      key: 'lastCommitSha',
      header: 'Commit',
      render: (v, row) => (v ? <span className="dh-sha" title={row.lastCommitSubject}>{v}</span> : '—')
    }
  ];

  const fileColumns = [
    { key: 'package', header: 'Gói Thư viện', nowrap: true, accessor: (r) => r.package },
    { key: 'group', header: 'Module / Loại', nowrap: true, accessor: (r) => r.module || r.componentType },
    { key: 'relativePath', header: 'Đường dẫn tệp', nowrap: true, render: (v) => <code>{v}</code> },
    { key: 'lines', header: 'Số dòng', numeric: true },
    { key: 'sizeBytes', header: 'Kích thước', numeric: true, render: (v) => `${v.toLocaleString('vi-VN')} B` },
    { key: 'sha256', header: 'SHA-256 Checksum', nowrap: true, render: (v) => <span className="dh-sha" title={v}>{v}</span> }
  ];

  const allPlatformFiles = useMemo(() => {
    if (!data) return [];
    return [
      ...(data.coreFiles || []).map((f) => ({ ...f, package: 'VinaCore.Core' })),
      ...(data.uiKitFiles || []).map((u) => ({ ...u, package: '@vinacore/ui-kit' }))
    ];
  }, [data]);

  return (
    <div style={{ display: 'grid', gap: '14px' }} data-dhx-surface="platform-lib">
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
              Thư viện Chuẩn _platform & Ma trận Đồng bộ Toàn Hệ sinh thái
            </h2>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
              <code>VinaCore.Core v{data?.platformVersion || '1.0.0'}</code> ({data?.dotnetTarget || 'net10.0;net8.0'} · {data?.coreFileCount ?? 0} tệp) ·{' '}
              <code>@vinacore/ui-kit v{data?.uiKitVersion || '1.0.0'}</code> (React {data?.reactVersion || '19.3.1'} · Vite {data?.viteVersion || '8.4.1'} · {data?.uiKitFileCount ?? 0} tệp)
            </div>
          </div>
        </div>

        <div className="vc-grid-4" style={{ marginBottom: '12px' }}>
          <div className="dh-kpi-card">
            <span className="dh-kpi-label">App gắn VinaCore.Core</span>
            <span className="dh-kpi-value">{data?.matrixSummary?.withVinaCore ?? 0} / {data?.matrixSummary?.totalApps ?? 0}</span>
          </div>
          <div className="dh-kpi-card">
            <span className="dh-kpi-label">App gắn @vinacore/ui-kit</span>
            <span className="dh-kpi-value">{data?.matrixSummary?.withUiKit ?? 0} / {data?.matrixSummary?.totalApps ?? 0}</span>
          </div>
          <div className="dh-kpi-card">
            <span className="dh-kpi-label">Actionable Copilot & Consent</span>
            <span className="dh-kpi-value">{data?.matrixSummary?.withCopilot ?? 0} / {data?.matrixSummary?.withConsent ?? 0}</span>
          </div>
          <div className="dh-kpi-card">
            <span className="dh-kpi-label">PdfSharpCore & Mobile 390</span>
            <span className="dh-kpi-value">{data?.matrixSummary?.withPdfSharpCore ?? 0} / {data?.matrixSummary?.withMobile ?? 0}</span>
          </div>
        </div>

        <div className="dh-tabs" style={{ marginBottom: 0 }}>
          <button type="button" className={`dh-tab-btn ${tab === 'matrix' ? 'active' : ''}`} onClick={() => setTab('matrix')}>
            Ma trận Đồng bộ ({data?.ecosystemMatrix?.length ?? 0} App)
          </button>
          <button type="button" className={`dh-tab-btn ${tab === 'files' ? 'active' : ''}`} onClick={() => setTab('files')}>
            Kiểm kê SHA-256 ({allPlatformFiles.length} Tệp)
          </button>
          <button type="button" className={`dh-tab-btn ${tab === 'commits' ? 'active' : ''}`} onClick={() => setTab('commits')}>
            Lịch sử Commit _platform ({data?.platformCommits?.length ?? 0})
          </button>
        </div>
      </div>

      {tab === 'matrix' ? (
        <VinaDataGrid
          columns={matrixColumns}
          rows={data?.ecosystemMatrix || []}
          rowKey={(r) => r.app}
          searchPlaceholder="Lọc nhanh tên app, TFM, commit cuối..."
          filterSlot={
            <>
              <select className="vc-select" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Lọc phân hệ">
                <option value="all">Tất cả phân hệ</option>
                {groups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <select className="vc-select" value={gap} onChange={(e) => setGap(e.target.value)} aria-label="Lọc khoảng trống chuẩn hóa">
                <option value="all">Tất cả trạng thái</option>
                <option value="adopted_all">Đã chuẩn hóa đầy đủ</option>
                <option value="missing_vinacore">Thiếu VinaCore.Core</option>
                <option value="missing_copilot">Thiếu Copilot</option>
                <option value="missing_mobile">Thiếu Mobile 390×844</option>
                <option value="missing_pdfsharp">Thiếu PdfSharpCore</option>
                <option value="uses_questpdf">Còn dùng QuestPDF</option>
                <option value="has_residue">Còn HTML/CSHTML dư</option>
              </select>
            </>
          }
        />
      ) : null}

      {tab === 'files' ? (
        <VinaDataGrid
          columns={fileColumns}
          rows={allPlatformFiles}
          rowKey={(r) => `${r.package}-${r.relativePath}`}
          searchPlaceholder="Tìm theo đường dẫn tệp, module hoặc SHA-256..."
        />
      ) : null}

      {tab === 'commits' ? (
        <div className="vc-card">
          <div className="dh-timeline">
            {(data?.platformCommits || []).map((c) => (
              <div key={c.sha} className="dh-timeline-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <span className="dh-sha">{c.shortSha}</span>
                  <strong>{c.author}</strong>
                  <span style={{ marginLeft: 'auto', fontSize: '12px', color: '#64748b' }}>
                    {String(c.dateIso).slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>{c.subject}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {(c.files || []).map((f, idx) => (
                    <span key={idx} className={`dh-badge ${f.status === 'A' ? 'dh-badge-green' : f.status === 'D' ? 'dh-badge-red' : 'dh-badge-blue'}`}>
                      {f.status}: {f.path}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
