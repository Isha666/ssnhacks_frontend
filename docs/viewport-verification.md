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

