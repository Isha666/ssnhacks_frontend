import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/**
 * Commit subjects must strictly follow the repository `feat:` / `fix:` format:
 *   feat: <summary>
 *   fix: <summary>
 * Optional lowercase scope is allowed: feat(ci): <summary>, fix(hero): <summary>.
 */
export const COMMIT_SUBJECT_PATTERN = /^(feat|fix)(\([a-z0-9][a-z0-9._/-]*\))?: [^\s].*$/;

const AUTOMATED_MERGE_PATTERN = /^Merge (?:pull request #\d+|branch '[^']+'|remote-tracking branch )/;
const ZERO_SHA = '0000000000000000000000000000000000000000';

export function isValidCommitSubject(subject) {
  if (typeof subject !== 'string') return false;
  const trimmed = subject.trim();
  if (!trimmed || trimmed.length > 120) return false;
  return COMMIT_SUBJECT_PATTERN.test(trimmed);
}

export function isAutomatedMergeCommit(subject) {
  return typeof subject === 'string' && AUTOMATED_MERGE_PATTERN.test(subject.trim());
}

export function validateCommitList(commits) {
  const errors = [];
  for (const commit of commits) {
    if (isAutomatedMergeCommit(commit.subject)) continue;
    if (!isValidCommitSubject(commit.subject)) {
      errors.push({
        sha: commit.sha,
        subject: commit.subject,
      });
    }
  }
  return errors;
}

function tryGit(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}

function resolveCommitRange(argv) {
  let base = process.env.COMMIT_BASE_SHA || '';
  let head = process.env.COMMIT_HEAD_SHA || '';

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base' && argv[i + 1]) base = argv[++i];
    else if (argv[i] === '--head' && argv[i + 1]) head = argv[++i];
  }

  if (base === ZERO_SHA) base = '';
  if (!head) head = 'HEAD';

  if (base && tryGit(['cat-file', '-t', base]) === 'commit') {
    return `${base}..${head}`;
  }

  for (const candidate of ['origin/main', 'main']) {
    const mergeBase = tryGit(['merge-base', candidate, head]);
    if (mergeBase) {
      const range = `${mergeBase}..${head}`;
      if (tryGit(['rev-list', '--count', range]) !== '0') {
        return range;
      }
    }
  }

  // Fallback for single-commit or initial-push validation on a branch without main base
  return '-n 1 ' + head;
}

function readCommits(rangeSpec) {
  const args = rangeSpec.startsWith('-n ')
    ? ['log', '-n', '1', rangeSpec.slice(5), '--format=%H%x09%s']
    : ['log', rangeSpec, '--format=%H%x09%s'];
  const raw = tryGit(args);
  if (!raw) return [];
  return raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const tab = line.indexOf('\t');
      return {
        sha: line.slice(0, tab),
        subject: line.slice(tab + 1),
      };
    });
}

function main() {
  const prTitle = (process.env.PR_TITLE || '').trim();
  if (prTitle && !isValidCommitSubject(prTitle)) {
    console.error(
      `Invalid pull request title: "${prTitle}"\n` +
        'PR titles must match "feat: <summary>" or "fix: <summary>" (optional scope allowed).',
    );
    process.exit(1);
  }

  const rangeSpec = resolveCommitRange(process.argv.slice(2));
  const commits = readCommits(rangeSpec);

  if (commits.length === 0) {
    console.log(`No commits found in range (${rangeSpec}); skipping.`);
    return;
  }

  const invalid = validateCommitList(commits);
  if (invalid.length > 0) {
    console.error(
      `Commit message check failed (${invalid.length} of ${commits.length} commits in ${rangeSpec}):`,
    );
    for (const item of invalid) {
      console.error(`  ✗ ${item.sha.slice(0, 7)}  ${item.subject}`);
    }
    console.error(
      '\nAll commits must start with "feat:" or "fix:" (optional lowercase scope, e.g. "feat(ui): ...").',
    );
    process.exit(1);
  }

  console.log(
    `Commit format check passed (${commits.length} commit${commits.length === 1 ? '' : 's'} verified in ${rangeSpec}).`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
