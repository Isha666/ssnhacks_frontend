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
