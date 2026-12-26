// Mundo físico: colisão, linha de visão e navegação. Sem nada de tela (roda igual no navegador e no teste).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { C } from './config.js';

const _ray = new THREE.Ray(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _box = new THREE.Box3(), _seg = new THREE.Line3();
const _tp = new THREE.Vector3(), _cp = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

function bvhDe(buf) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf), 3)); return new MeshBVH(g, { maxLeafTris: 8 }); }

export class Nav {
  constructor(buf) {
    const dv = new DataView(buf); const n = this.n = dv.getUint32(0, true); const m = dv.getUint32(4, true);
    this.p = new Float32Array(buf, 8, n * 3); this.off = new Uint32Array(buf, 8 + n * 12, n + 1); this.adj = new Uint16Array(buf, 8 + n * 12 + (n + 1) * 4, m);
    this.cell = new Map();
    for (let i = 0; i < n; i++) { const k = this.key(this.p[i * 3], this.p[i * 3 + 2]); let l = this.cell.get(k); if (!l) this.cell.set(k, l = []); l.push(i); }
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.stamp = new Uint32Array(n); this.closed = new Uint32Array(n); this.tick = 0;
    this.heap = new Int32Array(n * 12); this.heapF = new Float32Array(n * 12);
  }
  // retira as ligações que cruzam um segmento (grade ou pilar que a malha deixou passar)
  corta(x1, z1, x2, z2) {
    const { p, off, adj } = this; const cruza = (ax, az, bx, bz) => { const d = (bx - ax) * (z2 - z1) - (bz - az) * (x2 - x1); if (Math.abs(d) < 1e-9) return false; const t = ((x1 - ax) * (z2 - z1) - (z1 - az) * (x2 - x1)) / d, u = ((x1 - ax) * (bz - az) - (z1 - az) * (bx - ax)) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
    const lx = Math.min(x1, x2) - 0.6, hx = Math.max(x1, x2) + 0.6, lz = Math.min(z1, z2) - 0.6, hz = Math.max(z1, z2) + 0.6; let n = 0;
    for (let i = 0; i < this.n; i++) { const ax = p[i * 3], az = p[i * 3 + 2]; if (ax < lx || ax > hx || az < lz || az > hz) continue; for (let k = off[i]; k < off[i + 1]; k++) { const j = adj[k]; if (j !== i && cruza(ax, az, p[j * 3], p[j * 3 + 2])) { adj[k] = i; n++; } } }
    return n;
  }
  key(x, z) { return Math.round(x * 2) * 4096 + Math.round(z * 2); }
  x(i) { return this.p[i * 3]; } y(i) { return this.p[i * 3 + 1]; } z(i) { return this.p[i * 3 + 2]; }
  pos(i, out = new THREE.Vector3()) { return out.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  nearest(x, y, z, maxR = 3) {
    let best = -1, bd = 1e9; const r = Math.ceil(maxR * 2);
    const cx = Math.round(x * 2), cz = Math.round(z * 2);
    for (let ring = 0; ring <= r; ring++) {
      for (let dx = -ring; dx <= ring; dx++) for (let dz = -ring; dz <= ring; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
        const l = this.cell.get((cx + dx) * 4096 + (cz + dz)); if (!l) continue;
        for (const i of l) { const ex = this.p[i * 3] - x, ey = (this.p[i * 3 + 1] - y) * 2.2, ez = this.p[i * 3 + 2] - z; const d = ex * ex + ey * ey + ez * ez; if (d < bd) { bd = d; best = i; } }
      }
      if (best >= 0 && ring * 0.5 > Math.sqrt(bd) + 0.5) break;
    }
    return best;
  }
  // A* com heap binário; devolve lista de índices (ou null)
  path(a, b, maxExpand = 1e9) {
    if (a < 0 || b < 0) return null; if (a === b) return [a];
    const { p, g, from, stamp, closed, heap, heapF, off, adj } = this; const t = ++this.tick;
    const bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2];
    const h = (i) => { const dx = p[i * 3] - bx, dy = (p[i * 3 + 1] - by) * 1.5, dz = p[i * 3 + 2] - bz; return Math.sqrt(dx * dx + dy * dy + dz * dz); };
    let hn = 0;
    const push = (i, f) => { let k = hn++; while (k > 0) { const q = (k - 1) >> 1; if (heapF[q] <= f) break; heap[k] = heap[q]; heapF[k] = heapF[q]; k = q; } heap[k] = i; heapF[k] = f; };
    const pop = () => { const top = heap[0]; const li = heap[--hn], lf = heapF[hn]; let k = 0; for (;;) { let c = k * 2 + 1; if (c >= hn) break; if (c + 1 < hn && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= lf) break; heap[k] = heap[c]; heapF[k] = heapF[c]; k = c; } heap[k] = li; heapF[k] = lf; return top; };
    g[a] = 0; from[a] = -1; stamp[a] = t; push(a, h(a)); let exp = 0;
    while (hn > 0) {
      const i = pop(); if (closed[i] === t) continue; closed[i] = t;
      if (i === b) { const out = []; let k = b; while (k >= 0) { out.push(k); k = from[k]; } return out.reverse(); }
      if (++exp > maxExpand || hn > heap.length - 16) break;
      const ix = p[i * 3], iy = p[i * 3 + 1], iz = p[i * 3 + 2];
      for (let e = off[i]; e < off[i + 1]; e++) {
        const j = adj[e]; if (closed[j] === t) continue;
        const dx = p[j * 3] - ix, dy = p[j * 3 + 1] - iy, dz = p[j * 3 + 2] - iz; const ng = g[i] + Math.sqrt(dx * dx + dy * dy * 2 + dz * dz);
        if (stamp[j] !== t || ng < g[j]) { g[j] = ng; from[j] = i; stamp[j] = t; push(j, ng + h(j)); }
      }
    }
    return null;
  }
  // campo de distâncias (Dijkstra) a partir de um conjunto de nós; usado para "quanto falta até X"
  field(sources) {
    const n = this.n, { p, off, adj } = this; const d = new Float32Array(n).fill(1e9);
    const heap = new Int32Array(n * 12), heapF = new Float32Array(n * 12); let hn = 0;
    const push = (i, f) => { let k = hn++; while (k > 0) { const q = (k - 1) >> 1; if (heapF[q] <= f) break; heap[k] = heap[q]; heapF[k] = heapF[q]; k = q; } heap[k] = i; heapF[k] = f; };
    const pop = () => { const top = heap[0]; const li = heap[--hn], lf = heapF[hn]; let k = 0; for (;;) { let c = k * 2 + 1; if (c >= hn) break; if (c + 1 < hn && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= lf) break; heap[k] = heap[c]; heapF[k] = heapF[c]; k = c; } heap[k] = li; heapF[k] = lf; return top; };
    for (const s of sources) if (s >= 0) { d[s] = 0; push(s, 0); }
    while (hn > 0) {
      const f = heapF[0]; const i = pop(); if (f > d[i] + 1e-6) continue;
      for (let e = off[i]; e < off[i + 1]; e++) { const j = adj[e]; const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2]; const nd = d[i] + Math.sqrt(dx * dx + dy * dy + dz * dz); if (nd < d[j] - 1e-6 && hn < heap.length - 4) { d[j] = nd; push(j, nd); } }
    }
    return d;
  }
}

