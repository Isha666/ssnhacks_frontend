# CI Pipeline & Branch Protection Guide

Pull requests and pushes targeting `main` must pass all required checks defined in [.github/workflows/ci.yml](../.github/workflows/ci.yml) before merging.

## Required Checks

### 1. Commit format (`Commit format (feat / fix)`)
- Script: [scripts/check-commit-messages.mjs](../scripts/check-commit-messages.mjs)
- Every non-merge commit in the PR range and the PR title must follow the `feat:` or `fix:` convention (optional lowercase scope allowed):
  - Valid: `feat: add responsive timeline controls`, `fix(hero): clamp mobile scroll offset`
  - Rejected: `chore: ...`, `docs: ...`, `wip`, bare descriptions

### 2. Code quality & bundle budgets (`Build, lint & bundle budget`)
- `pnpm check:repo` ([scripts/check-repository.mjs](../scripts/check-repository.mjs)): verifies clean git index (no `dist/`, `node_modules/`, `.env`, or report outputs), pinned runtime versions (`pnpm@10.x`, `node >=24`), valid JSON, and valid local Markdown links.
- `pnpm lint`: runs ESLint v9 flat config ([eslint.config.js](../eslint.config.js)) with TypeScript and React Hooks rules.
- `pnpm typecheck`: runs strict `tsc -b --pretty false`.
- `pnpm test`: runs Vitest unit tests including scene finish assertions and commit format tests.
- `pnpm build` + `pnpm check:bundle` ([scripts/check-bundle-budget.mjs](../scripts/check-bundle-budget.mjs)):
  - Verifies Three.js (`spatial-runtime`) remains lazy-loaded and excluded from eager `dist/index.html` links.
  - Enforces gzipped thresholds: entry JS (`<= 85 kB`), total eager JS (`<= 170 kB`), eager CSS (`<= 30 kB`), combined initial JS+CSS (`<= 200 kB`), lazy `spatial-runtime` (`<= 290 kB`), and per lazy prop chunk (`<= 15 kB`).

### 3. UI, Accessibility & Runtime Performance (`UI, a11y & performance`)
- Runs Playwright ([tests/e2e/ui-perf.spec.ts](../tests/e2e/ui-perf.spec.ts)) against the production `vite preview` server:
  - **Runtime clean execution:** 0 console errors, 0 uncaught page errors, 0 failed same-origin requests, and 0 eager `.pdf` downloads on initial load.
  - **Performance thresholds (`1440x900`):** enforces `domContentLoaded <= 3000 ms`, `load <= 5000 ms`, initial max JS Long Task (`<= 1200 ms` local GPU / `<= 3200 ms` Linux SwiftShader CI), initial same-origin transfer `<= 1200 kB`, `CLS <= 0.15`, and steady-state scroll `rAF` median (`<= 65 ms` local / `<= 260 ms` Linux SwiftShader CI).
  - **Interactive verification:** exercises `#prizes` tabs, `#tracks` selection, `#timeline` stepper, `#faq` accordion, brochure modal, and phone drawer toggle.
  - **Responsive overflow check:** asserts `0 px` horizontal overflow across desktop (`1440x900`), tablet (`768x1024`), and phone (`390x844`).
  - **Accessibility check:** runs `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) with 0 `critical`/`serious` violations and verifies `prefers-reduced-motion: reduce`.

## Branch Protection on `main`

- Direct pushes bypassing PRs are disabled (`enforce_admins: true` on branch status rules).
- PRs require all three status checks up to date against `main` (`strict: true`), conversation resolution, linear/clean PR reviews (`1` approving review required; lead repository admin exempt via repository ruleset), and force-pushes/branch deletion disabled.
