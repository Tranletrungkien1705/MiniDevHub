import '../styles/dhx-workbench-v2.css'
import React, { useEffect, useState } from 'react';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';

export function GitHistoryPage({ onToast }) {
  const [appName, setAppName] = useState('all');
  const [wave, setWave] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [viewMode, setViewMode] = useState('table');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      appName,
      wave,
      from: fromDate,
      to: toDate,
      q: query,
      page: String(page),
      pageSize: String(pageSize)
    });
    fetch(`/api/git-history?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => onToast?.('Lỗi tải lịch sử commit Git.'))
      .finally(() => setLoading(false));
  }, [appName, wave, fromDate, toDate, query, page, pageSize]);

  const exportParams = new URLSearchParams({ appName, wave, from: fromDate, to: toDate, query }).toString();

  useVinaPageExport(
    {
      title: 'Lịch sử Commit Git Toàn hệ thống',
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () =>
        downloadExportFile(
          `/api/v1/export/git-history.xlsx?${exportParams}`,
          'MiniDevHub-GitHistory.xlsx',
          onToast
        ),
      onExportPdf: () =>
        downloadExportFile(
          `/api/v1/export/git-history.pdf?${exportParams}`,
          'MiniDevHub-GitHistory.pdf',
          onToast
        )
    },
    [exportParams, onToast]
  );

  return (
    <div style={{ display: 'grid', gap: '14px' }} data-dhx-surface="git-history">
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
              Lịch sử Commit Git Toàn hệ thống ({data?.repos?.length ?? 0} Repository)
            </h2>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
              Theo dõi biến động mã nguồn theo App, Wave triển khai, khoảng ngày và mã SHA
            </div>
          </div>
          <button
            type="button"
            className="vc-btn"
            onClick={() => setViewMode((v) => (v === 'table' ? 'timeline' : 'table'))}
          >
            {viewMode === 'table' ? 'Chế độ Timeline' : 'Chế độ Bảng'}
          </button>
        </div>

        <div className="vc-datagrid-filters">
          <input
            type="search"
            className="vc-input vc-search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm SHA, nội dung commit, tác giả..."
            aria-label="Tìm lịch sử commit"
          />
          <select
            className="vc-select"
            value={appName}
            onChange={(e) => {
              setAppName(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo ứng dụng"
          >
            <option value="all">Tất cả App ({data?.repos?.length ?? 0})</option>
            {(data?.repos || []).map((r) => (
              <option key={r.app} value={r.app}>
                {r.app} ({r.commits})
              </option>
            ))}
          </select>
          <select
            className="vc-select"
            value={wave}
            onChange={(e) => {
              setWave(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo Wave"
          >
            <option value="all">Tất cả Wave</option>
            {(data?.waves || []).map((w) => (
              <option key={w.wave} value={w.wave}>
                {w.wave} ({w.count})
              </option>
            ))}
          </select>
          <input
            type="date"
            className="vc-input"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="Từ ngày"
          />
          <input
            type="date"
            className="vc-input"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="Đến ngày"
          />
        </div>
      </div>

      <div className="vc-datagrid">
        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center' }}>Đang tải lịch sử Git...</div>
        ) : viewMode === 'timeline' ? (
          <div className="dh-timeline">
            {(data?.items || []).map((c) => (
              <div key={c.id} className="dh-timeline-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>{c.app}</span>
                  <span className="dh-sha">{c.shortSha}</span>
                  <span className="dh-badge dh-badge-blue">{c.waveTag}</span>
                  <span className="dh-badge dh-badge-slate">{c.branch}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '12px', color: '#64748b' }}>
                    {String(c.dateIso).slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>{c.subject}</div>
                <div style={{ fontSize: '12px', color: '#475569' }}>
                  Tác giả: <strong>{c.author}</strong> · {c.filesChanged} files (+{c.insertions} / -{c.deletions})
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="vc-table-wrap">
            <table className="vc-table" role="table" data-dhx-table="cards" data-no-row-detail="true" aria-label="Ứng dụng · Branch">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Ứng dụng</th>
                  <th scope="col" role="columnheader">Branch</th>
                  <th scope="col" role="columnheader">SHA</th>
                  <th scope="col" role="columnheader">Wave</th>
                  <th scope="col" role="columnheader">Thời gian</th>
                  <th scope="col" role="columnheader">Tác giả</th>
                  <th className="vc-cell-num" scope="col" role="columnheader">Files</th>
                  <th scope="col" role="columnheader">Nội dung Commit</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {!(data?.items?.length) ? (
                  <tr role="row"><td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }} role="cell">Không có commit khớp bộ lọc.</td></tr>
                ) : (
                  data.items.map((c) => (
                    <tr key={c.id} data-dhx-record="true" role="row">
                      <td className="vc-cell-nowrap" style={{ fontWeight: 700 }} data-label={"Ứng dụng"} data-dhx-first="true" role="cell">{c.app}</td>
                      <td className="vc-cell-nowrap" data-label={"Branch"} role="cell">{c.branch}</td>
                      <td data-label={"SHA"} role="cell"><span className="dh-sha">{c.shortSha}</span></td>
                      <td className="vc-cell-nowrap" data-label={"Wave"} role="cell"><span className="dh-badge dh-badge-blue">{c.waveTag}</span></td>
                      <td className="vc-cell-nowrap" data-label={"Thời gian"} role="cell">{String(c.dateIso).slice(0, 16).replace('T', ' ')}</td>
                      <td className="vc-cell-nowrap" data-label={"Tác giả"} role="cell">{c.author}</td>
                      <td className="vc-cell-num" data-label={"Files"} role="cell">{c.filesChanged} (+{c.insertions}/-{c.deletions})</td>
                      <td data-label={"Nội dung Commit"} role="cell">{c.subject}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="vc-pagination">
          <div>
            Trang <strong>{data?.page ?? 1}</strong> / <strong>{data?.totalPages ?? 1}</strong> · Tổng{' '}
            <strong>{(data?.total ?? 0).toLocaleString('vi-VN')}</strong> commits
          </div>
          <div className="vc-pagination-controls">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span>Hiển thị</span>
              <select
                className="vc-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[15, 25, 50].map((sz) => (
                  <option key={sz} value={sz}>{sz} dòng</option>
                ))}
              </select>
            </label>
            <button type="button" className="vc-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={(data?.page ?? 1) <= 1}>
              Trước
            </button>
            <button
              type="button"
              className="vc-btn"
              onClick={() => setPage((p) => Math.min(data?.totalPages ?? 1, p + 1))}
              disabled={(data?.page ?? 1) >= (data?.totalPages ?? 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