export class World {
  constructor({ col, los, nav }) { this.col = bvhDe(col); this.los = bvhDe(los); this.nav = new Nav(nav); }
  raySolid(o, d, far) { _ray.origin.copy(o); _ray.direction.copy(d); const h = this.col.raycastFirst(_ray, THREE.DoubleSide); return h && h.distance <= far ? h : null; }
  // linha de visão entre dois pontos (vidro não tapa a visão)
  ve(a, b) { _v.subVectors(b, a); const len = _v.length(); if (len < 1e-4) return true; _ray.origin.copy(a); _ray.direction.copy(_v).divideScalar(len); const h = this.los.raycastFirst(_ray, THREE.DoubleSide); return !h || h.distance >= len - 0.05; }
  // tiro livre entre dois pontos (vidro tapa)
  livre(a, b) { _v.subVectors(b, a); const len = _v.length(); if (len < 1e-4) return true; _ray.origin.copy(a); _ray.direction.copy(_v).divideScalar(len); const h = this.col.raycastFirst(_ray, THREE.DoubleSide); return !h || h.distance >= len - 0.05; }
  // chão sob os pés: procura de (y+sobe) até (y-desce)
  chao(x, y, z, sobe = 0.6, desce = 0.6) { _ray.origin.set(x, y + sobe, z); _ray.direction.copy(DOWN); const h = this.col.raycastFirst(_ray, THREE.DoubleSide); if (!h || h.distance > sobe + desce) return null; return h.point.y; }
  // empurra a cápsula (do joelho à cabeça) para fora das paredes; só na horizontal
  colide(pos, raio = C.RADIUS) {
    const y0 = pos.y + 0.62 + raio, y1 = pos.y + C.HEIGHT - raio;
    for (let it = 0; it < 3; it++) {
      _seg.start.set(pos.x, y0, pos.z); _seg.end.set(pos.x, y1, pos.z);
      _box.makeEmpty(); _box.expandByPoint(_seg.start); _box.expandByPoint(_seg.end); _box.min.addScalar(-raio); _box.max.addScalar(raio);
      let moved = false;
      this.col.shapecast({
        intersectsBounds: (b) => b.intersectsBox(_box),
        intersectsTriangle: (tri) => {
          const d = tri.closestPointToSegment(_seg, _tp, _cp);
          if (d < raio) { _v2.subVectors(_cp, _tp); _v2.y = 0; const l = _v2.length(); if (l < 1e-5) return; _v2.multiplyScalar((raio - d) / l); _seg.start.add(_v2); _seg.end.add(_v2); moved = true; }
        },
      });
      pos.x = _seg.start.x; pos.z = _seg.start.z; if (!moved) break;
    }
  }
}
