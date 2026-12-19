import { describe, expect, it } from 'vitest';
import {
  isAutomatedMergeCommit,
  isValidCommitSubject,
  validateCommitList,
} from '../scripts/check-commit-messages.mjs';

describe('commit format policy (feat / fix only)', () => {
  it('accepts standard feat: and fix: commit subjects', () => {
    expect(isValidCommitSubject('feat: add full CI pipeline with perf budgets')).toBe(true);
    expect(isValidCommitSubject('fix: prevent horizontal overflow in timeline section')).toBe(true);
    expect(isValidCommitSubject('feat(ci): enforce axe accessibility gate')).toBe(true);
    expect(isValidCommitSubject('fix(about/hero): align mobile scroll trigger offset')).toBe(true);
  });

  it('rejects non feat/fix prefixes and malformed subjects', () => {
    expect(isValidCommitSubject('chore: update dependencies')).toBe(false);
    expect(isValidCommitSubject('docs: document CI rules')).toBe(false);
    expect(isValidCommitSubject('remove: unused helper')).toBe(false);
    expect(isValidCommitSubject('refactor: clean components')).toBe(false);
    expect(isValidCommitSubject('wip')).toBe(false);
    expect(isValidCommitSubject('feat:')).toBe(false);
    expect(isValidCommitSubject('feat:   ')).toBe(false);
    expect(isValidCommitSubject('FEAT: uppercase prefix')).toBe(false);
    expect(isValidCommitSubject('feat:no space after colon')).toBe(false);
  });

  it('allows only automated git merge subjects when scanning commit ranges', () => {
    expect(isAutomatedMergeCommit("Merge pull request #12 from Isha666/ci-pipeline")).toBe(true);
    expect(isAutomatedMergeCommit("Merge branch 'main' into feat/test")).toBe(true);

    const errors = validateCommitList([
      { sha: '1111111', subject: "Merge pull request #12 from Isha666/ci-pipeline" },
      { sha: '2222222', subject: 'feat: implement bundle budget check' },
      { sha: '3333333', subject: 'chore: tweak config' },
    ]);
    expect(errors).toEqual([{ sha: '3333333', subject: 'chore: tweak config' }]);
  });
});
