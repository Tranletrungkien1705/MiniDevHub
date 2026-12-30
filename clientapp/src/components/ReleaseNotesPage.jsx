import '../styles/dhx-workbench-v2.css'
import React, { useState } from 'react';
import { useExactDevRead } from './useExactDevRead.js';
import { exactPage, exactRelease } from './devReadState.mjs';
import { useVinaPageExport } from '../vinacore-ui/index.js';

export function ReleaseNotesPage({ refreshSignal, onNavigate, onToast }) {
  const [query, setQuery] = useState('');
  const [wave, setWave] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const params=new URLSearchParams({q:query,wave,status,page:String(page),pageSize:String(pageSize)});
  const {data,loading,error}=useExactDevRead('/api/release-notes?'+params.toString(),refreshSignal,x=>exactPage(x,page,pageSize,r=>exactRelease(r,r?.id)?.id));
  useVinaPageExport(null);
  const openCreate = () => {
    onNavigate?.('/release-notes/new');
  };

  const openDetail = (item) => {
    onNavigate?.(`/release-notes/${encodeURIComponent(item.id)}`);
  };

  return (
    <div style={{ display: 'grid', gap: '14px' }} data-dhx-surface="release-notes">
      <div className="vc-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
              Nhật ký Phát hành & Ghi chú Dev (Release Notes DB)
            </h2>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '2px' }}>
              Chỉ xem ghi chú đã lưu; không xác nhận Published/Verified thay cho bằng chứng kiểm thử. Xóa và xuất tạm giữ.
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
        <div className="vc-table-wrap" data-no-row-detail="true">
          <table className="vc-table" role="table" data-dhx-table="cards" data-no-row-detail="true" aria-label="Mã Release · Đợt (Wave)">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">Mã Release</th>
                <th scope="col" role="columnheader">Đợt (Wave)</th>
                <th scope="col" role="columnheader">Tiêu đề & Tóm tắt</th>
                <th scope="col" role="columnheader">Phạm vi App</th>
                <th scope="col" role="columnheader">Platform</th>
                <th scope="col" role="columnheader">Trạng thái</th>
                <th scope="col" role="columnheader">Tác giả</th>
                <th scope="col" role="columnheader">Thao tác</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {!(data?.items?.length) ? (
                <tr role="row"><td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }} role="cell">{loading?'Đang tải đúng bộ lọc…':error?'Chưa xác minh được danh sách.':'Chưa có ghi chú phát hành nào.'}</td></tr>
              ) : (
                data.items.map((r) => (
                  <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => openDetail(r)} data-dhx-record="true" role="row">
                    <td className="vc-cell-nowrap" data-label={"Mã Release"} data-dhx-first="true" role="cell">
                      <span className="dh-sha">{r.releaseCode}</span>
                    </td>
                    <td className="vc-cell-nowrap" data-label={"Đợt (Wave)"} role="cell">
                      <span className="dh-badge dh-badge-blue">{r.waveTag}</span>
                    </td>
                    <td data-label={"Tiêu đề & Tóm tắt"} role="cell">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openDetail(r); }}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#1d4ed8', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}
                      >
                        {r.title}
                      </button>
                      <div style={{ fontSize: '12px', color: '#475569', marginTop: '3px' }}>{r.summary}</div>
                    </td>
                    <td data-label={"Phạm vi App"} role="cell">{r.targetApps}</td>
                    <td className="vc-cell-nowrap" data-label={"Platform"} role="cell">{r.platformVersion}</td>
                    <td className="vc-cell-nowrap" data-label={"Trạng thái"} role="cell">
                      <span className={`dh-badge ${r.status === 'Verified' ? 'dh-badge-green' : r.status === 'Published' ? 'dh-badge-blue' : 'dh-badge-amber'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="vc-cell-nowrap" data-label={"Tác giả"} role="cell">{r.author}</td>
                    <td className="vc-cell-nowrap" onClick={(e) => e.stopPropagation()} data-label={"Thao tác"} data-dhx-action="true" role="cell">
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="vc-btn" onClick={() => openDetail(r)}>Mở Editor</button>
                        <button type="button" className="vc-btn vc-btn-pdf" disabled title="Chưa kiểm định quyền và bản ghi">Xóa</button>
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
            <strong>{data?.total ?? '—'}</strong> bản ghi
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
