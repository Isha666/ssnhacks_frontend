import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const event = process.env.GITHUB_EVENT_NAME;
let range;
if (event === 'pull_request') {
  const base = process.env.CI_BASE_SHA;
  const head = process.env.CI_HEAD_SHA;
  range = `${base}..${head}`;
} else {
  const before = process.env.CI_BEFORE_SHA;
  const head = process.env.CI_HEAD_SHA || 'HEAD';
  range = before && !/^0+$/.test(before) ? `${before}..${head}` : `origin/main..${head}`;
}
const subjects = git('log', '--no-merges', '--format=%s', range).split('\n').filter(Boolean);
const invalid = subjects.filter(subject => !/^(feat|fix|remove):\s+\S/.test(subject));
if (invalid.length) {
  console.error('Use feat:, fix:, or remove: followed by a description.');
  for (const subject of invalid) console.error(`  ${subject}`);
  process.exitCode = 1;
} else {
  console.log(`Checked ${subjects.length} commit subject(s).`);
}
