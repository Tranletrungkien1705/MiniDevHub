import '../styles/dhx-workbench-v2.css'
import React, { useEffect, useMemo, useState } from 'react';
import { useVinaPageExport } from '../vinacore-ui/index.js';
import { downloadExportFile } from '../utils/exportDownload.js';
import { VinaScene } from '../scene/VinaScene.jsx';
import './overview.css';

const nf = new Intl.NumberFormat('vi-VN');
const day = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
const STANDARDS = [
  ['withPdfSharpCore', 'Xuất PDF chuẩn'],
  ['pureReactClean', 'Giao diện React'],
  ['withMobile', 'Dùng được trên điện thoại'],
  ['withCopilot', 'Có trợ lý AI'],
  ['withConsent', 'Xin đồng ý theo Nghị định 13']
];
const SOURCES = { overview: '/api/overview', drafts: '/api/release-notes?status=Draft&pageSize=1', releases: '/api/release-notes?pageSize=5' };
const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));

export function OverviewPage({ onNavigate, onToast }) {
  const [state, setState] = useState({ data: {}, failed: {} });
  const load = (key) => getJson(SOURCES[key])
    .then((r) => setState((s) => ({ data: { ...s.data, [key]: r }, failed: { ...s.failed, [key]: false } })))
    .catch(() => setState((s) => ({ ...s, failed: { ...s.failed, [key]: true } })));
  useEffect(() => { Object.keys(SOURCES).forEach(load); }, []);

  useVinaPageExport(
    {
      title: 'Tổng quan phát triển',
      excelLabel: 'Xuất Excel (.xlsx)',
      pdfLabel: 'In / Tải PDF',
      onExportExcel: () => downloadExportFile('/api/v1/export/overview.xlsx', 'MiniDevHub-TongQuan.xlsx', onToast),
      onExportPdf: () => downloadExportFile('/api/v1/export/overview.pdf', 'MiniDevHub-TongQuan.pdf', onToast)
    },
    [onToast]
  );

  // Mỗi khối tự chờ và tự báo lỗi.
  const block = (key, height, view) => (state.failed[key]
    ? <p className="cb-failed" role="alert">Không tải được phần này. <button type="button" onClick={() => load(key)}>Thử lại</button></p>
    : state.data[key] ? view(state.data[key]) : <div className="cb-skel" style={{ height }} role="status" aria-label="Đang tải" />);

  const { overview, drafts } = state.data;
  const towers = useMemo(() => (overview?.topActiveApps || []).slice(0, 8), [overview]);
  const scene = useMemo(() => ({ rows: towers.map((a) => ({ value: a.filesChanged })) }), [towers]);
  const days = overview?.commitsByDay || [];
  const peak = Math.max(1, ...days.map((d) => d.commits));
  const age = overview?.generatedAtUtc ? Math.floor((Date.now() - new Date(overview.generatedAtUtc)) / 864e5) : 0;
  const missing = overview ? STANDARDS.map(([k, label]) => ({ label, n: overview.totalApps - (overview.matrixSummary?.[k] ?? 0) })).filter((x) => x.n > 0) : [];
  const todos = [
    drafts?.total > 0 && { n: drafts.total, text: 'bản phát hành còn là bản nháp', to: '/release-notes' },
    ...missing.map((x) => ({ n: x.n, text: `ứng dụng chưa đạt: ${x.label}`, to: '/platform-lib' })),
    age > 7 && { n: age, text: 'ngày chưa cập nhật số liệu mã nguồn', to: '/git-history' }
  ].filter(Boolean);

  return (
    <div className="cb" data-dash="bang-dieu-khien" data-dhx-surface="overview">
      <section className="cb-top">
        <div className="cb-panel">
          {block('overview', 170, (o) => (
            <h1><span>Thay đổi mã nguồn tuần gần nhất</span><b>{nf.format(o.recentCommits)}</b><small>Từ {day(o.recentFrom)} đến {day(o.recentTo)}, trong {nf.format(o.totalReposWithGit)} kho mã</small></h1>
          ))}
          <div className="cb-todo">
            <h2>Cần làm</h2>
            {block('overview', 90, () => todos.length === 0 ? <p>Không có việc nào đang chờ.</p> : (
              <ul>{todos.map((t) => <li key={t.text}><button type="button" onClick={() => onNavigate(t.to)}><b>{nf.format(t.n)}</b><span>{t.text}</span></button></li>)}</ul>
            ))}
          </div>
          <button type="button" className="cb-go" onClick={() => onNavigate('/release-notes/new')}>Ghi bản phát hành</button>
          {towers.length > 0 && <div className="cb-most"><h2>Đổi nhiều nhất</h2><ol>{towers.slice(0, 3).map((a) => <li key={a.app}><span>{a.app}</span><b>{nf.format(a.filesChanged)} tệp</b></li>)}</ol></div>}
        </div>
        <VinaScene
          className="cb-scene"
          label="Bo mạch thành phố ban đêm, mỗi tòa tháp là một ứng dụng đang được sửa"
          load={() => import('../scene/circuit.js')}
          data={scene}
          items={towers.map((a) => ({ label: a.app, note: `${nf.format(a.filesChanged)} tệp đã sửa, ${nf.format(a.commits)} lần ghi` }))}
          onPick={(i) => towers[i] && onNavigate(`/docs/blueprint-${towers[i].app.toLowerCase()}`)}
        />
      </section>

      <section className="cb-days">
        <h2>Nhịp thay đổi, 14 ngày có hoạt động</h2>
        {block('overview', 130, () => days.length === 0 ? <p>Chưa có thay đổi nào.</p> : (
          <ol>{days.map((d) => <li key={d.date} title={`${d.commits} lần ghi, ${d.filesChanged} tệp`}><b>{nf.format(d.commits)}</b><i style={{ height: `${Math.max(2, (d.commits / peak) * 84)}px` }} /><span>{day(d.date)}</span></li>)}</ol>
        ))}
      </section>

      <section className="cb-below">
        <div>
          <h2>Thay đổi mới nhất</h2>
          {block('overview', 320, (o) => (
            <ul className="cb-log">{(o.topRecentCommits || []).slice(0, 9).map((c) => <li key={c.id}><time>{day(c.dateIso)} {c.dateIso?.slice(11, 16)}</time><strong>{c.app}</strong><span title={c.subject}>{c.subject}</span></li>)}</ul>
          ))}
          <button type="button" className="cb-link" onClick={() => onNavigate('/git-history')}>Xem lịch sử mã nguồn</button>
        </div>
        <div>
          <h2>Đạt chuẩn chung</h2>
          {block('overview', 200, (o) => (
            <ul className="cb-std">{STANDARDS.map(([k, label]) => { const n = o.matrixSummary?.[k] ?? 0; return <li key={k} style={{ '--w': n / Math.max(1, o.totalApps) }}><span>{label}</span><b>{n}/{o.totalApps}</b><i /></li>; })}</ul>
          ))}
          <h2 className="cb-second">Bản phát hành gần đây</h2>
          {block('releases', 160, (r) => r.items.length === 0 ? <p>Chưa có bản phát hành nào.</p> : (
            <ul className="cb-rel">{r.items.map((x) => <li key={x.id}><button type="button" onClick={() => onNavigate(`/release-notes/${encodeURIComponent(x.id)}`)}>{x.title}</button></li>)}</ul>
          ))}
        </div>
      </section>
    </div>
  );
}
