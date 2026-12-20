# Prize treasure map

The prize content is a CSS/SVG parchment map. Three actual HTML buttons mark Cash prizes, Recognition and Opportunities. The existing 3D prize stand is passed through the same `visualSlot` unchanged; the map does not repeat the ₹70,000 amount already displayed by the stand.

The dashed map route is measured from the rendered marker centers, runs through the final X, and continues as a gold connector to the stand. ResizeObserver recalculates that connection for side-by-side and stacked layouts. A short SVG-mask animation reveals the route once on entry.

The magnifying glass clips a 1.7× copy of the same HTML/SVG map. It enlarges actual text, routes and drawings. It sweeps briefly on desktop entry, follows a mouse, and focuses a marker on click, touch or keyboard activation. Phone entry focuses the first marker rather than moving over off-screen content. The decorative copy is hidden from assistive technology, contains no focusable controls, and uses separate SVG mask IDs. Lens and handle bounds are constrained to avoid horizontal overflow. Animation frames stop on pointer exit, when off screen and during cleanup. Reduced motion shows the full route and disables the moving lens.

No new WebGL canvas, image download, shader, backdrop blur or continuously running animation loop was added.

## Checks

- TypeScript, production build and 31 existing tests pass.
- Visual checks at 1440, 1366, 1024, 768, 390, 360 and 320px found no clipped markers, horizontal overflow, duplicate IDs or page errors.
- Marker activation, real magnified-copy transforms, pointer following and reduced motion were checked in Chrome.
- Keyboard activation, pointer exit and lens bounds near the paper edges passed at 1366, 768 and 320px.
- Native / 4× / 8× CPU active-lens tests were run. A cold 8× run encountered a 2233ms frame stall during initial scene loading. After an 8.5-second settling period, the 8× idle page and moving lens both measured 33ms p95 frame intervals; the moving-lens window's maximum interval was also 33ms. This does not prove that every cold scene load or physical GPU is smooth.

The parchment is a stylized vector/CSS treatment of the supplied references, rather than a photographic texture. The full page still contains its existing GLSL backdrop and 3D scene loading costs. CPU throttling on a laptop does not emulate low-end phone GPUs or memory pressure.
