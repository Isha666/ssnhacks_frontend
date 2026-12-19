import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const REQUIRED_FILES = [
  '.github/workflows/ci.yml',
  '.gitignore',
  'docs/CI-PIPELINE.md',
  'eslint.config.js',
  'package.json',
  'playwright.config.ts',
  'pnpm-lock.yaml',
  'scripts/check-bundle-budget.mjs',
  'scripts/check-commit-messages.mjs',
  'scripts/check-repository.mjs',
  'src/App.tsx',
  'src/main.tsx',
  'tsconfig.json',
  'vite.config.ts',
  'vitest.config.ts',
];

const FORBIDDEN_TRACKED_PREFIXES = ['dist/', 'node_modules/', 'playwright-report/', 'test-results/'];
const FORBIDDEN_TRACKED_FILES = new Set(['.env', '.env.local', '.env.production']);
const EXPECTED_SCRIPTS = [
  'build',
  'check:bundle',
  'check:commits',
  'check:repo',
  'lint',
  'preview',
  'test',
  'test:ui',
  'typecheck',
];

const failures = [];

function fail(message) {
  failures.push(message);
}

for (const relPath of REQUIRED_FILES) {
  if (!existsSync(path.join(ROOT, relPath))) {
    fail(`Missing required repository file: ${relPath}`);
  }
}

try {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  if (!String(pkg.packageManager || '').startsWith('pnpm@10.')) {
    fail(`packageManager must pin pnpm@10.x (got "${pkg.packageManager || ''}")`);
  }
  if (!String(pkg.engines?.node || '').includes('24')) {
    fail(`engines.node must declare Node 24 compatibility (got "${pkg.engines?.node || ''}")`);
  }
  for (const scriptName of EXPECTED_SCRIPTS) {
    if (!pkg.scripts?.[scriptName]) {
      fail(`Missing npm script "${scriptName}" in package.json`);
    }
  }
} catch (error) {
  fail(`Invalid package.json: ${error instanceof Error ? error.message : String(error)}`);
}

for (const jsonRel of ['tsconfig.json', 'src/scene/prizeGlyphs.json']) {
  const jsonAbs = path.join(ROOT, jsonRel);
  if (existsSync(jsonAbs)) {
    try {
      JSON.parse(readFileSync(jsonAbs, 'utf8'));
    } catch (error) {
      fail(`Invalid JSON in ${jsonRel}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

try {
  const trackedRaw = execFileSync('git', ['ls-files'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const file of trackedRaw.split('\n').filter(Boolean)) {
    if (FORBIDDEN_TRACKED_FILES.has(path.basename(file))) {
      fail(`Forbidden secret/environment file tracked in git: ${file}`);
    }
    if (FORBIDDEN_TRACKED_PREFIXES.some((prefix) => file.startsWith(prefix))) {
      fail(`Build or generated directory file tracked in git: ${file}`);
    }
  }
} catch (error) {
  fail(`Unable to inspect tracked git files: ${error instanceof Error ? error.message : String(error)}`);
}

function collectMarkdownFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue;
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) collectMarkdownFiles(full, out);
    else if (entry.endsWith('.md')) out.push(full);
  }
  return out;
}

const mdFiles = [
  ...readdirSync(ROOT)
    .filter((name) => name.endsWith('.md'))
    .map((name) => path.join(ROOT, name)),
  ...collectMarkdownFiles(path.join(ROOT, 'docs')),
];

for (const mdFile of mdFiles) {
  const content = readFileSync(mdFile, 'utf8');
  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
  for (const match of content.matchAll(linkRe)) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('#') ||
      /^(https?:|mailto:|tel:)/i.test(rawTarget)
    ) {
      continue;
    }
    const cleanTarget = rawTarget.split('#')[0].split('?')[0];
    if (!cleanTarget) continue;
    const resolved = path.resolve(path.dirname(mdFile), cleanTarget);
    if (!existsSync(resolved)) {
      fail(`Broken local Markdown link "${rawTarget}" in ${path.relative(ROOT, mdFile)}`);
    }
  }
}

if (failures.length > 0) {
  console.error('Repository hygiene check failed:');
  for (const msg of failures) console.error(`  ✗ ${msg}`);
  process.exit(1);
}

console.log(`Repository hygiene check passed (${REQUIRED_FILES.length} required files, clean git index).`);
