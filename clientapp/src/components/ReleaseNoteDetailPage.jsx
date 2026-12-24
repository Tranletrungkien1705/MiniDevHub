import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';
import { MarkdownViewer } from './MarkdownViewer.jsx';

const EMPTY_FORM = {
  id: null,
  releaseCode: '',
  title: '',
  waveTag: 'wave-4-platform',
  targetApps: 'MiniDevHub, MiniRBAC, MiniCopilotHub, MiniNotify',
  platformVersion: 'v1.0.0',
  summary: '',
  highlightsMarkdown: '## Điểm nổi bật phát hành\n- Chuyển đổi màn hình chi tiết sang Full-Page Workspace\n- Kiểm định `dotnet test` & Live Chrome `1440×900`',
  author: 'VinaCore Engineering',
  status: 'Published'
};

export function ReleaseNoteDetailPage({ id, onNavigate, onSaved, onToast }) {
  const isNew = !id || id === 'new';
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [commits, setCommits] = useState([]);
  const [commitFilterApp, setCommitFilterApp] = useState('');
  const [commitsLoading, setCommitsLoading] = useState(false);

  const loadReleaseNote = useCallback(async () => {
    if (isNew) {
      setForm(EMPTY_FORM);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/release-notes/${encodeURIComponent(id)}`, { credentials: 'include' });
      if (!res.ok) {
        onToast?.('Không tìm thấy Release Note yêu cầu.');
        setLoading(false);
        return;
      }
      const item = await res.json();
      setForm({
        id: item.id,
        releaseCode: item.releaseCode || '',
        title: item.title || '',
        waveTag: item.waveTag || 'wave-4-platform',
        targetApps: item.targetApps || '',
        platformVersion: item.platformVersion || 'v1.0.0',
        summary: item.summary || '',
        highlightsMarkdown: item.highlightsMarkdown || '',
        author: item.author || 'VinaCore Engineering',
        status: item.status || 'Published',
        createdAtUtc: item.createdAtUtc,
        updatedAtUtc: item.updatedAtUtc
      });
    } catch {
      onToast?.('Không tải được chi tiết Release Note.');
    } finally {
      setLoading(false);
    }
  }, [id, isNew, onToast]);

  useEffect(() => {
    loadReleaseNote();
  }, [loadReleaseNote]);

  const affectedApps = useMemo(() => {
    return String(form.targetApps || '')
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [form.targetApps]);

  const loadCommits = useCallback(async () => {
    setCommitsLoading(true);
    try {
      const params = new URLSearchParams({ page: '1', pageSize: '25' });
      if (commitFilterApp) {
        params.set('appName', commitFilterApp);
      } else if (affectedApps.length === 1 && affectedApps[0] !== '_platform') {
        params.set('appName', affectedApps[0]);
      }
      const res = await fetch(`/api/git-history?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCommits(data?.items || []);
      }
    } catch {
      setCommits([]);
    } finally {
      setCommitsLoading(false);
    }
  }, [commitFilterApp, affectedApps]);

  useEffect(() => {
    loadCommits();
  }, [loadCommits]);

  useVinaPageExport(
    {
      title: form.releaseCode ? `Release Note ${form.releaseCode}` : 'Biên tập Release Note',
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () =>
        downloadExportFile(
          `/api/v1/export/release-notes.xlsx?query=${encodeURIComponent(form.releaseCode || form.title || '')}`,
          `MiniDevHub-${form.releaseCode || 'ReleaseNote'}.xlsx`,
          onToast
        ),
      onExportPdf: () =>
        downloadExportFile(
          `/api/v1/export/release-notes.pdf?query=${encodeURIComponent(form.releaseCode || form.title || '')}`,
          `MiniDevHub-${form.releaseCode || 'ReleaseNote'}.pdf`,
          onToast
        )
    },
    [form.releaseCode, form.title, onToast]
  );

  const insertSnippet = (snippet) => {
    setForm((prev) => ({
      ...prev,
      highlightsMarkdown: `${prev.highlightsMarkdown || ''}${prev.highlightsMarkdown?.endsWith('\n') || !prev.highlightsMarkdown ? '' : '\n'}${snippet}`
    }));
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!form.title.trim() || !form.summary.trim()) {
      onToast?.('Tiêu đề và Tóm tắt phát hành là bắt buộc.');
      return;
    }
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
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast?.(body.message || 'Không thể lưu Release Note.');
        return;
      }
      onToast?.(isEdit ? `Đã cập nhật ${body.releaseCode}` : `Đã tạo mới ${body.releaseCode}`);
      onSaved?.();
      if (!isEdit && body?.id) {
        onNavigate?.(`/release-notes/${encodeURIComponent(body.id)}`);
      } else {
        setForm((prev) => ({ ...prev, ...body }));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!form.id || !window.confirm(`Xóa vĩnh viễn Release Note ${form.releaseCode || form.title}?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/release-notes/${encodeURIComponent(form.id)}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        onToast?.(`Đã xóa ${form.releaseCode || form.id}`);
        onSaved?.();
        onNavigate?.('/release-notes');
      } else {
        onToast?.('Không xóa được bản ghi Release Note.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="vc-card">Đang tải Release Note...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      {/* Top Breadcrumb & Action Header */}
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
              <button
                type="button"
                onClick={() => onNavigate?.('/release-notes')}
                style={{ background: 'none', border: 'none', padding: 0, color: 'var(--vc-brand)', fontWeight: 700, cursor: 'pointer' }}
              >
                Nhật ký phát hành (Release Notes)
              </button>{' '}
              / <span className="dh-sha">{isNew ? 'TẠO MỚI' : (form.releaseCode || id)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
                {isNew ? 'Soạn Release Note Mới (Split Markdown Workspace)' : (form.title || form.releaseCode)}
              </h1>
              <span className="dh-badge dh-badge-blue">{form.waveTag}</span>
              <span className={`dh-badge ${form.status === 'Verified' ? 'dh-badge-green' : form.status === 'Published' ? 'dh-badge-blue' : 'dh-badge-amber'}`}>
                {form.status}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="vc-btn" onClick={() => onNavigate?.('/release-notes')}>
              ← Danh sách Release Notes
            </button>
            {form.id ? (
              <button type="button" className="vc-btn vc-btn-pdf" disabled={busy} onClick={handleDelete}>
                Xóa bản ghi
              </button>
            ) : null}
            <button type="button" className="vc-btn vc-btn-primary" disabled={busy} onClick={handleSave}>
              {busy ? 'Đang lưu...' : form.id ? 'Lưu cập nhật Release Note' : 'Xuất bản Release Note'}
            </button>
          </div>
        </div>
      </div>

      {/* Metadata & Affected Apps Form */}
      <form onSubmit={handleSave} className="vc-card" style={{ display: 'grid', gap: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600, gridColumn: '1 / -1' }}>
            Tiêu đề phát hành *
            <input
              type="text"
              className="vc-input"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="VD: Wave 4C — Chuyển đổi Full-Page Workspace cho 4 ứng dụng Nền tảng"
            />
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Đợt phát hành (WaveTag)
            <select className="vc-select" value={form.waveTag} onChange={(e) => setForm((f) => ({ ...f, waveTag: e.target.value }))}>
              <option value="wave-4-platform">wave-4-platform</option>
              <option value="wave-3-enterprise">wave-3-enterprise</option>
              <option value="wave-2-react-spa">wave-2-react-spa</option>
              <option value="wave-1-export-auth">wave-1-export-auth</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Trạng thái kiểm định
            <select className="vc-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
              <option value="Published">Published</option>
              <option value="Verified">Verified</option>
              <option value="Draft">Draft</option>
            </select>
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
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Tác giả / Nhóm phụ trách
            <input
              type="text"
              className="vc-input"
              value={form.author}
              onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
            />
          </label>
        </div>

        <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
          Phạm vi Ứng dụng bị ảnh hưởng (Affected Apps, ngăn cách dấu phẩy)
          <input
            type="text"
            className="vc-input"
            value={form.targetApps}
            onChange={(e) => setForm((f) => ({ ...f, targetApps: e.target.value }))}
            placeholder="MiniRBAC, MiniCopilotHub, MiniNotify, MiniDevHub"
          />
        </label>

        {affectedApps.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Affected Apps ({affectedApps.length}):</span>
            {affectedApps.map((app) => (
              <button
                key={app}
                type="button"
                className={`vc-btn ${commitFilterApp === app ? 'vc-btn-primary' : ''}`}
                style={{ fontSize: '12px', padding: '4px 10px', minHeight: '28px' }}
                onClick={() => setCommitFilterApp((cur) => (cur === app ? '' : app))}
                title="Bấm để lọc Linked Commits theo ứng dụng này"
              >
                {app}
              </button>
            ))}
          </div>
        )}

        <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
          Tóm tắt thay đổi (Executive Summary) *
          <textarea
            rows="2"
            className="vc-input"
            required
            value={form.summary}
            onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
            placeholder="Tóm tắt ngắn gọn phạm vi nâng cấp, rủi ro và tác động..."
          />
        </label>
      </form>

      {/* Split Markdown Editor / Live Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '16px', alignItems: 'stretch' }}>
        <section className="vc-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>Soạn thảo Markdown (Highlights)</h2>
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
              <button type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('## Mục mới\n')}>H2</button>
              <button type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('- **Thay đổi**: ')}>• Bullet</button>
              <button type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('> [!IMPORTANT] Lưu ý triển khai\n')}>Callout</button>
              <button type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('| Ứng dụng | Thay đổi | Kiểm định |\n|---|---|---|\n| MiniDevHub | Full-Page | PASS |\n')}>Bảng</button>
            </div>
          </div>
          <textarea
            rows="16"
            className="vc-input"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: '13px', lineHeight: 1.55, flex: 1, minHeight: '340px' }}
            value={form.highlightsMarkdown}
            onChange={(e) => setForm((f) => ({ ...f, highlightsMarkdown: e.target.value }))}
            placeholder="Nhập nội dung chi tiết bằng Markdown (tiêu đề, bảng, gạch đầu dòng, code block)..."
          />
        </section>

        <section className="vc-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>Xem trước trực tiếp (Live Preview)</h2>
            <span className="dh-badge dh-badge-green">Đồng bộ tức thì</span>
          </div>
          <div style={{ flex: 1, padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', minHeight: '340px', overflowY: 'auto' }}>
            {form.highlightsMarkdown?.trim() ? (
              <MarkdownViewer content={form.highlightsMarkdown} />
            ) : (
              <div style={{ color: '#64748b', fontSize: '13px' }}>Nhập nội dung Markdown ở cột bên trái để xem trước bản trình bày hoàn chỉnh.</div>
            )}
          </div>
        </section>
      </div>

      {/* Linked Commits & Affected Apps */}
      <section className="vc-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Linked Commits &amp; Affected Apps ({commits.length})
            </h2>
            <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '2px' }}>
              {commitFilterApp ? `Đang lọc commit của ứng dụng: ${commitFilterApp}` : 'Hiển thị các commit gần nhất trong hệ sinh thái · Bấm "Chèn vào Markdown" để trích dẫn SHA'}
            </div>
          </div>
          {commitFilterApp ? (
            <button type="button" className="vc-btn" onClick={() => setCommitFilterApp('')}>
              Bỏ lọc ({commitFilterApp})
            </button>
          ) : null}
        </div>

        <div className="vc-table-wrap" data-no-row-detail="true">
          <table className="vc-table">
            <thead>
              <tr>
                <th>SHA</th>
                <th>Ứng dụng</th>
                <th>Nội dung Commit</th>
                <th>Tác giả</th>
                <th>Thời điểm</th>
                <th>Trích dẫn</th>
              </tr>
            </thead>
            <tbody>
              {commits.map((c, idx) => (
                <tr key={c.sha || c.shortSha || idx}>
                  <td className="vc-cell-nowrap"><span className="dh-sha">{c.shortSha || String(c.sha || '').slice(0, 7)}</span></td>
                  <td className="vc-cell-nowrap"><span className="dh-badge dh-badge-blue">{c.app || c.appName}</span></td>
                  <td>{c.subject || c.message}</td>
                  <td className="vc-cell-nowrap">{c.author}</td>
                  <td className="vc-cell-nowrap" style={{ fontSize: '12px', color: '#64748b' }}>
                    {c.dateIso ? String(c.dateIso).slice(0, 16).replace('T', ' ') : (c.committedAt || c.date || '—')}
                  </td>
                  <td className="vc-cell-nowrap">
                    <button
                      type="button"
                      className="vc-btn"
                      style={{ padding: '4px 9px', fontSize: '12px' }}
                      onClick={() => insertSnippet(`- \`${c.shortSha || String(c.sha || '').slice(0, 7)}\` (**${c.app || c.appName}**): ${c.subject || c.message}\n`)}
                    >
                      + Chèn vào Markdown
                    </button>
                  </td>
                </tr>
              ))}
              {commits.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '18px', color: '#64748b' }}>
                    {commitsLoading ? 'Đang tải danh sách commit...' : 'Không có commit phù hợp bộ lọc hiện tại.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
