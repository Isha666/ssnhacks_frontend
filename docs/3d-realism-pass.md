# 3D props realism pass (2026-12-17)

Goal: make the seven 3D section props look less bland and more like real objects, built in code (no downloaded models or HDRIs).

Before/after sheet: `docs/ui-mocks/realism-before-after.png` (left = before, right = after, rows top to bottom: Prizes, Tracks, Timeline, Registration, Submit, FAQ, Contact). Raw shots: `docs/ui-mocks/realism-before/`, `docs/ui-mocks/realism-after/`.

## What changed

| Change | Where | Affects |
|---|---|---|
| Dark photo-studio environment generated in code, tinted from each scene's own lights, so metal and glass reflect something | `src/scene/SceneRealism.tsx`, `buildStudioScene` in `src/scene/realism.ts` | all 7 |
| Material pass: micro-roughness + brushed grain on metal, reflection strength per material class, clear coat on glass; glow parts untouched | `applyRealism` in `src/scene/realism.ts` | all 7 |
| Soft contact shadow under each object | `SceneRealism.tsx` | all 7 |
| Ambient light cut from 0.75-1.05 to 0.25 (flat fill was what made shapes read as cut-outs) | each `*Prop.tsx` | all 7 |
| Rounded (filleted) pedestal edges instead of sharp cylinders | `roundedDisc` in `builders.ts`; `UplinkForge.ts`, `OracleSculpture.ts`, `SignalBeacon.ts` | Submit, FAQ, Contact |
| Real gold values for numerals and coins (was cream + self-glow); rounded coin rims | `PrizeMechanism.ts` | Prizes |
| Rounded feet and tank rings | `RegistrationPrinter.ts` | Registration |

Bug found and fixed during the pass: making the laurel leaves fully metallic turned them black (mirror metal reflects the dark studio). Restored to satin.

## From-scratch rebuilds (branch `feat/3d-realism`)

| Object | Rebuilt as | Code |
|---|---|---|
| Tracks capsules | Thick glass tubes with rounded lips; glass is clear face-on and reflective at the edges (Fresnel), kept alpha-blended so the particles stay visible. Turned chrome hood and stepped flange on a dark plinth, hex bolt rings, LED seams. | `src/scene/labHardware.ts`, `src/scene/Tracks.ts` |
| Timeline clock | Turned chrome case with stepped bezel, printed sunburst dial with minute track, raised chrome hour markers, tapered hands with seconds counterweight, domed glass crystal, brass/copper train wheels with real teeth and lightening holes. Rounded pedestals, rail and feet. Drums glow less so their shading shows. | `src/scene/clockParts.ts`, `src/scene/TimelineEngine.ts` |

Interactions re-checked in real Chrome (agent-browser): selecting "Gaming & XR" brings its capsule forward; selecting "Closing ceremony" rolls the drums to 06 / FINALE / PENDING; clock hands follow live India time.

Guards: `tests/lab-hardware.test.ts` (Fresnel shader hook still applies on the current three.js, glass stays alpha-blended, tube wall and bolt placement) and `tests/clock.test.ts` (`hands sweep under the glass crystal and never poke through it`, verified to fail when the hands are raised into the glass; gears are solid metal; crystal, hand and gear geometry).

## Verification

| Leg | Evidence | Engine |
|---|---|---|
| Page loads, 7 prop viewports present | eval returned 7 labelled `.prop-viewport` | Obscura |
| Props render | not possible: Obscura has no WebGL (`getContext('webgl')` = false) | Obscura |
| Each prop renders with the new look | screenshots of all 7, compared side by side | agent-browser (real Chrome) |
| No runtime errors | fresh browser session, scrolled through all 7, console has no errors | agent-browser (real Chrome) |
| Typecheck, unit tests, production build | `pnpm typecheck`, `pnpm test` (24 pass), `pnpm build` | Node |
| Laurel test really guards the bug | bug reintroduced → test failed; restored → passed | Node |

Not verified: frame rate on low-end phones. Each canvas now builds one small environment map at mount (cheap, but not measured on a device).

## Guards (run in `pnpm test` and `.github/workflows/ci.yml`)

- `tests/realism.test.ts`: metal gets detail and reflection; glow parts never relit; glass coated; pass is idempotent; studio stays dark; studio tint follows scene lights; `roundedDisc` sizing.
- `tests/prize-finishes.test.ts`: `the laurel stays satin so it does not turn black in the dark studio`; coins are real metal, not glowing plastic.
- `tests/scene-lint.test.ts`: every canvas mounts `<SceneRealism />`; ambient light ≤ 0.4 in every prop; no sharp-cylinder pedestal tiers; no network-loaded textures or HDRIs.

## Helper scripts

- `scripts/shoot-props.sh <outdir>`: screenshot all 7 props in real Chrome (dev server on :5199).
- `scripts/compare-props.py <before> <after> <out.png>`: side-by-side sheet.
