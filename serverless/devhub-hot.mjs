import { createHotEdgeAppHandler, sendJson } from '../../_platform/vercel-edge/hotEdgeKit.mjs';
import SNAPSHOTS from './generated-snapshots.json' with { type: 'json' };

function normVi(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function buildOverview() {
  const { docs, git, platform } = SNAPSHOTS;
  const summary = platform.matrixSummary || {};
  const totalApps = Math.max(1, summary.totalApps || 40);
  const byDay = new Map();
  for (const c of git.commits || []) {
    const day = String(c.dateIso || '').slice(0, 10);
    if (day.length < 10) continue;
    const prev = byDay.get(day) || { date: day, commits: 0, filesChanged: 0 };
    prev.commits += 1;
    prev.filesChanged += Number(c.filesChanged || 0);
    byDay.set(day, prev);
  }
  const commitsByDay = Array.from(byDay.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 14)
    .sort((a, b) => a.date.localeCompare(b.date));

  const byApp = new Map();
  for (const c of git.commits || []) {
    const prev = byApp.get(c.app) || { app: c.app, commits: 0, lastSha: c.shortSha, latestSha: c.shortSha, lastDateIso: c.dateIso, latestDate: c.dateIso };
    prev.commits += 1;
    if (String(c.dateIso || '') > String(prev.lastDateIso || '')) {
      prev.lastSha = c.shortSha;
      prev.latestSha = c.shortSha;
      prev.lastDateIso = c.dateIso;
      prev.latestDate = c.dateIso;
    }
    byApp.set(c.app, prev);
  }
  const topActiveApps = Array.from(byApp.values())
    .sort((a, b) => b.commits - a.commits || String(a.app).localeCompare(String(b.app)))
    .slice(0, 10);

  return {
    generatedAtUtc: platform.generatedAtUtc,
    totalApps: summary.totalApps || 40,
    totalReposWithGit: git.repoCount || 40,
    totalCommits: git.totalCommits || (git.commits || []).length,
    totalDocs: docs.totalDocs || (docs.items || []).length,
    coreDocCount: docs.coreDocCount || 0,
    blueprintCount: docs.blueprintCount || 0,
    coreVersion: platform.platformVersion,
    uiKitVersion: platform.uiKitVersion,
    dotnetTarget: platform.dotnetTarget,
    reactVersion: platform.reactVersion,
    viteVersion: platform.viteVersion,
    coreFileCount: platform.coreFileCount,
    uiKitFileCount: platform.uiKitFileCount,
    pdfSharpCoveragePct: Math.round(((summary.withPdfSharpCore || 0) * 1000) / totalApps) / 10,
    mobileCoveragePct: Math.round(((summary.withMobile || 0) * 1000) / totalApps) / 10,
    copilotCoveragePct: Math.round(((summary.withCopilot || 0) * 1000) / totalApps) / 10,
    consentCoveragePct: Math.round(((summary.withConsent || 0) * 1000) / totalApps) / 10,
    pureReactCoveragePct: Math.round(((summary.pureReactClean || 0) * 1000) / totalApps) / 10,
    matrixSummary: summary,
    commitsByDay,
    commitsByWave: git.waves || [],
    topRecentCommits: (git.commits || []).slice(0, 12),
    topActiveApps,
  };
}

function searchDocs({ category, q, page = 1, pageSize = 15 }) {
  const { docs, bodies } = SNAPSHOTS;
  const cleanCat = String(category || '').trim();
  const cleanQ = String(q || '').trim();
  const normQ = normVi(cleanQ);

  let pool = docs.items || [];
  if (cleanCat && cleanCat.toLowerCase() !== 'all') {
    pool = pool.filter((d) => String(d.category || '').toLowerCase() === cleanCat.toLowerCase());
  }

  const scored = [];
  for (const d of pool) {
    const body = bodies[d.slug] || '';
    if (!cleanQ) {
      scored.push({ ...d, snippet: null, matchScore: 0 });
      continue;
    }
    let score = 0;
    const ql = cleanQ.toLowerCase();
    if (String(d.title || '').toLowerCase().includes(ql) || normVi(d.title).includes(normQ)) score += 20;
    if (String(d.appName || '').toLowerCase().includes(ql)) score += 15;
    if (String(d.summary || '').toLowerCase().includes(ql) || normVi(d.summary).includes(normQ)) score += 10;
    if ((d.tags || []).some((t) => String(t).toLowerCase().includes(ql))) score += 8;
    if ((d.headings || []).some((h) => String(h.text || '').toLowerCase().includes(ql) || normVi(h.text).includes(normQ))) score += 6;
    let snippet = null;
    const idx = body.toLowerCase().indexOf(ql);
    if (idx >= 0) {
      score += 12;
      const start = Math.max(0, idx - 60);
      snippet = body.slice(start, Math.min(body.length, idx + cleanQ.length + 120)).replace(/\s+/g, ' ').trim();
    } else if (normQ && normVi(body).includes(normQ)) {
      score += 8;
      snippet = d.summary;
    }
    if (score > 0) scored.push({ ...d, snippet: snippet || d.summary, matchScore: score });
  }

  scored.sort((a, b) => {
    if (!cleanQ) {
      const ca = a.docType === 'core' ? 0 : 1;
      const cb = b.docType === 'core' ? 0 : 1;
      return ca - cb || String(a.title).localeCompare(String(b.title));
    }
    return b.matchScore - a.matchScore || String(a.title).localeCompare(String(b.title));
  });

  const safeSize = Math.max(1, Math.min(100, Number(pageSize) || 15));
  const total = scored.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
  const items = scored.slice((safePage - 1) * safeSize, safePage * safeSize);

  return {
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages,
    coreDocCount: docs.coreDocCount || 0,
    blueprintCount: docs.blueprintCount || 0,
    categories: docs.categories || [],
    items,
  };
}

function queryGit({ appName, wave, from, to, q, page = 1, pageSize = 20 }) {
  const { git } = SNAPSHOTS;
  let items = git.commits || [];
  if (appName && String(appName).toLowerCase() !== 'all') {
    const al = String(appName).toLowerCase();
    items = items.filter((c) => String(c.app || '').toLowerCase() === al);
  }
  if (wave && String(wave).toLowerCase() !== 'all') {
    const wl = String(wave).toLowerCase();
    items = items.filter((c) => String(c.wave || '').toLowerCase() === wl);
  }
  if (from) items = items.filter((c) => String(c.dateIso || '').slice(0, 10) >= String(from));
  if (to) items = items.filter((c) => String(c.dateIso || '').slice(0, 10) <= String(to));
  if (q && String(q).trim()) {
    const ql = String(q).trim().toLowerCase();
    const nq = normVi(ql);
    items = items.filter((c) =>
      `${c.subject} ${c.app} ${c.shortSha} ${c.author}`.toLowerCase().includes(ql) ||
      normVi(c.subject).includes(nq)
    );
  }
  const safeSize = Math.max(1, Math.min(100, Number(pageSize) || 20));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
  return {
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages,
    repoCount: git.repoCount || 40,
    apps: git.apps || [],
    waves: git.waves || [],
    items: items.slice((safePage - 1) * safeSize, safePage * safeSize),
  };
}

function queryPlatform({ group, gap, q }) {
  const { platform } = SNAPSHOTS;
  const cleanQ = String(q || '').trim().toLowerCase();
  const cleanGroup = String(group || '').trim().toLowerCase();
  const cleanGap = String(gap || '').trim().toLowerCase();

  let coreFiles = platform.coreFiles || [];
  let uiKitFiles = platform.uiKitFiles || [];
  if (cleanGroup && cleanGroup !== 'all') {
    coreFiles = coreFiles.filter((f) => String(f.group || '').toLowerCase() === cleanGroup);
    uiKitFiles = uiKitFiles.filter((f) => String(f.group || '').toLowerCase() === cleanGroup);
  }
  if (cleanQ) {
    coreFiles = coreFiles.filter((f) => `${f.relativePath} ${f.purpose}`.toLowerCase().includes(cleanQ));
    uiKitFiles = uiKitFiles.filter((f) => `${f.relativePath} ${f.purpose}`.toLowerCase().includes(cleanQ));
  }
  let apps = platform.ecosystemMatrix || [];
  if (cleanGap === 'gap') apps = apps.filter((a) => !a.fullyStandardized);
  else if (cleanGap === 'standard') apps = apps.filter((a) => Boolean(a.fullyStandardized));
  if (cleanQ) apps = apps.filter((a) => `${a.app} ${a.stack}`.toLowerCase().includes(cleanQ));

  return {
    generatedAtUtc: platform.generatedAtUtc,
    platformVersion: platform.platformVersion,
    uiKitVersion: platform.uiKitVersion,
    dotnetTarget: platform.dotnetTarget,
    reactVersion: platform.reactVersion,
    viteVersion: platform.viteVersion,
    matrixSummary: platform.matrixSummary,
    coreFiles,
    uiKitFiles,
    waves: platform.waves || [],
    ecosystemMatrix: apps,
  };
}

export const createDevHubHandler = createHotEdgeAppHandler({
  appCode: 'minidevhub',
  renderOrigin: 'https://minidevhub-pxrc.onrender.com',
  cachePaths: [{ test: /^\/api\/release-notes/, ttlSec: 30 }],
  evictKeys: ['minidevhub:get:/api/release-notes'],
  customHandler({ req, res, pathname, query }) {
    if (req.method !== 'GET') return false;
    if (pathname === '/api/overview') {
      sendJson(res, 200, buildOverview(), { 'X-VinaCore-Cache': 'VERCEL-SNAPSHOT' });
      return true;
    }
    if (pathname === '/api/docs') {
      sendJson(res, 200, searchDocs(query), { 'X-VinaCore-Cache': 'VERCEL-SNAPSHOT' });
      return true;
    }
    if (pathname.startsWith('/api/docs/')) {
      const slug = decodeURIComponent(pathname.slice('/api/docs/'.length));
      const item = (SNAPSHOTS.docs.items || []).find((d) => String(d.slug).toLowerCase() === slug.toLowerCase());
      if (!item) {
        sendJson(res, 404, { error: 'Không tìm thấy tài liệu.' });
        return true;
      }
      const related = (SNAPSHOTS.docs.items || [])
        .filter((d) => d.slug !== item.slug && (d.category === item.category || d.appName === item.appName))
        .slice(0, 6);
      sendJson(res, 200, { meta: item, markdown: SNAPSHOTS.bodies[item.slug] || '', related }, { 'X-VinaCore-Cache': 'VERCEL-SNAPSHOT' });
      return true;
    }
    if (pathname === '/api/git-history') {
      sendJson(res, 200, queryGit(query), { 'X-VinaCore-Cache': 'VERCEL-SNAPSHOT' });
      return true;
    }
    if (pathname === '/api/platform') {
      sendJson(res, 200, queryPlatform(query), { 'X-VinaCore-Cache': 'VERCEL-SNAPSHOT' });
      return true;
    }
    return false;
  },
});

export default createDevHubHandler();
