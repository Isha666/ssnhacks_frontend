// Small mesh kit for shapes Sculta cannot orient or tag with UVs. Y is up, like the exported .glb.
export const add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), sub = (a, b) => a.map((v, i) => v - b[i]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export class Shape {
  pos = []; nor = []; uv = []; idx = [];
  vert(p, n, u = [0, 0]) { this.pos.push(...p); this.nor.push(...n); this.uv.push(...u); return this.pos.length / 3 - 1; }
  /** Flat polygon, corners counter-clockwise seen from outside. */
  face(ps) { const n = unit(cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]))), k = ps.map(p => this.vert(p, n)); for (let i = 2; i < k.length; i++) this.idx.push(k[0], k[i - 1], k[i]); }
  /** Stack of matching outlines [[x,y,z]...], bottom to top, flat shaded, closed with a cap. */
  stack(rings, bottom = false) { for (let r = 1; r < rings.length; r++) { const a = rings[r - 1], b = rings[r], n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [a[i], a[j], b[j], b[i]].filter((p, k, l) => Math.hypot(...sub(p, l[(k + 1) % l.length])) > 1e-5); if (q.length > 2) this.face(q); } }
    const top = rings.at(-1); if (Math.hypot(...sub(top[0], top[2])) > 1e-4) this.face(top); if (bottom) this.face([...rings[0]].reverse()); }
  /** Sweep a closed section [[u,v]...] along frames {o, s (side), n (out), k (scale)}; corners sharper than `crease` stay hard. */
  sweep(section, frames, { crease = 0.72, uvAt = () => [0, 0], closed = true, caps = true } = {}) {
    const m = section.length, E = closed ? m : m - 1, en = Array.from({ length: E }, (_, i) => { const a = section[i], b = section[(i + 1) % m], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [d[1] / l, -d[0] / l]; });
    const corner = (e, end) => { const o = closed ? en[(e + (end ? 1 : E - 1)) % E] : en[e + (end ? 1 : -1)], a = en[e]; if (!o || a[0] * o[0] + a[1] * o[1] < crease) return a; const l = Math.hypot(a[0] + o[0], a[1] + o[1]); return [(a[0] + o[0]) / l, (a[1] + o[1]) / l]; };
    for (let e = 0; e < E; e++) { const ends = [[section[e], corner(e, false)], [section[(e + 1) % m], corner(e, true)]]; let prev = null;
      frames.forEach((f, r) => { const row = ends.map(([p, c]) => this.vert(add(add(f.o, f.s, p[0] * f.k), f.n, p[1] * f.k), unit(add(f.s.map(v => v * c[0]), f.n, c[1])), uvAt(r / (frames.length - 1), p))); if (prev) this.idx.push(prev[0], row[1], prev[1], prev[0], row[0], row[1]); prev = row; }); }
    if (caps && closed) for (const [f, back] of [[frames[0], true], [frames.at(-1), false]]) { const ps = section.map(p => add(add(f.o, f.s, p[0] * f.k), f.n, p[1] * f.k)); this.face(back ? ps : ps.reverse()); } }
  /** Knurled band: fine V teeth round a ring, with flat top and bottom rims. */
  knurl(n, r, depth, y, h) { const P = i => { const a = -i / (2 * n) * Math.PI * 2, q = i % 2 ? r - depth : r; return [Math.cos(a) * q, Math.sin(a) * q]; }, I = i => { const a = -i / (2 * n) * Math.PI * 2; return [Math.cos(a) * (r - depth * 2.5), Math.sin(a) * (r - depth * 2.5)]; };
    for (let i = 0; i < 2 * n; i++) { const a = P(i), b = P(i + 1), v = (p, z) => [p[0], z, p[1]]; this.face([v(a, y), v(b, y), v(b, y + h), v(a, y + h)]); if (i % 2 === 0) { const c = P(i + 2), d = I(i), e = I(i + 2); this.face([v(a, y + h), v(b, y + h), v(c, y + h), v(e, y + h), v(d, y + h)]); this.face([v(d, y), v(e, y), v(c, y), v(b, y), v(a, y)]); } } }
  out(name, mat, group, pivot) { return { name, mat, group, pivot, pos: this.pos, nor: this.nor, uv: this.uv, idx: this.idx }; }
}
