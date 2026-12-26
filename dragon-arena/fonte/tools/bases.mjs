import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa); const nav = world.nav;
console.log(mapa.setores.map((s) => `${s.nome} ${s.peso}`).join(' | '));
const cands = []; for (let x = -19; x <= 19; x += 2) for (let z = -20; z <= 24; z += 2) { if (x > -15 && x < 15 && z > -14 && z < 18) continue; const n = nav.nearest(x, 0, z, 1.2); if (n < 0 || Math.abs(nav.y(n)) > 0.4) continue; if (mapa.setorNo[n] >= 0) continue; cands.push({ x, z, n, f: mapa.campo(n) }); }
const tempo = (c, s) => { let t = 1e9; const l = s.nos; for (let k = 0; k < l.length; k += 7) t = Math.min(t, c.f[l[k]]); return t / 4; }; // até a borda do setor
for (const c of cands) c.t = mapa.setores.map((s) => tempo(c, s));
const res = [];
for (let i = 0; i < cands.length; i++) for (let j = i + 1; j < cands.length; j++) { const a = cands[i], b = cands[j]; if (Math.hypot(a.x - b.x, a.z - b.z) < 36) continue; let wa = 0, wb = 0, dif = 0, mn = 99; mapa.setores.forEach((s, k) => { const d = a.t[k] - b.t[k]; if (Math.abs(d) < 0.75) { wa += s.peso / 2; wb += s.peso / 2; } else if (d < 0) wa += s.peso; else wb += s.peso; dif += s.peso * d; mn = Math.min(mn, a.t[k], b.t[k]); }); res.push({ a, b, wa, wb, dif, sc: Math.abs(wa - wb) + Math.abs(dif) / 20 }); }
res.sort((p, q) => p.sc - q.sc);
for (const r of res.slice(0, 8)) console.log(`A(${r.a.x},${r.a.z}) B(${r.b.x},${r.b.z}) perto A ${r.wa} B ${r.wb} | Σpeso×Δt ${r.dif.toFixed(0)} | tA ${r.a.t.map((t) => t.toFixed(0)).join(' ')} | tB ${r.b.t.map((t) => t.toFixed(0)).join(' ')}`);
const sn = res.find((r) => Math.abs(r.a.x) < 3 && Math.abs(r.b.x - 5) < 3 && r.a.z < 0 !== r.b.z < 0); if (sn) console.log('norte/sul atual ~', sn.wa, sn.wb, sn.dif.toFixed(0));
