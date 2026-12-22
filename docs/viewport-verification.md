# Responsive viewport and renderer residency verification

The login palette was committed separately. This revision preserves the existing WebGL and Three.js architecture and compacts each section around its content and interactive visual.

## Layout

The phone hero uses its existing title, two-stage journey, animated chandelier, event facts and both buttons, arranged within the available screen. The background retains coloured silk near the perimeter and reduces brightness across the actual content bounds. The timeline is a single panel with direct milestone and roller controls. The compact track selector exposes the active description, and the FAQ and submission hero props sit beside their headings. Registration and submission forms use compact field spacing. The About manifest remains readable, including its details and launchpad.

Browser checks at 320×568, 360×640, 390×844, 768×1024, 1024×768, 1366×768 and 1440×900 verified hero CTA bounds, horizontal overflow, milestone selection, roller cycling, track selection, FAQ selection, submission step selection and mock registration return. At 320×568 the hero CTA ends at y=522, and the timeline and both signed-in forms fit into the 502px below the navbar. The longer About content still extends beyond that particularly short viewport; at 360×640 it is about four pixels taller than the available height. Content can grow naturally at large text sizes, short landscape heights and browser zoom.

Actual canvas mounting was also checked after navigating to Prizes, Tracks, Timeline, Register, Submit, FAQ and Contact at 320×568, 390×844 and 1366×768. The hero formation reached 1.000 at each. No page errors occurred in these interaction checks. TypeScript, production build and 31 existing tests passed.

## Scroll measurements

Chrome on the development laptop, 3.5-second runs at 600, 1800 and 5000 CSS px/sec. Network throttling uses 1.6 Mbps download and 150ms latency. These are representative emulation samples, not physical-device guarantees.

| Viewport / CPU | p95 slow / normal / fast (ms) | Maximum slow / normal / fast (ms) |
| --- | --- | --- |
| 1366×768 / 1× | 17 / 17 / 17 | 50 / 17 / 17 |
| 390×844 / 1× | 17 / 17 / 17 | 17 / 17 / 17 |
| 1366×768 / 4× | 33 / 17 / 17 | 33 / 33 / 300 |
| 360×640 / 4× + slow network | 33 / 17 / 17 | 350 / 33 / 500 |
| 360×640 / 8× + slow network | 17 / 17 / 33 | 283 / 283 / 317 |

Before the shared pool, rapid navigation briefly mounted up to eight canvases and produced a 1900ms gap on the normal laptop, and larger gaps on throttled phones. The pooled runs used at most three canvases on laptop and two on phone, including the background. Only the hero prop chunk was requested on initial normal-speed page load, with the other props requested as navigation reaches them. The final pool also resumes construction when scrolling eases after a rapid movement. Cold scene construction can still cause isolated stalls at heavy throttling, which motivates the planned adaptive rendering work.

## Follow-up visual refinement

The teal satin hero wordmark is restored on compact screens. About uses a separate horizontal control row below the rocket on phones, and its sheet finishes unfolding as the section reaches the navbar. Tracks uses a full-width canvas at phone sizes. The timeline now has a sticky scroll runway again. Its six progress intervals update the active milestone and the rollers, while direct selection and the roller button jump to the corresponding interval. Reduced-motion mode retains manual controls and a standard section layout.

Browser checks at 320×568, 360×640, 390×844, 430×932, 768×1024 and 1366×768 observed stops 01–06 in order, a pinned stage, successful direct selection and roller cycling, and release into Registration. All active detail cards stayed inside the viewport. A slightly taller About section on short phones preserves the enlarged rocket and readable manifest. The 390×844 hero buttons end at y=751, the 360×640 buttons at y=576, and the 320×568 buttons at y=528. TypeScript, build and all 31 tests passed.

## Earlier loading and phone dial refinement

The renderer pool now prefetches scene modules in the approach area, mounts the incoming prop ahead of the viewport, and prioritizes mounted props that still have visible pixels. On phones the second slot is reserved for a handoff. Rapid scrolling postpones expensive scene construction. At 390×844, 360×640 and 1366×768 the prize canvas was already mounted with its top 230px below the viewport, stayed mounted with 160, 80 and 25 visible pixels, and released after leaving the approach area. The mobile prize canvas is taller and displays the full reward mechanism.

The mobile hero uses irregular domain-warped marbling and a feathered title halo. The purple continuation is drawn by the main stream during convergence. The phone timeline uses a shallow arc with six numbered controls, shorter labels, and a larger landscape roller canvas. All six milestones, direct selection, roller cycling and sticky release were verified at 320×568, 360×640, 390×844, 430×932, 768×1024 and 1366×768. Detail cards remained inside the viewport and no page errors occurred.

