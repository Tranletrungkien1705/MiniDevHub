import React, { useEffect, useState } from 'react';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';
import { MarkdownViewer } from './MarkdownViewer.jsx';

const CATEGORIES = [
  { key: 'all', label: 'Tất cả Tài liệu' },
  { key: 'Kiến trúc Tổng thể', label: 'Kiến trúc Tổng thể' },
  { key: 'Kiểm toán Nguồn', label: 'Kiểm toán Nguồn' },
  { key: 'Quy trình Chuẩn', label: 'Quy trình Chuẩn' },
  { key: '36 Blueprint Nghiệp vụ', label: '36 Blueprint Nghiệp vụ' }
];

export function DocsCatalogPage({ slug, onNavigate, onToast }) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [catalog, setCatalog] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (slug) {
      setLoading(true);
      fetch(`/api/docs/${encodeURIComponent(slug)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => setDetail(data))
        .catch(() => onToast?.('Không tải được chi tiết tài liệu.'))
        .finally(() => setLoading(false));
      return;
    }
    setDetail(null);
  }, [slug]);

  useEffect(() => {
    if (slug) return;
    setLoading(true);
    const params = new URLSearchParams({
      category,
      q: query,
      page: String(page),
      pageSize: String(pageSize)
    });
    fetch(`/api/docs?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setCatalog(data))
      .catch(() => onToast?.('Lỗi tải danh mục tài liệu.'))
      .finally(() => setLoading(false));
  }, [slug, category, query, page, pageSize]);

  const activeDocSlug = detail?.meta?.slug || null;
  const activeDocTitle = detail?.meta?.title || null;
  useVinaPageExport(
    slug
      ? activeDocSlug
        ? {
            title: activeDocTitle || activeDocSlug,
            excelLabel: 'Xuất Excel (.xlsx)',
            pdfLabel: 'In / Tải PDF',
            onExportExcel: () =>
              downloadExportFile(
                `/api/v1/export/docs/${encodeURIComponent(activeDocSlug)}.xlsx`,
                `${activeDocSlug}.xlsx`,
                onToast
              ),
            onExportPdf: () =>
              downloadExportFile(
                `/api/v1/export/docs/${encodeURIComponent(activeDocSlug)}.pdf`,
                `${activeDocSlug}.pdf`,
                onToast
              )
          }
        : null
      : {
          title: 'Kho Tài liệu Kiến trúc & 36 Blueprint Nghiệp vụ',
          excelLabel: 'Xuất Excel (.xlsx)',
          pdfLabel: 'In / Tải PDF',
          onExportExcel: () => {
            const qs = new URLSearchParams({ category, query }).toString();
            return downloadExportFile(`/api/v1/export/docs.xlsx?${qs}`, 'MiniDevHub-TaiLieu-Blueprints.xlsx', onToast);
          },
          onExportPdf: () => {
            const qs = new URLSearchParams({ category, query }).toString();
            return downloadExportFile(`/api/v1/export/docs.pdf?${qs}`, 'MiniDevHub-TaiLieu-Blueprints.pdf', onToast);
          }
        },
    [slug, activeDocSlug, activeDocTitle, category, query, onToast]
  );

  if (slug) {
    if (loading) return <div className="vc-card">Đang tải nội dung Markdown...</div>;
    if (!detail) {
      return (
        <div className="vc-card">
          <p>Không tìm thấy tài liệu <code>{slug}</code>.</p>
          <button type="button" className="vc-btn vc-btn-primary" onClick={() => onNavigate('/docs')}>
            ← Quay lại Kho Tài liệu
          </button>
        </div>
      );
    }

    const { meta, markdownContent, relatedDocs } = detail;
    return (
      <div style={{ display: 'grid', gap: '14px' }}>
        <div className="vc-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            <button type="button" className="vc-btn" onClick={() => onNavigate('/docs')}>
              ← Danh mục Tài liệu
            </button>
            <span className="dh-badge dh-badge-blue">{meta.category}</span>
            <span className="dh-badge dh-badge-slate">{meta.appName}</span>
            <span style={{ fontSize: '12.5px', color: '#64748b' }}>
              {meta.wordCount.toLocaleString('vi-VN')} từ · {meta.lineCount.toLocaleString('vi-VN')} dòng · {meta.headingCount} đề mục
            </span>
          </div>
          <a
            href={`/api/v1/export/docs/${encodeURIComponent(meta.slug)}.md`}
            className="vc-btn vc-btn-xml"
            download={`${meta.slug}.md`}
          >
            Tải Markdown (.md)
          </a>
        </div>

        <div className="dh-doc-layout">
          <article className="dh-doc-article">
            <MarkdownViewer content={markdownContent} />
          </article>

          <aside className="dh-doc-toc" aria-label="Mục lục tài liệu">
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#0f172a', marginBottom: '8px' }}>
              Mục lục Tự động ({meta.headings?.length || 0})
            </div>
            {(meta.headings || []).slice(0, 45).map((h, idx) => (
              <a
                key={`${h.anchor}-${idx}`}
                href={`#${h.anchor}`}
                className="dh-toc-link"
                style={{ paddingLeft: `${(h.level - 1) * 10 + 6}px`, fontWeight: h.level <= 2 ? 600 : 400 }}
              >
                {h.text}
              </a>
            ))}

            {relatedDocs?.length ? (
              <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: '12.5px', color: '#334155', marginBottom: '6px' }}>
                  Tài liệu liên quan
                </div>
                {relatedDocs.map((rd) => (
                  <button
                    key={rd.slug}
                    type="button"
                    className="vc-btn"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: '6px', fontSize: '12px', textAlign: 'left', whiteSpace: 'normal', height: 'auto' }}
                    onClick={() => onNavigate(`/docs/${rd.slug}`)}
                  >
                    {rd.appName} — {rd.title}
                  </button>
                ))}
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '14px' }}>
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
              Kho Tài liệu Kiến trúc & 36 Blueprint Nghiệp vụ
            </h2>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
              Tìm kiếm toàn văn (Full-Text Search) trên {catalog?.coreDocCount ?? 9} tài liệu lõi & {catalog?.blueprintCount ?? 36} bản thiết kế Ultra Pro
            </div>
          </div>
        </div>

        <div className="dh-tabs">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`dh-tab-btn ${category === c.key ? 'active' : ''}`}
              onClick={() => {
                setCategory(c.key);
                setPage(1);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="vc-datagrid-toolbar" style={{ marginBottom: 0 }}>
          <div className="vc-datagrid-filters">
            <input
              type="search"
              className="vc-input vc-search-input"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm toàn văn trong tài liệu & 36 Blueprints (VD: PdfSharpCore, TT78, MiniSales, RBAC...)"
              aria-label="Tìm kiếm toàn văn tài liệu"
            />
          </div>
        </div>
      </div>

      <div className="vc-datagrid">
        <div className="vc-table-wrap">
          <table className="vc-table">
            <thead>
              <tr>
                <th>Tài liệu & Đoạn trích tìm kiếm</th>
                <th>Nhóm</th>
                <th>Phạm vi App</th>
                <th className="vc-cell-num">Số từ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>Đang tìm kiếm toàn văn...</td></tr>
              ) : !(catalog?.items?.length) ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Không tìm thấy tài liệu phù hợp.</td></tr>
              ) : (
                catalog.items.map((d) => (
                  <tr key={d.slug}>
                    <td>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/docs/${d.slug}`)}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#1d4ed8', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}
                      >
                        {d.title}
                      </button>
                      <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '4px', lineHeight: 1.45 }}>
                        {d.snippet || d.summary}
                      </div>
                    </td>
                    <td className="vc-cell-nowrap">
                      <span className={`dh-badge ${d.docType === 'blueprint' ? 'dh-badge-blue' : 'dh-badge-green'}`}>
                        {d.category}
                      </span>
                    </td>
                    <td className="vc-cell-nowrap" style={{ fontWeight: 600 }}>{d.appName}</td>
                    <td className="vc-cell-num">{d.wordCount.toLocaleString('vi-VN')}</td>
                    <td className="vc-cell-nowrap">
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="vc-btn vc-btn-primary" onClick={() => onNavigate(`/docs/${d.slug}`)}>
                          Đọc
                        </button>
                        <a
                          href={`/api/v1/export/docs/${encodeURIComponent(d.slug)}.pdf`}
                          className="vc-btn vc-btn-pdf"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          PDF
                        </a>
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
            Trang <strong>{catalog?.page ?? 1}</strong> / <strong>{catalog?.totalPages ?? 1}</strong> · Tổng{' '}
            <strong>{catalog?.total ?? 0}</strong> tài liệu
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
            <button type="button" className="vc-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={(catalog?.page ?? 1) <= 1}>
              Trước
            </button>
            <button
              type="button"
              className="vc-btn"
              onClick={() => setPage((p) => Math.min(catalog?.totalPages ?? 1, p + 1))}
              disabled={(catalog?.page ?? 1) >= (catalog?.totalPages ?? 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
