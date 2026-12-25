// node build.mjs <name...> : <name>.sculta -> Sculta GLB -> split long edges -> baked ambient occlusion (COLOR_0) -> quantized .glb
import * as S from 'sculta-3d'; import { fileURLToPath } from 'node:url'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, prune, reorder } from '@gltf-transform/functions';
import { EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import * as T from 'three'; import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const HERE = new URL('./', import.meta.url), OUT = process.env.OUT ?? fileURLToPath(new URL('../../src/assets/models', HERE));
const cfg = JSON.parse(readFileSync(new URL('build.config.json', HERE), 'utf8'));
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); mkdirSync(OUT, { recursive: true });

function split(pos, nor, idx, maxLen) { // conforming long-edge split: both triangles on an edge decide by the same length test
  for (let pass = 0; pass < 7; pass++) {
    const mids = new Map(), out = []; let any = false;
    const len = (a, b) => Math.hypot(pos[a*3]-pos[b*3], pos[a*3+1]-pos[b*3+1], pos[a*3+2]-pos[b*3+2]);
    const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; let m = mids.get(k); if (m !== undefined) return m;
      m = pos.length / 3; for (let c = 0; c < 3; c++) pos.push((pos[a*3+c] + pos[b*3+c]) / 2);
      const n = [0,1,2].map(c => nor[a*3+c] + nor[b*3+c]), l = Math.hypot(...n) || 1; nor.push(...n.map(v => v / l)); mids.set(k, m); return m; };
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i+1], idx[i+2]];
      const e = [[len(a,b),a,b,c],[len(b,c),b,c,a],[len(c,a),c,a,b]].sort((x, y) => y[0] - x[0])[0];
      if (e[0] <= maxLen) { out.push(a, b, c); continue; } any = true;
      // split every long edge of the triangle (1->2, 3 or 4)
      const L = [len(a,b) > maxLen, len(b,c) > maxLen, len(c,a) > maxLen], n = L.filter(Boolean).length;
      if (n === 3) { const x = mid(a,b), y = mid(b,c), z = mid(c,a); out.push(a,x,z, x,b,y, z,y,c, x,y,z); }
      else if (n === 1) { const m = mid(e[1], e[2]); out.push(e[1], m, e[3], m, e[2], e[3]); }
      else { let v = [a, b, c], l = L; while (l[2]) { v = [v[1], v[2], v[0]]; l = [l[1], l[2], l[0]]; } const x = mid(v[0], v[1]), y = mid(v[1], v[2]); out.push(v[0], x, v[2], x, y, v[2], x, v[1], y); } }
    idx = out; if (!any) break;
  } return idx; }

