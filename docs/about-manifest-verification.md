# About launch manifest

The About content is one HTML composition on a curved SVG sheet. CSS gradients draw the binding holes and informal text seal; the curved sheet and its attached rolled edge share one SVG. There are no new image downloads, WebGL contexts, live blur filters, or independent animation loops. The SVG sheet has a dark base to prevent the background beam from washing out the phone text.

One GSAP scroll timeline reveals the whole sheet. The roller is part of that same sheet, not a separately positioned element. Content has no individual stagger. Reduced-motion mode shows the full sheet immediately. The existing SVG rocket and its About → Brochure → Prizes beam-following prototype remain in place.

## Verification

- Production build, TypeScript check and 24 existing unit tests passed.
- Chrome layout checks at 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 360×800 and 320×740 checked text bounds, horizontal overflow, reveal completion, reduced motion and absence of an About canvas.
- Small-phone refinements stack the event-format descriptions and keep the masthead on one line at 320px.
- Scroll stress tests used cold browser cache, 150ms network latency, approximately 1.6Mbps download throughput and 400/1600/4200 pixels per second, forward and reverse.

| Configuration | Scroll p95 frame interval, slow / normal / fast |
| --- | --- |
| 1366px laptop, native CPU | 17 / 17 / 33ms |
| 390px phone layout, 4× CPU slowdown | 17 / 17 / 17ms |
| 360px phone layout, 8× CPU slowdown, first pass | 50 / 50 / 50ms |
| 360px phone layout, 8× CPU slowdown, final-style repeat | 33 / 17 / 17ms |
| Previous committed design, 360px, 8× CPU slowdown | 33 / 33 / 33ms |

The final-style repeat recorded no >50ms main-thread tasks during its scroll windows. First contentful paint was about 1.4s on the laptop, 1.8s at 4× CPU and 3.0s in the final 8× run. Results vary between runs: the first stress pass recorded isolated 150–250ms frame gaps during fast whole-page traversal. The full site still includes the existing GLSL backdrop and lazy 3D props. This change does not establish that every device is lag-free.

CPU throttling does not emulate weak phone GPUs, thermal throttling, low memory or Safari. Physical low-end Android and iPhone checks remain necessary before claiming universal device support. The generated concept's fabric texture and physical folds are approximated with gradients and a continuous rolled SVG edge, not a 3D cloth simulation.

## Brochure-based editorial revision

The current introduction and event-format text paraphrase the cover and About the Event page (pages 1 and 5) of `public/ssn-hacks-sponsorship-brochure.pdf`. They cover the organising CSE department and coding club, online PPT screening, maximum four-member teams, 30 finalists, new problem statements, five technology tracks, 24-hour build and dedicated mentorship. The earlier oversized facts strip and decorative paragraph highlight have been removed. Typography uses the same inherited family throughout the document.

The sheet's lower edge and rolled cylinder now share the SVG's geometry and gradients, so there is no independently positioned gap during layout or reveal. The historical stress results above were gathered during the initial manifest implementation; follow-up results for the editorial revision are recorded below.

The editorial revision passed all seven layout sizes with no content overflow or page errors, plus a final 1366px/320px check of control bounds and text. In its follow-up 360px / 8× CPU / 1.6Mbps run, scroll p95 intervals were 33/33/33ms, with maximum frame gaps of 83/50/50ms and 1/1/0 recorded long tasks for slow/normal/fast sweeps. FCP was approximately 2.9s. These remain emulation measurements of the whole page, not a guarantee of physical-device performance.

## Colored ink and curved binding refinement

Teal distinguishes the duration and online stage; lavender distinguishes the on-campus stage and selected factual phrases. All content retains the same typeface. Additional static SVG gradients create brighter upper-left and lower-right highlights around a darker central reading area. Fourteen binding-hole centers follow the sheet's existing quadratic left edge, while CSS pixel dimensions keep the holes circular at different aspect ratios. The refinement adds no WebGL canvas, filter, network asset or animation loop. The seven-size layout and reduced-motion checks, production build and 24 tests were repeated successfully.

## Paper and roll (2026-12-23)

The sheet is now an opaque violet paper surface (`src/components/materials.css`) and its lower edge is one roll on a rod, replacing the SVG cylinder and the separate roller. Unrolling moves two nested boxes in opposite directions, so it uses transforms only. It is complete before the sheet reaches the middle of the screen (`sheetOpenTop` in `src/components/manifestSheet.ts`).

Checked in Chrome at 2330x1410, 1440x900, 768x1024, 390x844 and 360x800: the brochure link is on top, clear of the roll (23 to 50 px) and works by a real click. Whole-page scroll at 1.6 px/ms, WebGL off, p95 frame interval 16 ms before and after, at 1440 px and at 390 px with 4x CPU slowdown. Not measured: real phones, and frame rate with WebGL on. Rules: `tests/materials.test.ts`.
