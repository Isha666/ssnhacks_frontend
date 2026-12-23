import { Shape, add } from './mesh.mjs';
const TAU = Math.PI * 2;
export default function () {
  // Pilot lenses: small domes seated in the four bezels. u = which step lights it.
  const lens = new Shape(), marks = new Shape(), rad = d => d * Math.PI / 180;
  for (let k = 0; k < 4; k++) {
    const a = rad((k - 1.5) * 17), tilt = rad(33);
    const n = [Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt)], s = [Math.cos(a), 0, -Math.sin(a)], t = [-Math.sin(a) * Math.cos(tilt), Math.sin(tilt), -Math.cos(a) * Math.cos(tilt)];
    const o = add([1.06 * Math.sin(a), 0.425, 1.06 * Math.cos(a)], n, 0.03);
    let prev = null;
    for (let r = 0; r <= 4; r++) { const up = r / 4 * Math.PI / 2, row = [];
      for (let i = 0; i <= 16; i++) { const f = i / 16 * TAU, side = add(s.map(v => v * Math.cos(f)), t, Math.sin(f)); row.push(lens.vert(add(add(o, side, Math.cos(up) * 0.07), n, Math.sin(up) * 0.035), add(side.map(v => v * Math.cos(up)), n, Math.sin(up)), [k + 0.5, 0])); }
      if (prev) for (let i = 0; i < 16; i++) lens.idx.push(prev[i], prev[i + 1], row[i + 1], prev[i], row[i + 1], row[i]);
      prev = row; }
  }
  // Level marks printed on the glass: a long one per step, short ones between.
  for (let k = 1; k <= 16; k++) { const y = 1.485 + 1.44 * k / 16, long = k % 4 === 0, w = long ? 0.3 : 0.13, h = long ? 0.012 : 0.007, N = 4;
    const at = (j, z) => { const a = 0.72 + w * j / N; return [Math.sin(a) * 0.879, z, Math.cos(a) * 0.879]; };
    for (let i = 0; i < N; i++) marks.face([at(i, y - h), at(i + 1, y - h), at(i + 1, y + h), at(i, y + h)]); }
  // Orbit rings: a chamfered band with graduations, and a cradle for each courier lamp.
  const ring = (R, ticks, cradles) => { const m = new Shape(), S = 44, up = [0, 1, 0], turn = (o, a, k = 1) => ({ o, s: up, n: [Math.cos(a), 0, Math.sin(a)], k });
    m.sweep([[-0.045, -0.028], [0.045, -0.028], [0.058, -0.015], [0.058, 0.015], [0.045, 0.028], [-0.045, 0.028], [-0.058, 0.015], [-0.058, -0.015]], Array.from({ length: S + 1 }, (_, i) => { const a = -i / S * TAU; return turn([Math.cos(a) * R, 0, Math.sin(a) * R], a); }), { caps: false });
    const plate = (a, w, h, out) => { const n = [Math.cos(a), 0, Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], c = (u, v, d) => add(add(add([0, 0, 0], n, R + d), t, u), up, v), o = 0.02; m.face([c(-w, -h, out), c(-w, h, out), c(w, h, out), c(w, -h, out)]); m.face([c(-w, h, o), c(w, h, o), c(w, h, out), c(-w, h, out)]); m.face([c(-w, -h, out), c(w, -h, out), c(w, -h, o), c(-w, -h, o)]); m.face([c(w, -h, out), c(w, h, out), c(w, h, o), c(w, -h, o)]); m.face([c(-w, -h, o), c(-w, h, o), c(-w, h, out), c(-w, -h, out)]); };
    for (let i = 0; i < ticks; i++) plate(i / ticks * TAU, 0.009, i % 4 ? 0.02 : 0.034, 0.034);
    for (const d of cradles) { const a = -rad(d), n = [Math.cos(a), 0, Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], P = 14, disc = (r, k) => Array.from({ length: P }, (_, i) => { const f = -i / P * TAU; return add(add(n.map(v => v * (R + k)), t, Math.cos(f) * r), up, Math.sin(f) * r); });
      m.stack([disc(0.07, -0.045), disc(0.08, -0.03), disc(0.08, 0.03), disc(0.066, 0.045)], true); }
    return m; };
  const bands = [['a', 1.31, 24, [20, 165, 262]], ['b', 1.5, 28, [70, 205, 318]], ['c', 1.69, 32, [50, 130, 285]]].map(([k, ...r]) => ring(...r).out(`ring_${k}_band`, 'chrome', `ring_${k}`));
  return [...bands, lens.out('pilots', 'pilot'), marks.out('level_marks', 'etch')];
}