for (const name of process.argv.slice(2)) {
  const c = cfg[name], ses = (await S.loadSculta()).createSession();
  const o = ses.eval(readFileSync(new URL('lib.sculta', HERE), 'utf8') + '\n' + (cfg[name].include ? readFileSync(new URL(`${cfg[name].include}.sculta`, HERE), 'utf8') : '') + '\n' + readFileSync(new URL(`${name}.sculta`, HERE), 'utf8'), { strict: true });
  if (o.ok === false) throw new Error(o.text);
  const doc = await io.readBinary(new Uint8Array(ses.exportSceneBytes('glb'))); const root = doc.getRoot(); const buf = root.listBuffers()[0];
  if (c.extras) { const byName = Object.fromEntries(root.listNodes().map(n => [n.getName(), n])), mats = Object.fromEntries(root.listMaterials().map(m => [m.getName(), m]));
    for (const e of (await import(`./${c.extras}.mjs`)).default()) { const pr = doc.createPrimitive().setMaterial(mats[e.mat] ??= doc.createMaterial(e.mat)).setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(e.pos)).setBuffer(buf)).setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(e.nor)).setBuffer(buf)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(e.idx)).setBuffer(buf));
      if (e.uv?.some(v => v)) e.keepUV = pr.setExtras({ uv: e.uv }); const n = doc.createNode(e.name).setMesh(doc.createMesh(e.name).addPrimitive(pr)); if (e.group) (byName[e.group] ?? (() => { throw new Error('no group ' + e.group); })()).addChild(n); else root.listScenes()[0].addChild(n); } }
  const meshes = []; const skip = new Set(['lamp', 'thread', 'cut', 'liquid', 'emitter', 'bead', 'pilot', 'etch', 'glass', 'glow', 'crystal', 'ink', 'paper', 'lens', 'signal', 'bulb', 'led', 'amber', 'smoked', 'heat']);
  // Sculta puts a nested pivot on the innermost group; `hoist` moves the pivot its children share up to the group itself.
  for (const n of root.listNodes()) if ((c.hoist ?? []).includes(n.getName())) { const k = n.listChildren(), t = k[0].getTranslation();
    if (k.some(q => q.getTranslation().some((v, i) => Math.abs(v - t[i]) > 1e-4))) throw new Error(n.getName() + ': children do not share one pivot');
    n.setTranslation([...t]); k.forEach(q => q.setTranslation([0, 0, 0])); }
  // Sculta stores equal parts once; joining must not add one part's neighbours to its twins.
  if (c.join) { const own = new Set(); for (const n of root.listNodes()) { const m = n.getMesh(); if (m && own.has(m)) { const k = m.clone(); for (const p of k.listPrimitives()) k.removePrimitive(p).addPrimitive(p.clone()); n.setMesh(k); } else if (m) own.add(m); } }
  for (const n of root.listNodes()) { n.setExtras({}); const m = n.getMesh(); if (!m) continue; m.setName(n.getName());
    for (const p of m.listPrimitives()) { const mat = p.getMaterial()?.getName() ?? '?';
      let pos = [...p.getAttribute('POSITION').getArray()], nor = [...p.getAttribute('NORMAL').getArray()], idx = [...p.getIndices().getArray()];
      if (!skip.has(mat) && !(c.noSplit ?? []).includes(n.getName())) idx = split(pos, nor, idx, c.edge?.[n.getName()] ?? c.maxEdge ?? 0.2);
      p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf));
      p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buf));
      p.setIndices(doc.createAccessor().setType('SCALAR').setArray(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buf));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
      g.applyMatrix4(new T.Matrix4().fromArray(n.getWorldMatrix())); meshes.push({ n, p, g, mat, moving: (c.moving ?? []).some(k => { for (let q = n; q; q = q.getParentNode?.()) if (q.getName() === k) return true; return false; }) }); } }
  // AO: rays only hit opaque parts; a moving part is occluded by itself only, and never darkens the static parts.
  const solid = meshes.filter(m => !skip.has(m.mat)); const bvhOf = l => { const g = mergeGeometries(l.map(m => { const q = m.g.clone(); return q; })); return new MeshBVH(g); };
  const still = solid.filter(m => !m.moving), stillB = still.length && bvhOf(still);
  const R = c.aoRadius ?? 0.7, N = 40, ray = new T.Ray(), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1), d = new T.Vector3(), nv = new T.Vector3(), pv = new T.Vector3();
  const dirs = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) / N, a = i * 2.399963; const r = Math.sqrt(u); return new T.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)); });
  let tris = 0;
  for (const m of meshes) { tris += m.g.index.count / 3; if (skip.has(m.mat)) continue;
    const bvh = m.moving ? bvhOf(solid.filter(s => s.n.getParentNode?.() === m.n.getParentNode?.() && s.moving && (s === m || !(c.noOcclude ?? []).includes(s.n.getName())))) : stillB; const P = m.g.attributes.position, Nn = m.g.attributes.normal; const col = new Uint8Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { nv.fromBufferAttribute(Nn, i).normalize(); pv.fromBufferAttribute(P, i).addScaledVector(nv, 0.004); q.setFromUnitVectors(up, nv); let occ = 0;
      for (const r of dirs) { d.copy(r).applyQuaternion(q); ray.set(pv, d); const h = bvh.raycastFirst(ray, T.DoubleSide, 0, R); if (h) occ += 1 - (h.distance / R) ** 2 * 0.9; }
      const ao = (c.noAO ?? []).includes(m.n.getName()) ? 255 : Math.round(255 * Math.max(0.12, 1 - occ / N) ** 1.15); col.set([ao, ao, ao, 255], i * 4); }
    m.p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(col).setNormalized(true).setBuffer(buf)); }
  for (const cv of c.curveUV ?? []) { const m = meshes.find(k => k.n.getName() === cv.node), P = m.g.attributes.position, uv = new Float32Array(P.count * 2); const K = 720;
    const pts = Array.from({ length: K }, (_, k) => { const a = k / K * 2 * Math.PI, D = 1 + Math.sin(a) ** 2; return [cv.w * Math.cos(a) / D, cv.y + cv.w * Math.sin(a) * Math.cos(a) / D, cv.d * Math.sin(a)]; });
    for (let i = 0; i < P.count; i++) { let b = 1e9, bi = 0; for (let k = 0; k < K; k++) { const e = (P.getX(i) - pts[k][0]) ** 2 + (P.getY(i) - pts[k][1]) ** 2 + (P.getZ(i) - pts[k][2]) ** 2; if (e < b) { b = e; bi = k; } } uv.set([bi / K, 0], i * 2); }
    m.p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(buf)); }
  for (const m of meshes) { const uv = m.p.getExtras().uv; m.p.setExtras({}); if (uv) { if (uv.length / 2 !== m.g.attributes.position.count) throw new Error(m.n.getName() + ' was split, its uv no longer fits'); m.p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(buf)); } }
  if (c.join) { // parts with one finish under one parent become one mesh: one draw call each
    const keep = new Set(c.keep ?? []), sets = new Map(); for (const m of meshes) { const par = m.n.getParentNode?.(), k = keep.has(m.n.getName()) ? m.n.getName() : (par?.getName() ?? 'still') + '_' + m.mat; (sets.get(k) ?? sets.set(k, []).get(k)).push(m); }
    for (const [k, l] of sets) { const f = l[0], t0 = f.n.getTranslation(), A = {}, idx = []; let base = 0; const sem = f.p.listSemantics(); for (const s of sem) A[s] = [];
      const turned = l.some(m => m.n.getRotation().some((v, i) => Math.abs(v - (i === 3)) > 1e-5));
      if (turned) { for (const m of l) { const M = new T.Matrix4().fromArray(m.n.getMatrix()), N = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3(); for (const [s, by] of [['POSITION', M], ['NORMAL', N]]) { const a = m.p.getAttribute(s), o = new Float32Array(a.getArray()); for (let i = 0; i < o.length; i += 3) { v.fromArray(o, i); by === M ? v.applyMatrix4(M) : v.applyMatrix3(N).normalize(); v.toArray(o, i); } a.setArray(o); } } for (const m of l) m.n.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); t0.fill(0); }
      for (const m of l) { if (m.p.listSemantics().join() !== sem.join()) throw new Error(k + ': parts differ in ' + m.n.getName()); const d = m.n.getTranslation().map((v, i) => v - t0[i]);
        for (const s of sem) { const a = m.p.getAttribute(s).getArray(); for (let i = 0; i < a.length; i++) A[s].push(s === 'POSITION' ? a[i] + d[i % 3] : a[i]); } for (const i of m.p.getIndices().getArray()) idx.push(i + base); base += m.p.getAttribute('POSITION').getCount(); if (m !== f) m.n.dispose(); }
      for (const s of sem) { const o = f.p.getAttribute(s); f.p.setAttribute(s, doc.createAccessor().setType(o.getType()).setArray(new (o.getArray().constructor)(A[s])).setNormalized(o.getNormalized()).setBuffer(buf)); }
      f.p.setIndices(doc.createAccessor().setType('SCALAR').setArray(base > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buf)); f.n.setName(k); f.n.getMesh().setName(k); } }
  root.getAsset().generator = 'Sculta 0.4.7 + build.mjs'; root.setExtras({});
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: false }), quantize({ quantizePosition: c.bits?.[0] ?? 14, quantizeNormal: c.bits?.[1] ?? 12, quantizeTexcoord: c.bits?.[0] ?? 12, quantizeColor: 8, quantizationVolume: 'mesh', pattern: /^(?!TEXCOORD)/ }));
  // about 3x smaller; the decoder (8 KB) ships with three
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const bin = await io.writeBinary(doc); writeFileSync(`${OUT}/${name}.glb`, bin);
  if (process.env.V) console.log(meshes.map(m => [m.g.index.count / 3, m.n.getName()]).sort((a, b) => b[0] - a[0]).slice(0, 14).join(' | '));
  console.log(name, 'KB', (bin.length / 1024).toFixed(0), 'tris', tris, 'meshes', meshes.length, root.listNodes().map(n => n.getName()).join(' '));
}
