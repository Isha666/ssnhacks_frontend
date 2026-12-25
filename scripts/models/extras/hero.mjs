import { Shape, cross, dot, unit, random, add } from './mesh.mjs';
const TAU = Math.PI * 2;
// Three woven strands: angle and radius over t = 0 (finial clamp) .. 1 (crown clamp).
const TURNS = 1.08, Y0 = -3.02, Y1 = 3.12;
const at = (t, phase) => { const a = t * TAU * TURNS + phase - 0.61, base = 0.46 + (0.96 - 0.46) * t, r = base + (1.8 - base) * (1 - (1 - Math.sin(Math.PI * t)) ** 1.7); return [Math.cos(a) * r, Y0 + (Y1 - Y0) * t, Math.sin(a) * r]; };
export default function () {
  const metal = new Shape(), brass = new Shape(), thread = new Shape(), N = 58;
  for (let s = 0; s < 3; s++) { const frames = [];
    for (let i = 0; i <= N; i++) { const t = i / N, o = at(t, s * TAU / 3), e = 1e-3, tan = unit(add(at(Math.min(1, t + e), s * TAU / 3), at(Math.max(0, t - e), s * TAU / 3), -1));
      const rad = unit([o[0], 0, o[2]]); let n = unit(add(rad, tan, -dot(rad, tan))); const side = cross(tan, n), w = 0.42 * Math.sin(t * TAU * 1.5 + s); // gentle twist: the highlight travels along the strand
      frames.push({ o, n: unit(add(n.map(v => v * Math.cos(w)), side, Math.sin(w))), s: unit(add(side.map(v => v * Math.cos(w)), n, -Math.sin(w))), k: 0.55 + 0.45 * Math.min(1, Math.sin(Math.PI * t) * 2.2) }); }
    // rounded back, softly crowned face, a milled channel for the light
    metal.sweep([[0, -0.08], [0.13, -0.066], [0.215, -0.03], [0.24, 0.005], [0.225, 0.034], [0.15, 0.068], [0.062, 0.086], [0.048, 0.076], [0.044, 0.042], [-0.044, 0.042], [-0.048, 0.076], [-0.062, 0.086], [-0.15, 0.068], [-0.225, 0.034], [-0.24, 0.005], [-0.215, -0.03], [-0.13, -0.066]], frames);
    thread.sweep([[0.043, 0.05], [0.022, 0.066], [-0.022, 0.066], [-0.043, 0.05]], frames, { closed: false, crease: -1, uvAt: (t, p) => [t, s + 0.375 + p[0] * 5.6] }); }

  brass.knurl(72, 0.955, 0.02, 3.195, 0.045); brass.knurl(44, 0.5, 0.018, 1.25, 0.045); brass.knurl(52, 0.645, 0.02, -1.575, 0.045); brass.knurl(40, 0.505, 0.018, -3.15, 0.04);
  // Glass city on three terraces. Outlines have cut corners, so every edge catches light.
  const town = new Shape(), roofs = new Shape(), trees = new Shape(), rnd = random(74);
  const slab = (x, z, w, d, y, c, turn) => { const p = [[w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c], [-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c]]; return p.map(([u, v]) => [x + u * Math.cos(turn) - v * Math.sin(turn), y, z + u * Math.sin(turn) + v * Math.cos(turn)]).reverse(); };
  const tower = (x, z, w, h, y, kind, turn = 0) => { const d = w * (0.8 + rnd() * 0.35), c = w * 0.16, R = (k, q, g = 1) => slab(x, z, w * k, d * k, y + h * q, c * k * g, turn);
    if (kind === 0) { town.stack([R(1, 0), R(1, 0.97)]); roofs.stack([R(1.06, 0.965), R(1.06, 0.985), R(0.98, 1), R(0.55, 1), R(0.55, 1.06)]); }
    if (kind === 1) { town.stack([R(1, 0), R(1, 0.62)]); roofs.stack([R(1.05, 0.61), R(1.05, 0.63), R(0.8, 0.64)]); town.stack([R(0.74, 0.63), R(0.74, 0.9)]); roofs.stack([R(0.79, 0.895), R(0.79, 0.91), R(0.5, 0.94), R(0.06, 1.04), R(0.03, 1.2)]); }
    if (kind === 2) { town.stack([R(1, 0), R(0.93, 0.5), R(0.72, 0.93)]); roofs.stack([R(0.75, 0.925), R(0.75, 0.94), R(0.05, 1.12), R(0.03, 1.24)]); }
    if (kind === 3) { town.stack([slab(x, z, w, d, y, c, turn), slab(x, z, w, d, y + h * 0.86, c, turn)]); const a = slab(x, z, w * 1.03, d * 1.03, y + h * 0.855, c, turn), b = slab(x, z, w * 1.03, d * 1.03, y + h * 0.87, c, turn); const tip = b.map((p, i) => [p[0], y + h * (0.88 + 0.13 * (i > 1 && i < 6 ? 1 : 0.2)), p[2]]); roofs.stack([a, b, tip]); } };
  const G = [-0.93, -0.74, -0.56];
  tower(0.02, 0.0, 0.17, 1.6, G[2], 1, 0.4);
  [[0.3, 0.1, 0.11, 1.1, 2], [-0.29, 0.14, 0.115, 0.94, 3], [0.06, -0.3, 0.115, 1.24, 0], [0.09, 0.33, 0.1, 0.66, 1]].forEach(([x, z, w, h, k]) => tower(x, z, w, h, G[2], k, rnd() * 0.8));
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2, r = 0.57; tower(Math.cos(a) * r, Math.sin(a) * r, 0.095 + rnd() * 0.02, 0.42 + rnd() * 0.45, G[1], [0, 2, 3, 1][i % 4], a); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 0.86 + (i % 2) * 0.06; tower(Math.cos(a) * r, Math.sin(a) * r, 0.08 + rnd() * 0.03, 0.2 + rnd() * 0.38, G[0], [0, 3, 0, 1][Math.floor(rnd() * 4)], a); }
  // Clipped trees in the gaps along the promenade.
  const tree = (x, y, z, s) => { const ring = (r, h) => Array.from({ length: 5 }, (_, i) => [x + Math.cos(-i / 5 * TAU + s * 90) * r, y + h, z + Math.sin(-i / 5 * TAU + s * 90) * r]); trees.stack([ring(s * 0.7, 0), ring(s, s * 0.9), ring(s * 0.55, s * 2), ring(0.0001, s * 2.5)]); };
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU, r = i % 2 ? 1.04 : 0.74; tree(Math.cos(a) * r, G[0], Math.sin(a) * r, 0.042 + rnd() * 0.02); }
  return [brass.out('knurls', 'brass'), metal.out('strands', 'chrome'), thread.out('strand_light', 'thread'), town.out('towers', 'tower', 'city'), roofs.out('roofs', 'satin', 'city'), trees.out('trees', 'park', 'city')];
}
