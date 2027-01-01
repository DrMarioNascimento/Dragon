// Mãos na arma: fotos em terceira pessoa (parado, andando, correndo, mirando para cima e para baixo) e em primeira pessoa, com as quatro armas.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const dorme = (ms) => new Promise((r) => setTimeout(r, ms)); const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const er = []; p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') er.push(m.text()); });
const U = 'http://localhost:8765/site/index.html'; await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dragon-arena:manualVisto', 'true'); }); await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
const so = process.argv[2] || 'tudo'; const esconde = ['#h-topo', '#h-obj', '#h-dica', '#h-feed', '#botoes', '#joy', '#mira', '#h-cargas', '#h-aviso'];
const comeca = async (tipo) => { await p.evaluate((tipo) => { __J.ajustes.armaTipo = tipo; __J.aplica(); __J.tComeca = 0; if (__J.partida) __J.sai(); __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }, tipo); await dorme(500); await p.evaluate((esconde) => { __J.pausado = true; let k = 0; while (__J.partida.fase !== 'jogo' && k++ < 400) __J.passo(); for (const s of esconde) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; } }, esconde); };
if (so !== '3') for (const tipo of ['fuzil', 'compacta', 'carabina', 'estelar']) { await comeca(tipo); await p.evaluate(() => { __J.pausado = false; }); await dorme(500); await p.screenshot({ path: `debug/maos-1p-${tipo}.png` }); }
if (so !== '1') {
  await comeca('fuzil');
  // câmera livre em volta de um aliado; a cena recebe a visão que o teste mandar
  await p.evaluate(() => { const c = __J.cena, d0 = c.desenha.bind(c); c.desenha = (dt, v) => d0(window.__dt || 0, window.__v || v); });
  const casos = [['parado', 0, 0], ['andando', 2, 0], ['correndo', 6.5, 0], ['cima', 0, 0.5], ['baixo', 0, -0.5]];
  for (const [nome, vel, pitch] of casos) for (const [ang, ad] of [['frente', 0.5], ['lado', 1.6], ['costas', 2.7], ['esq', -1.3]]) {
    await p.evaluate((vel, pitch, ad) => { const m = __J.partida, a = m.ch.find((c) => c.time === m.humano.time && c !== m.humano); a.vel.x = -Math.sin(a.yaw) * vel; a.vel.z = -Math.cos(a.yaw) * vel; a.pitch = pitch; const DIST = 1.25; const f = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) }; const an = a.yaw + ad; window.__v = { primeira: false, livre: { pos: { x: a.pos.x - Math.sin(an) * DIST, y: a.pos.y + 1.45, z: a.pos.z - Math.cos(an) * DIST }, olha: { x: a.pos.x, y: a.pos.y + 1.15, z: a.pos.z } } }; __J.cena.cam.position.copy(window.__v.livre.pos); window.__v.livre.pos = __J.cena.cam.position.clone(); window.__v.livre.olha = new __J.cena.cam.position.constructor(a.pos.x, a.pos.y + 1.15, a.pos.z); window.__dt = 0.016; }, vel, pitch, ad);
    await dorme(vel ? 420 : 250); await p.evaluate(() => { window.__dt = 0; }); await dorme(120); await p.screenshot({ path: `debug/maos-3p-${nome}-${ang}.png`, clip: { x: 212, y: 0, width: 420, height: 390 } });
  }
}
console.log(er.join(' | ') || 'sem erros'); await b.close();
