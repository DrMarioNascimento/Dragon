// Prepara uma maquete como arena: GLB visual enxuto, malha de colisão e grafo de navegação.
// uso: node tools/build-map.mjs <config.mjs>
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, prune, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const cfgPath = path.resolve(process.argv[2]);
const cfg = (await import(cfgPath)).default;
const outDir = path.resolve(cfg.out);
fs.mkdirSync(outDir, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(cfg.src);
const root = doc.getRoot();

// ---------- 1. limpeza: tira o que não serve para a arena ----------
const pathOf = (n) => { const p = []; let c = n; while (c && c.getName) { p.unshift(c.getName() || '?'); c = c.getParentNode ? c.getParentNode() : null; } return p.join('/'); };
let removed = 0;
for (const n of root.listNodes()) {
  const p = pathOf(n);
  if (n.isDisposed && n.isDisposed()) continue;
  if (cfg.remove.some((re) => re.test(p))) { const kill = (q) => { q.listChildren().forEach(kill); q.dispose(); removed++; }; kill(n); }
}
console.log('nós removidos:', removed);

// ---------- 1a. móveis que tapam porta mudam de lugar ----------
for (const mv of cfg.moves || []) { let k = 0; for (const n of root.listNodes()) { if (n.isDisposed() || !mv.node.test(pathOf(n))) continue; const t = n.getTranslation(); n.setTranslation([t[0] + mv.by[0], t[1] + mv.by[1], t[2] + mv.by[2]]); k++; } console.log('movido:', mv.node.source, k); }
// ---------- 1b. aberturas novas em paredes (vão de porta) ----------
for (const op of cfg.openings || []) {
  const target = root.listNodes().find((n) => { if (n.isDisposed() || !n.getMesh() || !op.node.test(pathOf(n))) return false; const w = n.getWorldMatrix(); const prim = n.getMesh().listPrimitives()[0]; const pos = prim.getAttribute('POSITION'); const mn = pos.getMin([0, 0, 0]), mx = pos.getMax([0, 0, 0]); const ai = op.axis === 'x' ? 0 : 2; return mn[ai] + w[12 + ai] <= op.from && mx[ai] + w[12 + ai] >= op.to; });
  if (!target) { console.log('ABERTURA: parede não encontrada', op.node); continue; }
  const w = target.getWorldMatrix(); const ai = op.axis === 'x' ? 0 : 2;
  const src = target.getMesh(); const parent = target.getParentNode();
  const pos0 = src.listPrimitives()[0].getAttribute('POSITION'); const mn = pos0.getMin([0, 0, 0]), mx = pos0.getMax([0, 0, 0]);
  const piece = (ranges, label) => { // ranges: {0:[a,b],1:[a,b]} em coordenadas de mundo
    const mesh = doc.createMesh(target.getName() + '-' + label);
    for (const prim of src.listPrimitives()) {
      const np = prim.clone(); const P = prim.getAttribute('POSITION').clone(); const UV = prim.getAttribute('TEXCOORD_0') ? prim.getAttribute('TEXCOORD_0').clone() : null; const N = prim.getAttribute('NORMAL');
      const cnt = P.getCount(); const e = [0, 0, 0], u = [0, 0], nn = [0, 0, 0];
      for (const axS of Object.keys(ranges)) {
        const ax = +axS; const lo = mn[ax], hi = mx[ax]; const a = ranges[ax][0] - w[12 + ax], b = ranges[ax][1] - w[12 + ax];
        // qual componente de UV acompanha este eixo? (ajuste linear por vértices não-tampa)
        let uc = -1, k = 0, c0 = 0;
        if (UV) { let best = 0; for (const comp of [0, 1]) { let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0; for (let i = 0; i < cnt; i++) { N.getElement(i, nn); if (Math.abs(nn[ax]) > 0.9) continue; P.getElement(i, e); UV.getElement(i, u); sx += e[ax]; sy += u[comp]; sxx += e[ax] * e[ax]; sxy += e[ax] * u[comp]; n++; } const den = n * sxx - sx * sx; if (Math.abs(den) < 1e-9) continue; const kk = (n * sxy - sx * sy) / den; if (Math.abs(kk) > Math.abs(best)) { best = kk; uc = comp; k = kk; c0 = (sy - kk * sx) / n; } } }
        for (let i = 0; i < cnt; i++) { P.getElement(i, e); const t = (e[ax] - lo) / (hi - lo || 1); const old = e[ax]; e[ax] = a + t * (b - a); P.setElement(i, e); if (UV && uc >= 0) { N.getElement(i, nn); if (Math.abs(nn[ax]) <= 0.9) { UV.getElement(i, u); u[uc] += k * (e[ax] - old); UV.setElement(i, u); } } }
      }
      np.setAttribute('POSITION', P); if (UV) np.setAttribute('TEXCOORD_0', UV); mesh.addPrimitive(np);
    }
    const node = doc.createNode(target.getName() + '-' + label).setMesh(mesh).setMatrix(target.getMatrix()); parent.addChild(node);
  };
  const A0 = mn[ai] + w[12 + ai], A1 = mx[ai] + w[12 + ai], Y0 = mn[1] + w[13], Y1 = mx[1] + w[13];
  piece({ [ai]: [A0, op.from] }, 'a'); piece({ [ai]: [op.to, A1] }, 'b'); if (op.top < Y1 - 0.05) piece({ [ai]: [op.from, op.to], 1: [op.top, Y1] }, 'verga');
  target.dispose(); console.log('abertura feita em', target.getName ? op.node.source : '', 'de', op.from, 'a', op.to);
}

// ---------- 2. triângulos em espaço de mundo, por categoria ----------
const sets = { solid: [], opaque: [] };
const m4 = new THREE.Matrix4(); const v = new THREE.Vector3();
let nTri = 0;
for (const n of root.listNodes()) {
  if (n.isDisposed()) continue;
  const mesh = n.getMesh(); if (!mesh) continue;
  const p = pathOf(n);
  m4.fromArray(n.getWorldMatrix());
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMode() !== 4) continue;
    const mat = prim.getMaterial(); const mname = mat ? mat.getName() : '';
    const alpha = mat ? mat.getAlphaMode() : 'OPAQUE';
    const tag = p + '|' + mname;
    if (cfg.noCollide.some((re) => re.test(tag))) continue;
    const pos = prim.getAttribute('POSITION'); const idx = prim.getIndices();
    const cnt = idx ? idx.getCount() : pos.getCount();
    const tri = new Float32Array(cnt * 3); const el = [0, 0, 0];
    const bb = new THREE.Box3();
    for (let i = 0; i < cnt; i++) {
      pos.getElement(idx ? idx.getScalar(i) : i, el);
      v.set(el[0], el[1], el[2]).applyMatrix4(m4).multiplyScalar(cfg.scale || 1);
      tri[i * 3] = v.x; tri[i * 3 + 1] = v.y; tri[i * 3 + 2] = v.z; bb.expandByPoint(v);
    }
    const size = bb.getSize(new THREE.Vector3());
    if (Math.max(size.x, size.y, size.z) < (cfg.minSize || 0.25)) continue; // miudezas não travam ninguém
    sets.solid.push(tri); nTri += cnt / 3;
    const seeThrough = alpha === 'BLEND' || cfg.seeThrough.some((re) => re.test(tag));
    if (!seeThrough) sets.opaque.push(tri);
  }
}
// rampas: um plano inclinado por cima de cada lance de degraus, só na colisão
const ramps = [];
{
  const groups = new Map();
  for (const n of root.listNodes()) {
    const nm = n.getName(); if (!/degrau/.test(nm) || !n.getMesh()) continue;
    const key = (n.getParentNode()?.getName() || '') + '>' + nm;
    const bb = new THREE.Box3(); m4.fromArray(n.getWorldMatrix());
    for (const prim of n.getMesh().listPrimitives()) { const pos = prim.getAttribute('POSITION'); const el = [0, 0, 0]; for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, el); bb.expandByPoint(v.set(el[0], el[1], el[2]).applyMatrix4(m4)); } }
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(bb.clone());
  }
  for (const [key, list] of groups) {
    if (list.length < 3) continue;
    const cs = list.map((b) => b.getCenter(new THREE.Vector3()));
    const ext = (ax) => Math.max(...cs.map((c) => c[ax])) - Math.min(...cs.map((c) => c[ax]));
    const run = ext('x') > ext('z') ? 'x' : 'z', side = run === 'x' ? 'z' : 'x';
    list.sort((p, q) => p.max.y - q.max.y);
    const lo = list[0], hi = list[list.length - 1];
    const up = hi.getCenter(new THREE.Vector3())[run] > lo.getCenter(new THREE.Vector3())[run];
    const depth = (lo.max[run] - lo.min[run]);
    const r0 = up ? lo.min[run] - depth : lo.max[run] + depth, r1 = up ? hi.max[run] : hi.min[run];
    const rise = (hi.max.y - lo.max.y) / (list.length - 1);
    const y0 = lo.max.y - rise, y1 = hi.max.y;
    { const land = 0.45; const P2 = (r, sd, y) => run === 'x' ? [r, y, sd] : [sd, y, r]; const s0b = Math.min(...list.map((b) => b.min[side])), s1b = Math.max(...list.map((b) => b.max[side])); const r2 = up ? r1 + land : r1 - land; const q2 = [P2(r1, s0b, y1), P2(r1, s1b, y1), P2(r2, s1b, y1), P2(r2, s0b, y1)]; ramps.push(new Float32Array([...q2[0], ...q2[1], ...q2[2], ...q2[0], ...q2[2], ...q2[3]])); }
    const s0 = Math.min(...list.map((b) => b.min[side])), s1 = Math.max(...list.map((b) => b.max[side]));
    const P = (r, sd, y) => run === 'x' ? [r, y, sd] : [sd, y, r];
    const q = [P(r0, s0, y0), P(r0, s1, y0), P(r1, s1, y1), P(r1, s0, y1)];
    ramps.push(new Float32Array([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]]));
    const pula = Math.min(0.45, 1.5 / Math.abs(r1 - r0)); const rg = r0 + (r1 - r0) * pula, yg = y0 + (y1 - y0) * pula; // os primeiros degraus aceitam entrada lateral
    if (cfg.guardasDeEscada) for (const sd of [s0, s1]) { const g = [P(rg, sd, yg + 0.62), P(r1, sd, y1 + 0.62), P(r1, sd, y1 + 1.2), P(rg, sd, yg + 1.2)]; ramps.push(new Float32Array([...g[0], ...g[1], ...g[2], ...g[0], ...g[2], ...g[3]])); } // corrimão sólido: escada só se entra pelas pontas
    console.log('rampa:', key, list.length, 'degraus | sobe', (y1 - y0).toFixed(2), 'm em', Math.abs(r1 - r0).toFixed(2), 'm');
  }
}
const cat = (arr) => { const n = arr.reduce((a, b) => a + b.length, 0); const o = new Float32Array(n); let k = 0; for (const a of arr) { o.set(a, k); k += a.length; } return o; };
const solid = cat(sets.solid), opaque = cat(sets.opaque);
// blocos extras de colisão (tampões, rampas) definidos na config
const extra = [];
for (const b of cfg.blocks || []) {
  const g = new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2]).toNonIndexed();
  g.translate(b.pos[0], b.pos[1], b.pos[2]); extra.push(g.attributes.position.array);
}
let solidAll = cat([solid, ...extra, ...ramps]), opaqueAll = cat([opaque, ...extra]);

