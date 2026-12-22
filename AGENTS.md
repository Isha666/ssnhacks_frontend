# Repository instructions

Keep changes focused and commit each independent feature or fix separately. Use descriptive section-based branch names.

Every contributor and coding agent must use one of these commit prefixes:
- `feat: <imperative description>` for new functionality, designs or tooling.
- `fix: <imperative description>` for repairs, performance improvements or refinements.
- `remove: <imperative description>` for intentional removals.

GitHub-generated merge commits are exempt. Avoid unrelated changes in the same commit. Before committing, run the relevant checks and inspect the diff. For UI or animation changes, verify the affected responsive layouts and interactions in a browser. Use `pnpm typecheck`, `pnpm test` and `pnpm build` before requesting a merge.

Keep the public site responsive, defer 3D work until near its viewport, and preserve accessible controls and reduced-motion support. Report measured performance limitations accurately.

Open pull requests against main. CI must pass before merging; the repository lead does not require peer approval.
