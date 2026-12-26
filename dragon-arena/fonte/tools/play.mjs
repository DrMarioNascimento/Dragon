// Abre o jogo num navegador sem tela e executa um roteiro: node tools/play.mjs roteiro.json
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const rot = JSON.parse(fs.readFileSync(process.argv[2])); const movel = rot.movel !== false;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: rot.w || 844, height: rot.h || 390, hasTouch: movel, isMobile: movel, deviceScaleFactor: 1 });
const logs = []; p.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver|WebGL-0x/.test(t)) logs.push(m.type() + ': ' + t.slice(0, 300)); }); p.on('pageerror', (e) => logs.push('ERRO: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
await p.goto((rot.url || 'http://localhost:8765/index.html') + (rot.q || ''), { waitUntil: 'load' });
await p.waitForFunction('window.__pronto===true', { timeout: 90000 }).catch(() => logs.push('não ficou pronto'));
const clica = async (sel, txt) => { const ok = await p.evaluate((sel, txt) => { const l = [...document.querySelectorAll(sel)].filter((e) => !txt || e.textContent.includes(txt)); const e = l.find((x) => x.offsetParent !== null) || l[0]; if (!e) return false; e.click(); return true; }, sel, txt || ''); if (!ok) logs.push('não achei ' + sel + ' ' + (txt || '')); };
for (const s of rot.passos) {
  if (s.clica) await clica(s.clica, s.texto);
  if (s.espera) await new Promise((r) => setTimeout(r, s.espera));
  if (s.js) { const r = await p.evaluate(s.js).catch((e) => 'ERRO js: ' + e.message); if (r !== undefined && r !== null) console.log('js →', typeof r === 'string' ? r : JSON.stringify(r)); }
  if (s.foto) { await p.screenshot({ path: s.foto, type: s.foto.endsWith('.jpg') ? 'jpeg' : 'png', quality: s.foto.endsWith('.jpg') ? 80 : undefined }); }
}
console.log(logs.slice(0, 25).join('\n') || 'sem erros no console'); await b.close();
