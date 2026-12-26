// Quanto da tela a arma ocupa e se ela entra na área da mira. uso: node tools/arma.mjs rotulo
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const rot = process.argv[2] || 'x'; const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [W, H] of [[844, 390], [568, 320]]) {
  const p = await b.newPage(); await p.setViewport({ width: W, height: H, hasTouch: true, isMobile: true });
  await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dragon-arena:manualVisto', 'true'); }); await p.goto('http://localhost:8765/site/index.html'); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
  await p.evaluate(() => { __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }); await dorme(500); await p.evaluate(() => { __J.pausado = true; let k = 0; while (__J.partida.fase !== 'jogo' && k++ < 400) __J.passo(); for (let i = 0; i < 60; i++) __J.passo(); document.querySelector('#h-aviso').classList.remove('on'); });
  // só a cena 3D, com e sem a arma, na mesma pose
  const foto = async (sem) => { await p.evaluate((sem) => { const J = __J; J.cena.semArma = sem; for (const s of ['#h-topo', '#h-obj', '#h-dica', '#h-feed', '#botoes', '#joy', '#mira', '#h-cargas']) document.querySelector(s).style.visibility = sem === null ? '' : 'hidden'; }, sem); await dorme(350); return p.screenshot({ type: 'png' }); };
  const a = await foto(false), c = await foto(true); fs.writeFileSync(`debug/arma-${rot}-${W}-a.png`, a); fs.writeFileSync(`debug/arma-${rot}-${W}-b.png`, c);
  await p.evaluate(() => { __J.cena.semArma = false; for (const s of ['#h-topo', '#h-obj', '#h-dica', '#h-feed', '#botoes', '#joy', '#mira', '#h-cargas']) document.querySelector(s).style.visibility = ''; }); await dorme(300); await p.screenshot({ path: `debug/arma-${rot}-${W}.png` }); await p.close();
}
await b.close();