// ---------- 3. navegação ----------
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(solidAll, 3));
const bvh = new MeshBVH(geo);
const ray = new THREE.Ray(); const DOWN = new THREE.Vector3(0, -1, 0);
function hits(o, d, far) { ray.origin.copy(o); ray.direction.copy(d); return bvh.raycast(ray, THREE.DoubleSide).filter((h) => h.distance <= far).sort((a, b) => a.distance - b.distance); }
function blocked(a, b) { // segmento a→b livre?
  const d = new THREE.Vector3().subVectors(b, a); const len = d.length(); if (len < 1e-6) return false; d.divideScalar(len);
  ray.origin.copy(a); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide); return !!h && h.distance < len;
}
const _seg = new THREE.Line3(), _bx = new THREE.Box3(), _tp = new THREE.Vector3(), _cp = new THREE.Vector3();
function capsulaLivre(x, y, z, r) { // corpo do joelho à cabeça, igual ao do jogo
  _seg.start.set(x, y + 0.62 + r, z); _seg.end.set(x, y + 1.7 - r, z); _bx.makeEmpty(); _bx.expandByPoint(_seg.start); _bx.expandByPoint(_seg.end); _bx.min.addScalar(-r); _bx.max.addScalar(r);
  let hit = false; bvh.shapecast({ intersectsBounds: (b) => b.intersectsBox(_bx), intersectsTriangle: (tri) => { if (tri.closestPointToSegment(_seg, _tp, _cp) < r) { hit = true; return true; } return false; } }); return !hit;
}
const S = cfg.nav.step, R = cfg.nav.radius, H = cfg.nav.height;
const [x0, x1, z0, z1] = cfg.nav.bounds; const yTop = cfg.nav.yTop;
const nodes = []; const colMap = new Map();
const nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S);
const o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
const dirs8 = []; for (let i = 0; i < 8; i++) dirs8.push(new THREE.Vector3(Math.cos(i * Math.PI / 4), 0, Math.sin(i * Math.PI / 4)));
for (let ix = 0; ix <= nx; ix++) for (let iz = 0; iz <= nz; iz++) {
  const x = x0 + ix * S, z = z0 + iz * S;
  o.set(x, yTop, z);
  const hs = hits(o, DOWN, 200); const list = [];
  let lastY = Infinity;
  for (const h of hs) {
    const ny = Math.abs(h.face.normal.y); const y = h.point.y;
    if (ny < 0.7) continue;
    if (lastY - y < 0.6) continue; // lajes empilhadas: vale a de cima
    if (y < cfg.nav.yMin || y > cfg.nav.yMax) { lastY = y; continue; }
    // altura livre
    a.set(x, y + 0.6, z); b.set(x, y + H, z);
    let ok = !blocked(a, b);
    // folga lateral em duas alturas
    if (ok) ok = capsulaLivre(x, y, z, R);
    if (process.env.DBG && Math.abs(x + 2.75) < .01 && Math.abs(z - 5.75) < .01) console.log('DBG', y.toFixed(2), ny.toFixed(2), ok, hs.map((q) => q.point.y.toFixed(2)).join(' '));
    if (ok) { list.push(nodes.length); nodes.push({ x, y, z, ix, iz, e: [] }); }
    lastY = y;
  }
  if (list.length) colMap.set(ix + ',' + iz, list);
}
console.log('nós candidatos:', nodes.length);
const NB = [[1, 0], [0, 1], [1, 1], [1, -1]];
function clear(n1, n2) {
  if (!capsulaLivre((n1.x + n2.x) / 2, Math.max(n1.y, n2.y), (n1.z + n2.z) / 2, R - 0.02)) return false;
  const top = Math.max(n1.y, n2.y); for (const hh of [0.7, 1.05, 1.5]) { a.set(n1.x, top + hh, n1.z); b.set(n2.x, top + hh, n2.z); if (blocked(a, b) || blocked(b, a)) return false; }
  // precisa haver chão no meio (não pular vãos)
  a.set((n1.x + n2.x) / 2, Math.max(n1.y, n2.y) + 0.6, (n1.z + n2.z) / 2);
  const h = hits(a, DOWN, 1.3); return h.length > 0;
}
for (let i = 0; i < nodes.length; i++) {
  const n = nodes[i];
  for (const [dx, dz] of NB) {
    const l = colMap.get((n.ix + dx) + ',' + (n.iz + dz)); if (!l) continue;
    for (const j of l) {
      const m = nodes[j]; if (Math.abs(m.y - n.y) > cfg.nav.maxStep * (dx && dz ? 1.42 : 1)) continue;
      if (dx && dz) { // diagonal só com os dois vizinhos retos
        const c1 = colMap.get((n.ix + dx) + ',' + n.iz), c2 = colMap.get(n.ix + ',' + (n.iz + dz));
        const near = (l2) => l2 && l2.some((k) => Math.abs(nodes[k].y - n.y) < cfg.nav.maxStep);
        if (!near(c1) || !near(c2)) continue;
      }
      if (clear(n, m)) { n.e.push(j); m.e.push(i); }
    }
  }
}
// frestas no piso (soleiras sem laje, vãos em parede fina): liga por cima e cria um remendo de chão na colisão
const patches = []; let skips = 0;
const nearY = (l, y) => l && l.some((k) => Math.abs(nodes[k].y - y) < cfg.nav.maxStep);
for (let i = 0; i < nodes.length; i++) {
  const n = nodes[i];
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    if (nearY(colMap.get((n.ix + dx) + ',' + (n.iz + dz)), n.y)) continue;
    for (let k = 2; k <= 4; k++) {
      const l = colMap.get((n.ix + k * dx) + ',' + (n.iz + k * dz)); if (!l) continue;
      let done = false;
      for (const j of l) {
        const m = nodes[j]; if (Math.abs(m.y - n.y) > 0.3 || n.e.includes(j)) continue;
        let ok = true; const top = Math.max(n.y, m.y);
        for (const off of [0, 0.22, -0.22]) for (const hh of [0.7, 1.05, 1.5]) { a.set(n.x + dz * off, top + hh, n.z + dx * off); b.set(m.x + dz * off, top + hh, m.z + dx * off); if (blocked(a, b) || blocked(b, a)) { ok = false; break; } }
        if (ok) for (let q = 1; q < k * 2; q++) { const f = q / (k * 2); if (!capsulaLivre(n.x + (m.x - n.x) * f, top, n.z + (m.z - n.z) * f, R - 0.02)) { ok = false; break; } }
        if (!ok) continue;
        // não pode haver um buraco fundo no meio (vazio de escada, pátio)
        a.set((n.x + m.x) / 2, top + 0.6, (n.z + m.z) / 2); const hd = hits(a, DOWN, 30); const drop = hd.length ? top - hd[0].point.y : 99;
        if (drop > 0.45 && k > 2) continue;
        n.e.push(j); m.e.push(i); skips++; done = true;
        const cx = (n.x + m.x) / 2, cz = (n.z + m.z) / 2, y = Math.min(n.y, m.y), hw = 0.4, hl = S * (k / 2 + 0.3);
        const ax = dx ? hl : hw, az = dz ? hl : hw;
        patches.push(new Float32Array([cx - ax, y, cz - az, cx - ax, y, cz + az, cx + ax, y, cz + az, cx - ax, y, cz - az, cx + ax, y, cz + az, cx + ax, y, cz - az]));
      }
      if (done) break;
    }
  }
}
console.log('frestas ligadas:', skips);
solidAll = cat([solidAll, ...patches]);
fs.writeFileSync(path.join(outDir, cfg.id + '-col.bin'), Buffer.from(solidAll.buffer));
fs.writeFileSync(path.join(outDir, cfg.id + '-los.bin'), Buffer.from(opaqueAll.buffer));
console.log('colisão:', solidAll.length / 9, 'triângulos | visão:', opaqueAll.length / 9);
// componentes
const comp = new Int32Array(nodes.length).fill(-1); const sizes = [];
for (let i = 0; i < nodes.length; i++) { if (comp[i] >= 0) continue; const c = sizes.length; let s = 0; const st = [i]; comp[i] = c; while (st.length) { const k = st.pop(); s++; for (const j of nodes[k].e) if (comp[j] < 0) { comp[j] = c; st.push(j); } } sizes.push(s); }
const order = sizes.map((s, i) => [s, i]).sort((p, q) => q[0] - p[0]);
console.log('componentes (maiores):', order.slice(0, 8).map((p) => p[0]).join(', '), '| total', sizes.length);
const main = order[0][1];
fs.writeFileSync(path.join(cfg.debug, 'nodes-' + cfg.id + '.json'), JSON.stringify(nodes.map((n, i) => [n.x, +n.y.toFixed(2), n.z, order.findIndex((p) => p[1] === comp[i]), n.e.length])));
// desenho de conferência
const SC = cfg.nav.debugScale || 16; const [vx0, vx1, vz0, vz1] = cfg.nav.view || [x0, x1, z0, z1]; const W = Math.round((vx1 - vx0) * SC) + 20, Hh = Math.round((vz1 - vz0) * SC) + 20;
const bands = cfg.nav.bands;
for (const band of bands) {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}"><rect width="100%" height="100%" fill="#fff"/>`;
  const pal = ['#1b9e77', '#d95f02', '#7570b3', '#e7298a', '#66a61e', '#e6ab02', '#a6761d', '#666'];
  nodes.forEach((n, i) => {
    if (n.y < band.y[0] || n.y >= band.y[1]) return;
    const rk = order.findIndex((p) => p[1] === comp[i]);
    const col = rk === 0 ? '#2a7' : (rk < 8 ? pal[rk] : '#bbb');
    svg += `<circle cx="${(n.x - vx0) * SC + 10}" cy="${(n.z - vz0) * SC + 10}" r="${rk === 0 ? 1.9 : 1.6}" fill="${col}"/>`;
  });
  if (band.cut !== undefined) { // corte das paredes na altura dos olhos
    const A = solidAll; const hy = band.cut; let d = '';
    for (let t = 0; t < A.length; t += 9) {
      const ys = [A[t + 1], A[t + 4], A[t + 7]]; if (Math.min(...ys) > hy || Math.max(...ys) < hy) continue;
      const pts = [];
      for (let k = 0; k < 3; k++) { const i1 = t + k * 3, i2 = t + ((k + 1) % 3) * 3; const y1 = A[i1 + 1], y2 = A[i2 + 1]; if ((y1 - hy) * (y2 - hy) < 0) { const f = (hy - y1) / (y2 - y1); pts.push([A[i1] + (A[i2] - A[i1]) * f, A[i1 + 2] + (A[i2 + 2] - A[i1 + 2]) * f]); } }
      if (pts.length === 2) d += `M${((pts[0][0] - vx0) * SC + 10).toFixed(1)} ${((pts[0][1] - vz0) * SC + 10).toFixed(1)}L${((pts[1][0] - vx0) * SC + 10).toFixed(1)} ${((pts[1][1] - vz0) * SC + 10).toFixed(1)}`;
    }
    svg += `<path d="${d}" stroke="#000" stroke-width="1.2" fill="none"/>`;
  }
  for (let gx = Math.ceil(x0 / 5) * 5; gx <= x1; gx += 5) svg += `<text x="${(gx - vx0) * SC + 10}" y="12" font-size="10" fill="#c00">${gx}</text><line x1="${(gx - vx0) * SC + 10}" y1="0" x2="${(gx - vx0) * SC + 10}" y2="${Hh}" stroke="#f3c" stroke-opacity=".15"/>`;
  for (let gz = Math.ceil(z0 / 5) * 5; gz <= z1; gz += 5) svg += `<text x="0" y="${(gz - vz0) * SC + 14}" font-size="10" fill="#c00">${gz}</text><line y1="${(gz - vz0) * SC + 10}" x1="0" y2="${(gz - vz0) * SC + 10}" x2="${W}" stroke="#f3c" stroke-opacity=".15"/>`;
  svg += `<text x="60" y="${Hh - 6}" font-size="13">${cfg.id} • ${band.name} (y ${band.y[0]} a ${band.y[1]})</text></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(cfg.debug, `nav-${cfg.id}-${band.name}.png`));
}
// grava só o componente principal
const remap = new Int32Array(nodes.length).fill(-1); const keep = [];
nodes.forEach((n, i) => { if (comp[i] === main) { remap[i] = keep.length; keep.push(n); } });
const P = new Float32Array(keep.length * 3); const E = [];
keep.forEach((n, i) => { P[i * 3] = n.x; P[i * 3 + 1] = n.y; P[i * 3 + 2] = n.z; E.push(n.e.map((j) => remap[j]).filter((j) => j >= 0)); });
fs.writeFileSync(path.join(outDir, cfg.id + '-nav.json'), JSON.stringify({ step: S, n: keep.length, p: Array.from(P, (q) => Math.round(q * 100) / 100), e: E }));
console.log('nav final:', keep.length, 'nós');

// ---------- 4. GLB visual enxuto ----------
if (!process.argv.includes('--so-nav')) {
  for (const n of root.listNodes()) { const ex = n.getExtras(); if (ex && ex.hidden) { delete ex.hidden; n.setExtras(ex); } }
  await doc.transform(dedup(), flatten(), join({ keepNamed: false }), weld(), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }));
  const outGlb = path.join(outDir, cfg.id + '.glb');
  await io.write(outGlb, doc);
  const d2 = await io.read(outGlb); let prims = 0, tris = 0;
  for (const m of d2.getRoot().listMeshes()) for (const p of m.listPrimitives()) { prims++; const ix = p.getIndices(); tris += (ix ? ix.getCount() : p.getAttribute('POSITION').getCount()) / 3; }
  console.log('GLB visual:', (fs.statSync(outGlb).size / 1048576).toFixed(2), 'MB |', prims, 'peças |', tris, 'triângulos');
}
