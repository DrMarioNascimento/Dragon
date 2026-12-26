import fs from 'node:fs'; import * as THREE from 'three'; import { World } from '../src/world.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f.split('?')[0]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const w = new World({ col: ab(casa.arquivos.col), los: ab(casa.arquivos.los), nav: ab(casa.arquivos.nav) });
const [x0, z0, x1, z1] = process.argv.slice(2).map(Number);
for (let k = 0; k <= 16; k++) { const x = x0 + (x1 - x0) * k / 16, z = z0 + (z1 - z0) * k / 16; const linha = []; for (const y of [2.2, 1.2, 0.75]) { const h = w.raySolid(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), 4); linha.push(h ? (y - h.distance).toFixed(2) : '--'); }
  const f = w.raySolid(new THREE.Vector3(x, 0.9, z), new THREE.Vector3(x1 - x0, 0, z1 - z0).normalize(), 1.5); const n = w.nav.nearest(x, 0.5, z, 1.2); console.log(x.toFixed(2), z.toFixed(2), 'chão visto de 2.2/1.2/0.75:', linha.join(' / '), '· parede à frente (y .9):', f ? f.distance.toFixed(2) : '-', '· nó', n, n >= 0 ? w.nav.y(n).toFixed(2) : ''); }
