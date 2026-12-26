// Mockup de tela (não publica nada): desenha a proposta de dois direcionais por cima do jogo local.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
await p.evaluate(() => { localStorage.setItem('dragon-arena:manualVisto', 'true'); __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }); await dorme(600);
await p.evaluate(() => { __J.pausado = true; for (let i = 0; i < 260; i++) __J.passo(); __J.pausado = false; }); await dorme(900);
await p.evaluate(() => {
  __J.pausado = true; document.querySelector('#botoes').style.display = 'none'; document.querySelector('#h-aviso').classList.remove('on'); document.querySelector('#joy').style.display = 'none'; const J = document.querySelector('#jogo');
  const eq = '#ff6a2b', adv = '#c9efff';
  const st = document.createElement('style'); st.textContent = `
   .mk{position:absolute;border-radius:50%;display:grid;place-items:center;color:#eaf2ff;background:radial-gradient(circle at 35% 28%,#5d74a8,#283a66 60%,#141e3a);box-shadow:0 5px 0 #070d1d,0 8px 14px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.35),0 0 0 2px ${eq};opacity:.92;transform:translate(50%,50%)}
   .mk svg{width:52%;height:52%}
   .pad{position:absolute;width:124px;height:124px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.1),rgba(255,255,255,.22));border:3px solid ${eq};box-shadow:0 0 14px rgba(255,106,43,.45)}
   .pad i{position:absolute;left:50%;top:50%;width:54px;height:54px;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 4px 8px rgba(0,0,0,.5)}
   .pad b{position:absolute;font:900 11px Nunito;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap}
   #h-obj{display:none!important}#h-placar,#h-modo,#h-estado{visibility:hidden!important}
   .pl{position:absolute;left:50%;top:6px;transform:translateX(-50%);display:flex;align-items:stretch;gap:0;border-radius:16px;background:linear-gradient(#22345e,#0d1830);box-shadow:0 5px 0 #050a16,0 9px 16px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.28);overflow:hidden;font-family:Nunito;font-weight:900}
   .pl .t{display:flex;align-items:center;gap:7px;padding:5px 12px;min-width:118px} .pl .t img{width:34px;height:34px;object-fit:contain} .pl .t small{display:block;font-size:10.5px;letter-spacing:.06em;opacity:.95} .pl .t b{font:900 22px Cinzel;line-height:1}
   .pl .rel{display:grid;place-items:center;padding:0 12px;font:900 24px Cinzel;color:#ffd98a;background:rgba(0,0,0,.28)}
   .pl .eu{background:linear-gradient(rgba(255,106,43,.55),rgba(255,106,43,.22));box-shadow:inset 0 0 0 2px ${eq}} .pl .eu small::after{content:' · VOCÊ';color:#fff}
   .set{position:absolute;left:10px;top:48px;width:150px;display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
   .set i{font:900 10.5px Nunito;font-style:normal;text-align:center;border-radius:7px;padding:3px 0;color:#fff;background:rgba(120,130,150,.6);box-shadow:0 2px 0 rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3);text-shadow:0 1px 2px #000}
   .ar{position:absolute;left:10px;top:124px;width:150px;font:900 11px Nunito;background:rgba(6,12,28,.72);border-radius:9px;padding:4px 8px;display:flex;justify-content:space-between}
   .dica{position:absolute;left:50%;top:58px;transform:translateX(-50%);font:800 11.5px Nunito;background:rgba(6,12,28,.72);border-left:4px solid #f2c66a;border-radius:10px;padding:5px 10px;white-space:nowrap;letter-spacing:0}`; document.head.appendChild(st);
  const add = (h) => { const d = document.createElement('div'); d.innerHTML = h; J.appendChild(d.firstElementChild); };
  // placar com volume: a sua equipe sempre à direita
  add(`<div class="pl"><div class="t" style="color:${adv}"><img src="assets/equipes/gelo-p.webp"><div><small>GELO</small><b>55</b></div></div><div class="rel">2:54</div><div class="t eu" style="color:#ffd9c4;justify-content:flex-end;text-align:right"><div><small>FOGO</small><b>0</b></div><img src="assets/equipes/fogo-p.webp"></div></div>`);
  // setores compactos no canto de cima, longe do direcional
  const S = [['J. oeste', 0], ['Q. oeste', -1], ['Ala leste', -1], ['Ala oeste', -1], ['J. interno', -1], ['J. leste', 1], ['Vestíbulo', -1], ['Q. sul', -1], ['Salas', -1]];
  add(`<div class="set">${S.map(([n, d]) => `<i style="${d === 0 ? 'background:' + eq : d === 1 ? 'background:' + adv + ';color:#0a1226;text-shadow:none' : ''}">${n}</i>`).join('')}</div>`);
  add(`<div class="ar"><span style="color:${eq}">Fogo 14%</span><span style="color:${adv}">Gelo 19%</span></div>`);
  add(`<div class="dica">Entre na casa ou vá para um dos jardins laterais.</div>`);
  // direcional esquerdo: andar
  add(`<div class="pad" style="left:42px;bottom:48px"><i style="background:radial-gradient(circle at 35% 30%,#fff,#9fc2ff 60%,#3b62b8)"></i><b style="left:50%;top:6px;transform:translateX(-50%)">▲</b><b style="left:50%;bottom:6px;transform:translateX(-50%)">▼</b><b style="left:8px;top:50%;transform:translateY(-50%)">◀</b><b style="right:8px;top:50%;transform:translateY(-50%)">▶</b></div>`);
  // direcional direito: girar (centro a 104 px da direita e 96 px de baixo)
  add(`<div class="pad" style="right:42px;bottom:48px"><i style="background:radial-gradient(circle at 35% 30%,#fff,#ffe19a 60%,#b9852f)"></i><b style="left:8px;top:50%;transform:translateY(-50%)">↺</b><b style="right:8px;top:50%;transform:translateY(-50%)">↻</b><b style="left:50%;bottom:5px;transform:translateX(-50%)">180°</b><b style="left:17px;bottom:20px">135°</b><b style="right:17px;bottom:20px">135°</b></div>`);
  const ic = { tiro: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v4 M12 18v4 M2 12h4 M18 12h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', esc: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8 3v6.2c0 4.8-3.3 8.4-8 9.8-4.7-1.4-8-5-8-9.8V5.5z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M12 6.5v11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', mao: '<svg viewBox="0 0 24 24"><path d="M8 12V6a2 2 0 014 0v5 M12 11V5a2 2 0 014 0v7 M16 12V8a2 2 0 014 0v7a6 6 0 01-6 6h-2a6 6 0 01-5-3l-3-5a2 2 0 013-2l1 1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', mapa: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>', balao: '<svg viewBox="0 0 24 24"><path d="M4 5h16a1.500 1.500 0 011.500 1.500v9a1.500 1.500 0 01-1.500 1.500h-8l-5 4v-4H4a1.500 1.500 0 01-1.500-1.500v-9A1.500 1.500 0 014 5z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M7.500 9.500h9 M7.500 13h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' };
  // anel regular em volta do direcional: cinco botões de 48 em 48 graus, todos com o centro a 106 px do centro do direcional
  const cx = 104, cy = 110, R = 106; const pos = (ang, r = R) => `right:${Math.round(cx - Math.cos(ang * Math.PI / 180) * r)}px;bottom:${Math.round(cy + Math.sin(ang * Math.PI / 180) * r)}px`;
  add(`<div style="position:absolute;right:${cx - R}px;bottom:${cy - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%;border:1.500px dashed rgba(255,255,255,.28);pointer-events:none"></div>`);
  const peq = 'width:46px;height:46px';
  add(`<div class="mk" style="${pos(42)};${peq}">${ic.mapa}</div>`);
  add(`<div class="mk" style="${pos(90)};${peq}">${ic.balao}</div>`);
  add(`<div class="mk" style="${pos(138)};${peq};background:radial-gradient(circle at 35% 28%,#fff1b8,#f2c66a 55%,#9c6a16);color:#2a1a04">${ic.mao}</div>`);
  add(`<div class="mk" style="${pos(186, 112)};width:72px;height:72px;background:radial-gradient(circle at 35% 28%,#ffb08e,#f0502c 55%,#8f1f0c);box-shadow:0 6px 0 #4a0f05,0 10px 16px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.5)">${ic.tiro}</div>`);
  add(`<div class="mk" style="${pos(234)};${peq}">${ic.esc}</div>`);
  // engrenagem de verdade no lugar do "sol"
  const g = document.querySelector('[data-btn=ajustes]'); g.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>';
});
await dorme(300); await p.screenshot({ path: 'debug/Dragon-Arena-mockup-dois-direcionais.png' });
await p.evaluate(() => {
  const J = document.querySelector('#jogo'), m = __J.partida, nav = m.world.nav, mp = m.mapa, eq = '#ff6a2b', adv = '#c9efff';
  const dono = {}; mp.setores.forEach((S, i) => { if (S.nome === 'Jardim oeste') dono[i] = 0; if (S.nome === 'Jardim leste') dono[i] = 1; });
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < nav.n; i++) { x0 = Math.min(x0, nav.x(i)); x1 = Math.max(x1, nav.x(i)); z0 = Math.min(z0, nav.z(i)); z1 = Math.max(z1, nav.z(i)); }
  const W = 520, H = Math.round(W * (z1 - z0) / (x1 - x0)); const k = W / (x1 - x0);
  const faz = (andar) => { const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const g = c.getContext('2d'); g.scale(2, 2); const cen = {};
    for (let i = 0; i < nav.n; i++) { const y = nav.y(i); if ((andar === 0) !== (y < 3)) continue; const s = mp.setorNo[i]; const d = dono[s]; g.fillStyle = s < 0 ? 'rgba(150,165,195,.22)' : (d === 0 ? 'rgba(255,106,43,.85)' : d === 1 ? 'rgba(201,239,255,.9)' : 'rgba(205,215,240,.8)'); const X = (nav.x(i) - x0) * k, Z = (nav.z(i) - z0) * k; g.fillRect(X - 1.6, Z - 1.6, 3.6, 3.6); if (s >= 0) { const q = cen[s] || (cen[s] = [0, 0, 0]); q[0] += X; q[1] += Z; q[2]++; } }
    g.font = '900 15px Nunito'; g.textAlign = 'center'; for (const s in cen) { const q = cen[s]; if (q[2] < 40) continue; const S = mp.setores[s]; const X = q[0] / q[2], Z = q[1] / q[2]; g.lineWidth = 3; g.strokeStyle = 'rgba(6,12,28,.9)'; g.strokeText(S.nome, X, Z - 2); g.strokeText(S.peso + '%', X, Z + 15); g.fillStyle = '#fff'; g.fillText(S.nome, X, Z - 2); g.fillStyle = '#ffd98a'; g.fillText(S.peso + '%', X, Z + 15); }
    // você e os aliados
    for (const c of m.ch) { if (c.time !== m.humano.time) continue; const noAndar = (c.pos.y < 3) === (andar === 0); if (!noAndar) continue; const X = (c.pos.x - x0) * k, Z = (c.pos.z - z0) * k; g.beginPath(); g.arc(X, Z, c === m.humano ? 10 : 7, 0, 7); g.fillStyle = c === m.humano ? '#fff' : eq; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0a1226'; g.stroke(); }
    return c.toDataURL(); };
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;perspective:900px;z-index:5';
  d.innerHTML = `<div style="display:flex;gap:14px;align-items:center;transform:rotateX(20deg) translateY(14px);transform-style:preserve-3d;background:rgba(6,12,28,.5);padding:12px 16px 8px;border-radius:18px;border:2px solid rgba(255,255,255,.3);box-shadow:0 12px 0 rgba(4,8,20,.5),0 22px 28px rgba(0,0,0,.45)">
    <div style="text-align:center"><img src="${faz(0)}" style="width:${W * 0.5}px;display:block"><div style="font:900 11px Nunito;margin-top:4px;text-shadow:0 1px 3px #000">TÉRREO E JARDINS</div></div>
    <div style="text-align:center"><img src="${faz(1)}" style="width:${W * 0.5}px;display:block"><div style="font:900 11px Nunito;margin-top:4px;text-shadow:0 1px 3px #000">PISO DE CIMA</div></div></div>`;
  J.appendChild(d); document.querySelector('.dica').style.display = 'none'; document.querySelector('#mira').style.display = 'none';
  const b = [...document.querySelectorAll('.mk')][0]; b.style.boxShadow = '0 1px 0 #070d1d,inset 0 3px 8px rgba(0,0,0,.6),0 0 0 3px #fff'; b.style.transform = 'translate(50%,50%) translateY(4px)';
});
await dorme(400); await p.screenshot({ path: 'debug/Dragon-Arena-mockup-planta.png' }); await b.close(); console.log('ok');