Final representative scroll samples at 600 / 1800 / 5000 CSS px/sec: 1366×768 normal CPU p95 33 / 17 / 17ms, max 50 / 17 / 167ms; 360×640 4× CPU plus 1.6Mbps network p95 33 / 17 / 33ms, max 33 / 200 / 517ms. At most three canvases were observed during handoffs. Cold-render stalls remain possible under rapid throttled scrolling. TypeScript, production build and all 31 tests passed.

## Bright title, visible unrolling and lighter phone backdrop

The hero now waits for its preloaded local display font before typing SSN HACKS from left to right. The title geometry stays fixed throughout the reveal. The phone wordmark uses a brighter mint finish, and the pitch-to-build arrow has a larger, high-contrast arrowhead. The chandelier's formation uses a 700ms phone / 1050ms desktop wall-clock interval after it becomes visible. The runtime and hero module are requested together upon entry to the website. On phones the ambient silk uses a low-cost gradient while the existing animated colour trajectories on the hero and the main continuous beam remain live. Reflection environments are generated at a reduced resolution on constrained devices.

Chrome verified stable title width once the text was visible, zero horizontal overflow, and both hero buttons inside the first screen on 320×568, 360×640, 390×844 and 1366×768. The phone manifest was 96% clipped with its top at y=827 in the 844px viewport, about 77% clipped at y=678, 38% at y=514, and fully revealed at y=309. All six timeline milestones appeared in order, with all detail boxes inside the viewport at 320×568, 390×844 and 1366×768. All seven downstream props mounted at normal speed and on a 360×640 viewport with 8× CPU slowdown and a 1.6 Mbps network. No page or shader errors were reported in those checks.

A representative benchmark on the production build used 600, 1800 and 5000 CSS px/sec scroll runs. At normal CPU, 1366×768 and 390×844 both recorded p95 frame gaps of 17ms at all three speeds. The 390×844 run had maximum gaps of 17, 17 and 183ms respectively. Under 8× CPU slowdown plus network throttling, the phone recorded p95 gaps of 33, 33 and 50ms, with maximum gaps of 67, 600 and 467ms. The 4× runs varied between repetitions, including longer isolated stalls when scenes were mounted. The existing WebGL renderer still has measurable cold-construction cost. CPU emulation on a development Mac does not reproduce a physical low-end phone GPU. An experiment changing the first-frame lighting initialization was reverted after it produced worse scroll measurements. The final build retains the previously tested initialization timing and reduced phone reflection resolution.

The commit subject check, TypeScript check, production build and all 31 unit tests passed locally. The GitHub workflow retains the required check job name and validates new commit subjects using the feat:, fix: and remove: prefixes.

## Wordmark, map controls, rollers and document-space beam

The phone and desktop wordmarks now share the satin gradient and the complete padded HACKS word reveals in place without clipping the last glyph. Chandelier formation is 1050ms on both. Launchpad controls use matching inset parallelograms. The map magnifier visits all three stops on phones and responds to both mouse hover and touch. The timeline scroll handler no longer stops advancing when the available mobile viewport height becomes smaller than the stage. Printed roller labels use a high-contrast texture with capped 1.5× detail rendering on high-density displays. The contact model is 10% smaller.

Chrome checks at 320×568, 390×844, 1366×768, and 360×640 with 4× CPU slowdown found no horizontal overflow or shader/page errors. All launchpad labels fit, the magnifier traversed three positions and responded to taps/hover, and timeline stops 01–06 stayed selectable with their expanded details inside the viewport. At 390×844 the roller canvas rendered 537 pixels across its 358 CSS-pixel width.

The beam now uses the same quintic section map and fixed document mesh at every viewport. Only the visible rows are drawn. Instrumented browser runs traversed the entire page forward at three speeds and backward, through all model entrances and exits. Each viewport recorded two initial buffer uploads with identical geometry hashes and zero subsequent uploads during navigation. The normal laptop recorded p95 frame gaps of 17ms at all speeds; the normal 390px phone recorded 33/17/17ms. The 360px phone under 4× CPU slowdown recorded 33/33/33ms, and 8× recorded 133/33/67ms. Cold scene creation still produced isolated gaps, including 1167ms on one normal-phone run and 817ms on one 8× run. The fixed path remained unchanged throughout. Browser emulation does not reproduce the GPU of a physical low-end phone.

TypeScript, all 31 tests, production build and commit-subject validation passed.
