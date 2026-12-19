# About launch manifest

The About content is one HTML composition on a curved SVG sheet. CSS gradients draw the binding holes, informal text seal, curled corner and roller. There are no new image downloads, WebGL contexts, live blur filters, or independent animation loops. The SVG sheet has a dark base to prevent the background beam from washing out the phone text.

One GSAP scroll timeline unrolls the sheet and moves the roller using transforms. Content has no individual stagger. Reduced-motion mode shows the full sheet immediately. The existing SVG rocket and its About → Brochure → Prizes beam-following prototype remain in place.

## Verification

- Production build, TypeScript check and 24 existing unit tests passed.
- Chrome layout checks at 1440×900, 1366×768, 1024×768, 768×1024, 390×844, 360×800 and 320×740 checked text bounds, horizontal overflow, reveal completion, reduced motion and absence of an About canvas.
- Small-phone refinements align the facts and keep the event masthead on one line at 320px.
- Scroll stress tests used cold browser cache, 150ms network latency, approximately 1.6Mbps download throughput and 400/1600/4200 pixels per second, forward and reverse.

| Configuration | Scroll p95 frame interval, slow / normal / fast |
| --- | --- |
| 1366px laptop, native CPU | 17 / 17 / 33ms |
| 390px phone layout, 4× CPU slowdown | 17 / 17 / 17ms |
| 360px phone layout, 8× CPU slowdown, first pass | 50 / 50 / 50ms |
| 360px phone layout, 8× CPU slowdown, final-style repeat | 33 / 17 / 17ms |
| Previous committed design, 360px, 8× CPU slowdown | 33 / 33 / 33ms |

The final-style repeat recorded no >50ms main-thread tasks during its scroll windows. First contentful paint was about 1.4s on the laptop, 1.8s at 4× CPU and 3.0s in the final 8× run. Results vary between runs: the first stress pass recorded isolated 150–250ms frame gaps during fast whole-page traversal. The full site still includes the existing GLSL backdrop and lazy 3D props. This change does not establish that every device is lag-free.

CPU throttling does not emulate weak phone GPUs, thermal throttling, low memory or Safari. Physical low-end Android and iPhone checks remain necessary before claiming universal device support. The generated concept's fabric texture and physical folds are approximated with gradients and a restrained curl, not a 3D cloth simulation.
