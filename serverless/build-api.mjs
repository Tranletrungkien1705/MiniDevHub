import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const snapDir = path.join(rootDir, 'Data', 'Snapshots');

const docs = JSON.parse(fs.readFileSync(path.join(snapDir, 'docs-catalog.json'), 'utf8'));
const git = JSON.parse(fs.readFileSync(path.join(snapDir, 'git-history.json'), 'utf8'));
const platform = JSON.parse(fs.readFileSync(path.join(snapDir, 'platform-changelog.json'), 'utf8'));
const bodies = {};
for (const item of docs.items || []) {
  const full = path.join(snapDir, String(item.fileName || '').replace(/\//g, path.sep));
  if (fs.existsSync(full)) bodies[item.slug] = fs.readFileSync(full, 'utf8');
}
fs.writeFileSync(path.join(__dirname, 'generated-snapshots.json'), JSON.stringify({ docs, git, platform, bodies }));

let esbuild;
try {
  esbuild = createRequire(path.join(rootDir, 'clientapp', 'package.json'))('esbuild');
} catch {
  esbuild = createRequire(path.join(path.resolve(rootDir, '..', 'MiniSSO'), 'clientapp', 'package.json'))('esbuild');
}
const outFile = path.join(rootDir, 'api', 'devhub-hot.mjs');
fs.mkdirSync(path.dirname(outFile), { recursive: true });

await esbuild.build({
  entryPoints: [path.join(__dirname, 'devhub-hot.mjs')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  minify: true,
});

console.log(`[BUILT] ${outFile} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);
