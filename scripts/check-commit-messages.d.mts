export const COMMIT_SUBJECT_PATTERN: RegExp;

export function isValidCommitSubject(subject: string): boolean;

export function isAutomatedMergeCommit(subject: string): boolean;

export function validateCommitList(
  commits: Array<{ sha: string; subject: string }>,
): Array<{ sha: string; subject: string }>;
