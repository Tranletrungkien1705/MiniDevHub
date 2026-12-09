import React, { useEffect, useRef, useState } from 'react';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';
import { MarkdownViewer } from './MarkdownViewer.jsx';

const EMPTY_FORM = {
  id: null,
  title: '',
  waveTag: 'wave-4-platform',
  targetApps: 'MiniDevHub, _platform',
  platformVersion: 'v1.0.0',
  summary: '',
  highlightsMarkdown: '',
  author: 'VinaCore Engineering',
  status: 'Published'
};

export function ReleaseNotesPage({ refreshSignal, onToast }) {
  const [query, setQuery] = useState('');
  const [wave, setWave] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [data, setData] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState(false);
  const formBackdropDown = useRef(false);
  const viewBackdropDown = useRef(false);

  const loadData = () => {
    const params = new URLSearchParams({
      q: query,
      wave,
      status,
      page: String(page),
      pageSize: String(pageSize)
    });
    fetch(`/api/release-notes?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch(() => onToast?.('Không tải được danh sách Release Notes.'));
  };

  useEffect(() => {
    loadData();
  }, [query, wave, status, page, pageSize, refreshSignal]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      title: item.title,
      waveTag: item.waveTag,
      targetApps: item.targetApps,
      platformVersion: item.platformVersion,
      summary: item.summary,
      highlightsMarkdown: item.highlightsMarkdown,
      author: item.author,
      status: item.status
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const isEdit = Boolean(form.id);
      const url = isEdit ? `/api/release-notes/${encodeURIComponent(form.id)}` : '/api/release-notes';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form)
      });
      const body = await res.json();
      if (!res.ok) {
        onToast?.(body.message || 'Không thể lưu Release Note.');
        return;
      }
      setModalOpen(false);
      onToast?.(isEdit ? `Đã cập nhật ${body.releaseCode}` : `Đã tạo mới ${body.releaseCode}`);
      loadData();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item) => {
    const res = await fetch(`/api/release-notes/${encodeURIComponent(item.id)}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (res.ok) {
      onToast?.(`Đã xóa ${item.releaseCode}`);
      loadData();
    } else {
      onToast?.('Không xóa được bản ghi Release Note.');
    }
  };

  const exportParams = new URLSearchParams({ query, wave, status }).toString();

  useVinaPageExport(
    {
      title: 'Nhật ký Phát hành & Ghi chú Dev (Release Notes)',
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () =>
        downloadExportFile(
          `/api/v1/export/release-notes.xlsx?${exportParams}`,
          'MiniDevHub-ReleaseNotes.xlsx',
          onToast
        ),
      onExportPdf: () =>
        downloadExportFile(
          `/api/v1/export/release-notes.pdf?${exportParams}`,
          'MiniDevHub-ReleaseNotes.pdf',
          onToast
        )
    },
    [exportParams, onToast]
  );

  return (
    <div style={{ display: 'grid', gap: '14px' }}>
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
              Nhật ký Phát hành & Ghi chú Dev (Release Notes DB)
            </h2>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
              Quản trị lịch sử nâng cấp các Wave bằng ADO.NET DbCommand (SQLite / PostgreSQL)
            </div>
          </div>
          <button type="button" className="vc-btn vc-btn-primary" onClick={openCreate}>
            + Thêm Release Note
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
            placeholder="Tìm theo mã release, tiêu đề, ứng dụng..."
            aria-label="Tìm Release Notes"
          />
          <select
            className="vc-select"
            value={wave}
            onChange={(e) => {
              setWave(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả Wave</option>
            <option value="wave-4-platform">wave-4-platform</option>
            <option value="wave-3-enterprise">wave-3-enterprise</option>
            <option value="wave-2-react-spa">wave-2-react-spa</option>
            <option value="wave-1-export-auth">wave-1-export-auth</option>
          </select>
          <select
            className="vc-select"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả Trạng thái</option>
            <option value="Verified">Verified</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="vc-datagrid">
        <div className="vc-table-wrap">
          <table className="vc-table">
            <thead>
              <tr>
                <th>Mã Release</th>
                <th>Đợt (Wave)</th>
                <th>Tiêu đề & Tóm tắt</th>
                <th>Phạm vi App</th>
                <th>Platform</th>
                <th>Trạng thái</th>
                <th>Tác giả</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!(data?.items?.length) ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Chưa có ghi chú phát hành nào.</td></tr>
              ) : (
                data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="vc-cell-nowrap">
                      <span className="dh-sha">{r.releaseCode}</span>
                    </td>
                    <td className="vc-cell-nowrap">
                      <span className="dh-badge dh-badge-blue">{r.waveTag}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setViewing(r)}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#1d4ed8', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}
                      >
                        {r.title}
                      </button>
                      <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>{r.summary}</div>
                    </td>
                    <td>{r.targetApps}</td>
                    <td className="vc-cell-nowrap">{r.platformVersion}</td>
                    <td className="vc-cell-nowrap">
                      <span className={`dh-badge ${r.status === 'Verified' ? 'dh-badge-green' : r.status === 'Published' ? 'dh-badge-blue' : 'dh-badge-amber'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="vc-cell-nowrap">{r.author}</td>
                    <td className="vc-cell-nowrap">
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="vc-btn" onClick={() => openEdit(r)}>Sửa</button>
                        <button type="button" className="vc-btn vc-btn-pdf" onClick={() => handleDelete(r)}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="vc-pagination">
          <div>
            Trang <strong>{data?.page ?? 1}</strong> / <strong>{data?.totalPages ?? 1}</strong> · Tổng{' '}
            <strong>{data?.total ?? 0}</strong> bản ghi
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

      {/* Create/Edit Modal */}
      {modalOpen ? (
        <div
          className="vc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            formBackdropDown.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (formBackdropDown.current && e.target === e.currentTarget) {
              setModalOpen(false);
            }
            formBackdropDown.current = false;
          }}
        >
          <div className="vc-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '17px' }}>
                {form.id ? 'Cập nhật Release Note' : 'Tạo Release Note Mới'}
              </h3>
              <button type="button" className="vc-btn" onClick={() => setModalOpen(false)}>Đóng</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'grid', gap: '10px' }}>
              <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                Tiêu đề phát hành
                <input
                  type="text"
                  className="vc-input"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </label>
              <div className="vc-grid-2 vc-form-grid">
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                  Đợt (WaveTag)
                  <select className="vc-select" value={form.waveTag} onChange={(e) => setForm((f) => ({ ...f, waveTag: e.target.value }))}>
                    <option value="wave-4-platform">wave-4-platform</option>
                    <option value="wave-3-enterprise">wave-3-enterprise</option>
                    <option value="wave-2-react-spa">wave-2-react-spa</option>
                    <option value="wave-1-export-auth">wave-1-export-auth</option>
                  </select>
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                  Trạng thái
                  <select className="vc-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                    <option value="Published">Published</option>
                    <option value="Verified">Verified</option>
                    <option value="Draft">Draft</option>
                  </select>
                </label>
              </div>
              <div className="vc-grid-2 vc-form-grid">
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                  Phạm vi App
                  <input
                    type="text"
                    className="vc-input"
                    value={form.targetApps}
                    onChange={(e) => setForm((f) => ({ ...f, targetApps: e.target.value }))}
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                  Phiên bản Platform
                  <input
                    type="text"
                    className="vc-input"
                    value={form.platformVersion}
                    onChange={(e) => setForm((f) => ({ ...f, platformVersion: e.target.value }))}
                  />
                </label>
              </div>
              <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                Tóm tắt thay đổi
                <textarea
                  rows="3"
                  className="vc-input"
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  required
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                Chi tiết gạch đầu dòng (Markdown)
                <textarea
                  rows="4"
                  className="vc-input"
                  value={form.highlightsMarkdown}
                  onChange={(e) => setForm((f) => ({ ...f, highlightsMarkdown: e.target.value }))}
                />
              </label>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="vc-btn" onClick={() => setModalOpen(false)}>Hủy</button>
                <button type="submit" className="vc-btn vc-btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu...' : 'Lưu Release Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Detail Modal */}
      {viewing ? (
        <div
          className="vc-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            viewBackdropDown.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (viewBackdropDown.current && e.target === e.currentTarget) {
              setViewing(null);
            }
            viewBackdropDown.current = false;
          }}
        >
          <div className="vc-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span className="dh-sha">{viewing.releaseCode}</span>
              <button type="button" className="vc-btn" onClick={() => setViewing(null)}>Đóng</button>
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '17px' }}>{viewing.title}</h3>
            <p style={{ margin: '0 0 10px', fontSize: '13.5px', color: '#334155' }}>{viewing.summary}</p>
            <div style={{ padding: '10px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <MarkdownViewer content={viewing.highlightsMarkdown} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
