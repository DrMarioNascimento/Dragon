// Retratos das armas (perfil e pose de jogo, fundo transparente) e quanto cada uma ocupa da tela.
import puppeteer from 'puppeteer-core'; import fs from 'fs';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const dorme = (ms) => new Promise((r) => setTimeout(r, ms)); const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true }); const er = []; p.on('pageerror', (e) => er.push(e.message));
const U = 'http://localhost:8765/site/index.html'; await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dragon-arena:manualVisto', 'true'); }); await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
const R = await p.evaluate(() => __J.cena.retratosArmas('#ff6a2b', 900, 375));
for (const k in R) fs.writeFileSync(`debug/arma-${k.replace(':', '-')}.png`, Buffer.from(R[k].split(',')[1], 'base64'));
const esconde = ['#h-topo', '#h-obj', '#h-dica', '#h-feed', '#botoes', '#joy', '#mira', '#h-cargas'];
for (const tipo of ['fuzil', 'compacta', 'carabina', 'estelar']) {
  await p.evaluate((tipo) => { __J.ajustes.armaTipo = tipo; __J.aplica(); __J.tComeca = 0; if (__J.partida) __J.sai(); __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }, tipo); await dorme(500);
  await p.evaluate(() => { __J.pausado = true; let k = 0; while (__J.partida.fase !== 'jogo' && k++ < 400) __J.passo(); for (let i = 0; i < 60; i++) __J.passo(); document.querySelector('#h-aviso').classList.remove('on'); });
  await dorme(400); await p.screenshot({ path: `debug/armaj-${tipo}.png` });
  const foto = async (sem) => { await p.evaluate((sem, esconde) => { __J.cena.semArma = sem; for (const s of esconde) document.querySelector(s).style.visibility = 'hidden'; }, sem, esconde); await dorme(350); return p.screenshot({ type: 'png' }); };
  fs.writeFileSync(`debug/arma-${tipo}-844-a.png`, await foto(false)); fs.writeFileSync(`debug/arma-${tipo}-844-b.png`, await foto(true));
  await p.evaluate((esconde) => { __J.cena.semArma = false; for (const s of esconde) document.querySelector(s).style.visibility = ''; }, esconde);
}
console.log(er.join(' | ') || 'sem erros'); await b.close();
