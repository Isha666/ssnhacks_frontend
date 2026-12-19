import { appendFileSync, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

export const BUNDLE_BUDGETS = {
  eagerEntryJsGzipBytes: 85 * 1024,
  eagerTotalJsGzipBytes: 170 * 1024,
  eagerCssGzipBytes: 30 * 1024,
  eagerTotalGzipBytes: 200 * 1024,
  spatialRuntimeGzipBytes: 290 * 1024,
  lazyPropChunkMaxGzipBytes: 15 * 1024,
  nonBrochureRawDistBytes: 2.2 * 1024 * 1024,
  brochurePdfRawBytes: 6 * 1024 * 1024,
};

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} kB`;
}

function collectAllFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) collectAllFiles(full, out);
    else out.push({ path: full, size: st.size });
  }
  return out;
}

if (!existsSync(path.join(DIST_DIR, 'index.html')) || !existsSync(ASSETS_DIR)) {
  console.error('Missing dist/ build output. Run "pnpm build" before checking bundle budgets.');
  process.exit(1);
}

const indexHtml = readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
const assetFiles = readdirSync(ASSETS_DIR);

const eagerRefs = new Set();
for (const match of indexHtml.matchAll(/(?:src|href)=["']\/?assets\/([^"']+)["']/g)) {
  eagerRefs.add(match[1]);
}

const measured = assetFiles.map((fileName) => {
  const fullPath = path.join(ASSETS_DIR, fileName);
  const buf = readFileSync(fullPath);
  const gz = gzipSync(buf, { level: 9 }).length;
  return {
    fileName,
    rawBytes: buf.length,
    gzipBytes: gz,
    isEager: eagerRefs.has(fileName),
  };
});

const failures = [];

// Verify 3D runtime is NOT preloaded or imported eagerly in dist/index.html
const eagerSpatial = measured.filter((m) => m.isEager && m.fileName.startsWith('spatial-runtime-'));
if (eagerSpatial.length > 0) {
  failures.push(
    `3D chunk "${eagerSpatial[0].fileName}" is referenced eagerly in dist/index.html; it must remain lazy-loaded.`,
  );
}

const eagerJs = measured.filter((m) => m.isEager && m.fileName.endsWith('.js'));
const eagerCss = measured.filter((m) => m.isEager && m.fileName.endsWith('.css'));
const entryJs = eagerJs.find((m) => m.fileName.startsWith('index-'));
const spatialRuntime = measured.find((m) => m.fileName.startsWith('spatial-runtime-'));
const lazyPropChunks = measured.filter((m) => /Prop-[^.]+\.js$/.test(m.fileName));

const eagerTotalJsGzip = eagerJs.reduce((sum, item) => sum + item.gzipBytes, 0);
const eagerTotalCssGzip = eagerCss.reduce((sum, item) => sum + item.gzipBytes, 0);
const eagerTotalGzip = eagerTotalJsGzip + eagerTotalCssGzip;

if (!entryJs) {
  failures.push('Could not locate eager index-*.js entry chunk referenced by dist/index.html.');
} else if (entryJs.gzipBytes > BUNDLE_BUDGETS.eagerEntryJsGzipBytes) {
  failures.push(
    `Entry JS gzip ${formatKb(entryJs.gzipBytes)} exceeds budget ${formatKb(BUNDLE_BUDGETS.eagerEntryJsGzipBytes)}.`,
  );
}

if (eagerTotalJsGzip > BUNDLE_BUDGETS.eagerTotalJsGzipBytes) {
  failures.push(
    `Eager JS gzip total ${formatKb(eagerTotalJsGzip)} exceeds budget ${formatKb(BUNDLE_BUDGETS.eagerTotalJsGzipBytes)}.`,
  );
}

if (eagerTotalCssGzip > BUNDLE_BUDGETS.eagerCssGzipBytes) {
  failures.push(
    `Eager CSS gzip total ${formatKb(eagerTotalCssGzip)} exceeds budget ${formatKb(BUNDLE_BUDGETS.eagerCssGzipBytes)}.`,
  );
}

if (eagerTotalGzip > BUNDLE_BUDGETS.eagerTotalGzipBytes) {
  failures.push(
    `Combined eager JS+CSS gzip ${formatKb(eagerTotalGzip)} exceeds budget ${formatKb(BUNDLE_BUDGETS.eagerTotalGzipBytes)}.`,
  );
}

if (spatialRuntime && spatialRuntime.gzipBytes > BUNDLE_BUDGETS.spatialRuntimeGzipBytes) {
  failures.push(
    `Lazy spatial-runtime chunk gzip ${formatKb(spatialRuntime.gzipBytes)} exceeds budget ${formatKb(BUNDLE_BUDGETS.spatialRuntimeGzipBytes)}.`,
  );
}

for (const propChunk of lazyPropChunks) {
  if (propChunk.gzipBytes > BUNDLE_BUDGETS.lazyPropChunkMaxGzipBytes) {
    failures.push(
      `Lazy chunk ${propChunk.fileName} gzip ${formatKb(propChunk.gzipBytes)} exceeds budget ${formatKb(BUNDLE_BUDGETS.lazyPropChunkMaxGzipBytes)}.`,
    );
  }
}

const allDistFiles = collectAllFiles(DIST_DIR);
let nonBrochureRawBytes = 0;
let brochureBytes = 0;
for (const file of allDistFiles) {
  if (file.path.endsWith('.pdf')) brochureBytes += file.size;
  else nonBrochureRawBytes += file.size;
}

if (nonBrochureRawBytes > BUNDLE_BUDGETS.nonBrochureRawDistBytes) {
  failures.push(
    `Total dist/ asset payload excluding brochure PDF (${formatKb(nonBrochureRawBytes)}) exceeds budget ${formatKb(BUNDLE_BUDGETS.nonBrochureRawDistBytes)}.`,
  );
}

if (brochureBytes > BUNDLE_BUDGETS.brochurePdfRawBytes) {
  failures.push(
    `PDF payload (${formatKb(brochureBytes)}) exceeds budget ${formatKb(BUNDLE_BUDGETS.brochurePdfRawBytes)}.`,
  );
}

const rows = [
  ['Entry JS (gzip)', formatKb(entryJs?.gzipBytes || 0), formatKb(BUNDLE_BUDGETS.eagerEntryJsGzipBytes)],
  ['All Eager JS (gzip)', formatKb(eagerTotalJsGzip), formatKb(BUNDLE_BUDGETS.eagerTotalJsGzipBytes)],
  ['Eager CSS (gzip)', formatKb(eagerTotalCssGzip), formatKb(BUNDLE_BUDGETS.eagerCssGzipBytes)],
  ['Initial JS+CSS Total (gzip)', formatKb(eagerTotalGzip), formatKb(BUNDLE_BUDGETS.eagerTotalGzipBytes)],
  ['Lazy Spatial 3D Runtime (gzip)', formatKb(spatialRuntime?.gzipBytes || 0), formatKb(BUNDLE_BUDGETS.spatialRuntimeGzipBytes)],
  ['Dist Non-PDF Raw Size', formatKb(nonBrochureRawBytes), formatKb(BUNDLE_BUDGETS.nonBrochureRawDistBytes)],
];

console.log('Bundle Performance Budgets:');
for (const [label, actual, limit] of rows) {
  console.log(`  • ${label.padEnd(30)} ${actual.padStart(10)} / ${limit}`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [
    '### Bundle & Asset Budgets',
    '',
    '| Metric | Actual | Threshold |',
    '| --- | ---: | ---: |',
    ...rows.map(([label, actual, limit]) => `| ${label} | ${actual} | ${limit} |`),
    '',
  ].join('\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
}

if (failures.length > 0) {
  console.error('\nBundle budget check failed:');
  for (const msg of failures) console.error(`  ✗ ${msg}`);
  process.exit(1);
}

console.log('\nBundle budget check passed.');
