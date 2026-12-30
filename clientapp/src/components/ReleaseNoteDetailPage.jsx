import '../styles/dhx-workbench-v2.css'
import React, { useMemo, useState } from 'react';
import { useExactDevRead } from './useExactDevRead.js';
import { exactRelease, exactCommits } from './devReadState.mjs';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { MarkdownViewer } from './MarkdownViewer.jsx';

const EMPTY_FORM={id:null,releaseCode:'',title:'',waveTag:'',targetApps:'',platformVersion:'',summary:'',highlightsMarkdown:'',author:'',status:'Draft'};

export function ReleaseNoteDetailPage({id,onNavigate,onToast}){
  const isNew=!id||id==='new';
  const draftTicket=useMemo(()=>({isNew,id}),[isNew,id]),[draft,setDraft]=useState(null);
  const {data:record,loading,error}=useExactDevRead(isNew?null:'/api/release-notes/'+encodeURIComponent(id),null,x=>exactRelease(x,id));
  const form=isNew?(draft?.ticket===draftTicket?draft.value:EMPTY_FORM):(record||EMPTY_FORM);
  const setForm=fn=>{if(isNew)setDraft(prev=>({ticket:draftTicket,value:fn(prev?.ticket===draftTicket?prev.value:EMPTY_FORM)}))};
  const [commitFilterApp,setCommitFilterApp]=useState('');
  const affectedApps=useMemo(()=>[...new Set(String(form.targetApps||'').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean))],[form.targetApps]);
  const actualApp=affectedApps.includes(commitFilterApp)?commitFilterApp:affectedApps.length===1?affectedApps[0]:'';
  const params=new URLSearchParams({page:'1',pageSize:'25',appName:actualApp});
  const commitsRead=useExactDevRead(actualApp?'/api/git-history?'+params.toString():null,draftTicket,x=>exactCommits(x,actualApp));
  const commits=commitsRead.data||[],commitsLoading=commitsRead.loading;
  useVinaPageExport(null);
  const insertSnippet=snippet=>{if(isNew)setForm(prev=>({...prev,highlightsMarkdown:prev.highlightsMarkdown+(prev.highlightsMarkdown&&!prev.highlightsMarkdown.endsWith('\n')?'\n':'')+snippet}));};
  const handleSave=e=>{e?.preventDefault?.();onToast?.('Nháp cục bộ chưa lưu; ghi Release Note tạm giữ đến khi kiểm định bằng chứng và quyền.')};
  if(!isNew&&error)return <section className="vc-card" data-dhx-surface="release-detail" role="alert"><strong>Chưa xác minh được đúng ghi chú phát hành.</strong><button type="button" className="vc-btn" onClick={()=>onNavigate?.('/release-notes')}>Quay lại danh sách</button></section>;
  if (loading) {
    return <div className="vc-card" data-dhx-surface="release-detail">Đang tải Release Note...</div>;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, maxWidth:'100%', gap: '16px' }} data-dhx-surface="release-detail">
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
                {isNew ? 'Nháp Release Note Mới (chưa lưu)' : (form.title || form.releaseCode)}
              </h1>
              <span className="dh-badge dh-badge-blue">{form.waveTag}</span>
              <span className={`dh-badge ${form.status === 'Verified' ? 'dh-badge-green' : form.status === 'Published' ? 'dh-badge-blue' : 'dh-badge-amber'}`}>
                {isNew ? 'Nháp cục bộ chưa lưu' : form.status+' (ghi nhận, chưa phải bằng chứng kiểm định)'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="vc-btn" onClick={() => onNavigate?.('/release-notes')}>
              ← Danh sách Release Notes
            </button>
            {form.id ? (
              <button type="button" className="vc-btn vc-btn-pdf" disabled title="Chưa kiểm định đúng quyền, bản ghi và xác nhận">
                Xóa bản ghi
              </button>
            ) : null}
            <button type="button" className="vc-btn vc-btn-primary" disabled title="Ghi Release Note tạm giữ đến khi kiểm định">
              {isNew ? 'Nháp chưa lưu' : 'Chỉ xem ghi chú'}
            </button>
          </div>
        </div>
      </div>

      <div role="note" className="vc-card">Bản ghi hiện có chỉ xem. Nháp mới trống, không tự tạo tiêu đề, tác giả, SHA hay kết quả kiểm thử; không lưu/xuất bản/xóa/xuất tệp trước khi kiểm định.</div>
      {/* Metadata & Affected Apps Form */}
      <form onSubmit={handleSave} className="vc-card" style={{ display: 'grid', gap: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px' }}>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600, gridColumn: '1 / -1' }}>
            Tiêu đề phát hành *
            <input disabled={!isNew}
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
            <select disabled={!isNew} className="vc-select" value={form.waveTag} onChange={(e) => setForm((f) => ({ ...f, waveTag: e.target.value }))}>
              <option value="wave-4-platform">wave-4-platform</option>
              <option value="wave-3-enterprise">wave-3-enterprise</option>
              <option value="wave-2-react-spa">wave-2-react-spa</option>
              <option value="wave-1-export-auth">wave-1-export-auth</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Trạng thái kiểm định
            <select disabled className="vc-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
              <option value="Published">Published</option>
              <option value="Verified">Verified</option>
              <option value="Draft">Draft</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Phiên bản Platform
            <input disabled={!isNew}
              type="text"
              className="vc-input"
              value={form.platformVersion}
              onChange={(e) => setForm((f) => ({ ...f, platformVersion: e.target.value }))}
            />
          </label>
          <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
            Tác giả / Nhóm phụ trách
            <input disabled={!isNew}
              type="text"
              className="vc-input"
              value={form.author}
              onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
            />
          </label>
        </div>

        <label style={{ display: 'grid', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
          Phạm vi Ứng dụng bị ảnh hưởng (Affected Apps, ngăn cách dấu phẩy)
          <input disabled={!isNew}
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
                style={{ fontSize: '12px', padding: '4px 10px', minHeight: '44px', minWidth:'44px' }}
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
          <textarea disabled={!isNew}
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px', alignItems: 'stretch' }}>
        <section className="vc-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, maxWidth: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700 }}>Soạn thảo Markdown (Highlights)</h2>
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
              <button disabled={!isNew} type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('## Mục mới\n')}>H2</button>
              <button disabled={!isNew} type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('- **Thay đổi**: ')}>• Bullet</button>
              <button disabled={!isNew} type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('> [!IMPORTANT] Lưu ý triển khai\n')}>Callout</button>
              <button disabled={!isNew} type="button" className="vc-btn" style={{ padding: '3px 8px', fontSize: '12px' }} onClick={() => insertSnippet('| Ứng dụng | Thay đổi | Kiểm định |\n|---|---|---|\n| [Ứng dụng] | [Thay đổi] | [Bằng chứng kiểm định] |\n')}>Bảng</button>
            </div>
          </div>
          <textarea disabled={!isNew}
            rows="16"
            className="vc-input"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: '13px', lineHeight: 1.55, flex: 1, minHeight: '340px' }}
            value={form.highlightsMarkdown}
            onChange={(e) => setForm((f) => ({ ...f, highlightsMarkdown: e.target.value }))}
            placeholder="Nhập nội dung chi tiết bằng Markdown (tiêu đề, bảng, gạch đầu dòng, code block)..."
          />
        </section>

        <section className="vc-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, maxWidth: '100%' }}>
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
              Commit tham khảo theo App ({commits.length})
            </h2>
            <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '2px' }}>
              {actualApp ? `Commit theo ứng dụng ${actualApp}; chưa chứng minh liên kết Release Note hay kết quả kiểm thử.` : 'Chọn đúng ứng dụng thuộc phạm vi ghi chú để xem commit; không tự lấy toàn hệ sinh thái.'}
            </div>
          </div>
          {commitFilterApp ? (
            <button type="button" className="vc-btn" onClick={() => setCommitFilterApp('')}>
              Bỏ lọc ({commitFilterApp})
            </button>
          ) : null}
        </div>

        <div className="vc-table-wrap" data-no-row-detail="true">
          <table className="vc-table" role="table" data-dhx-table="cards" data-no-row-detail="true" aria-label="SHA · Ứng dụng">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">SHA</th>
                <th scope="col" role="columnheader">Ứng dụng</th>
                <th scope="col" role="columnheader">Nội dung Commit</th>
                <th scope="col" role="columnheader">Tác giả</th>
                <th scope="col" role="columnheader">Thời điểm</th>
                <th scope="col" role="columnheader">Trích dẫn</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {commits.map((c, idx) => (
                <tr key={c.sha || c.shortSha || idx} data-dhx-record="true" role="row">
                  <td className="vc-cell-nowrap" data-label={"SHA"} data-dhx-first="true" role="cell"><span className="dh-sha">{c.shortSha || String(c.sha || '').slice(0, 7)}</span></td>
                  <td className="vc-cell-nowrap" data-label={"Ứng dụng"} role="cell"><span className="dh-badge dh-badge-blue">{c.app || c.appName}</span></td>
                  <td data-label={"Nội dung Commit"} role="cell">{c.subject || c.message}</td>
                  <td className="vc-cell-nowrap" data-label={"Tác giả"} role="cell">{c.author}</td>
                  <td className="vc-cell-nowrap" style={{ fontSize: '12px', color: '#64748b' }} data-label={"Thời điểm"} role="cell">
                    {c.dateIso ? String(c.dateIso).slice(0, 16).replace('T', ' ') : (c.committedAt || c.date || '—')}
                  </td>
                  <td className="vc-cell-nowrap" data-label={"Trích dẫn"} data-dhx-action="true" role="cell">
                    <button disabled={!isNew}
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
                <tr role="row">
                  <td colSpan="6" style={{ textAlign: 'center', padding: '18px', color: '#64748b' }} role="cell">
                    {commitsLoading ? 'Đang tải đúng ứng dụng...' : commitsRead.error ? 'Chưa xác minh được danh sách commit.' : actualApp ? 'Không có commit phù hợp bộ lọc hiện tại.' : 'Chọn đúng App thuộc phạm vi để xem commit.'}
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
