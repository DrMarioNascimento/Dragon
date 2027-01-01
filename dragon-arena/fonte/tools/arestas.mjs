// Confere cada ligação da malha de caminhos com o corpo do personagem: anda de um nó ao vizinho com a mesma colisão do jogo e vê se chega.
import fs from 'node:fs'; import * as THREE from 'three'; import { World } from '../src/world.js'; import casa from '../src/maps/casa.js'; import { Mapa } from '../src/sim.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); new Mapa(world, casa); const nav = world.nav;
let tot = 0, ruins = []; const p = new THREE.Vector3();
for (let i = 0; i < nav.n; i++) for (let e = nav.off[i]; e < nav.off[i + 1]; e++) { const j = nav.adj[e]; if (j === i) continue; tot++;
  nav.pos(i, p); world.colide(p); const desvioIni = Math.hypot(p.x - nav.x(i), p.z - nav.z(i)); let ok = false;
  for (let s = 0; s < 60; s++) { const dx = nav.x(j) - p.x, dz = nav.z(j) - p.z, d = Math.hypot(dx, dz); if (d < 0.3) { ok = true; break; } p.x += dx / d * 0.13; p.z += dz / d * 0.13; world.colide(p); const g = world.chao(p.x, p.y, p.z, 0.6, 0.55); if (g !== null) p.y = g; }
  if (!ok) ruins.push([i, j, nav.x(i), nav.y(i), nav.z(i), nav.x(j), nav.y(j), nav.z(j), +desvioIni.toFixed(2)]); }
console.log('ligações', tot, '· que o corpo não atravessa', ruins.length, '· nós', nav.n);
const nos = new Set(ruins.map((r) => r[1])); const G = {}; for (const r of ruins) { const k = `${Math.round(r[2] / 2) * 2},${r[3].toFixed(1)},${Math.round(r[4] / 2) * 2}`; G[k] = (G[k] || 0) + 1; }
console.log(Object.entries(G).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => k + ' ×' + v).join(' | '));
// nós em que o corpo nem cabe (fica empurrado para longe do ponto)
let fora = 0; for (let i = 0; i < nav.n; i++) { nav.pos(i, p); world.colide(p); if (Math.hypot(p.x - nav.x(i), p.z - nav.z(i)) > 0.3) fora++; } console.log('nós onde o corpo não cabe:', fora);
fs.writeFileSync('/tmp/arestas.json', JSON.stringify(ruins));
