# Prize treasure map

## Current design

The parchment and its ragged outline are SVG. Diagonal paper colour, fibrous flecks, edge wear, corner curl and stains are clipped to that same outline; there is no rectangular texture layer extending past the paper. Ship, palm islands, mountains, coins, a treasure chest, compass and ocean doodles are static coloured SVG drawings in `TreasureMapArtwork.tsx`. Map styles live in `PrizeMap.css` to reduce overlap with the shared site stylesheet.

A single measured red dotted route visits the three HTML markers and final chest X, exits the paper and continues to the existing 3D stand. The route's colour, dash pattern and geometry do not change at the paper edge. One SVG mask reveals the complete route on entry. The magnifier renders a scaled 1.7× copy of the same paper, drawings, labels and on-paper route. It sweeps briefly, follows a mouse or focuses a marker on click/tap/keyboard activation. Its decorative copy has no focusable controls, is hidden from assistive technology and uses separate SVG IDs. Reduced motion disables the lens and shows the full trail immediately.

The existing 3D prize stand remains unchanged. Its ₹70,000 amount is not repeated on the map. Copy comes from page 5 of `public/ssn-hacks-sponsorship-brochure.pdf`: the total cash prize pool recognises outstanding innovation, technical execution and business potential. The brochure does not publish a first/second/third-place split, so none is invented. Unconfirmed claims about track winners, jury awards and additional opportunities have been removed.

## Verification

- Production build, TypeScript and 31 existing tests pass.
- Visual checks at 1440, 1366, 1024, 768, 390, 360 and 320px found no clipped markers, horizontal overflow, duplicate SVG IDs or page errors.
- Keyboard marker activation, the actual magnified-copy transform, pointer following and reduced motion were checked in Chrome.
- At 1366, 768 and 320px, sampling the rendered SVG path inside the paper and the corresponding prefix of the full trail produced zero coordinate deviation. Ink colour and dash pattern also matched exactly. The old rectangular texture layer is absent.
- The lens bounds are constrained to prevent its handle causing horizontal overflow. It cancels animation frames when leaving the map/off-screen and on cleanup, and a keyboard-triggered sweep ends automatically.

## Performance limits

No new WebGL canvas, shader, live blur, external image download or continuously running idle animation loop is added. The duplicated drawing is clipped to the lens while moving. The site retains its existing GLSL background and 3D scene costs.

Historical tests of the first map found a 2233ms frame gap during a cold 8× CPU-throttled run. After an 8.5-second settling period, idle and moving-lens windows both measured 33ms p95 frame intervals. This is not proof that every cold scene load or physical GPU is smooth. CPU throttling on a laptop does not emulate low-end phone GPUs or memory pressure. The detailed-art follow-up at 1366×900 with 8× CPU throttling and two existing canvases active measured 50ms p95 / 867ms maximum frame interval while idle, and 67ms p95 / 117ms maximum while moving the lens. These whole-page samples include the existing 3D/background workload and are not an isolated map benchmark. The full page remains uneven under this harsh throttle; no universal smoothness claim is made.
