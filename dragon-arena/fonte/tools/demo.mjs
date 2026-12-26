// Vídeo de demonstração: primeiro os controles, um por um, com os dedos na tela; depois uma partida jogada por um jogador simulado.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true, deviceScaleFactor: 1.25 }); const er = []; p.on('pageerror', (e) => er.push(e.message)); const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const U = 'http://localhost:8765/site/index.html'; const FPS = 15, PASSOS = 2; let n = 0; const T1 = +(process.argv[2] || 44);
await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('dragon-arena:manualVisto', 'true'); }); await p.goto(U); await p.waitForFunction('window.__pronto===true', { timeout: 180000 });
const prepara = () => p.evaluate(() => {
  const J = __J; J.pausado = true; if (!window.__demo) { const D = window.__demo = { jx: 0, jy: 0, px: 0, py: 0 }; const d0 = J.cena.desenha.bind(J.cena), h0 = J.hud.atualiza.bind(J.hud); J.cena.desenha = (dt, v, meu) => { if (meu) d0(dt, v); }; J.hud.atualiza = (dt, meu) => { if (meu) h0(dt); };
    const st = document.createElement('style'); st.textContent = `#leg{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:90;max-width:46vw;text-align:center;font:900 15px Nunito,sans-serif;color:#1c1203;background:linear-gradient(#ffe9a8,#f2c66a);border-radius:14px;padding:7px 14px;box-shadow:0 4px 0 #7a5415,0 8px 16px rgba(0,0,0,.5);line-height:1.2}#leg:empty{display:none}
      .dedo{position:fixed;z-index:89;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.38);border:3px solid #fff;box-shadow:0 0 12px rgba(255,255,255,.8);pointer-events:none;display:none}
      #cartaz{position:fixed;inset:0;z-index:95;display:none;place-items:center;background:rgba(6,12,28,.9);text-align:center;font:900 30px Cinzel,serif;color:#f2c66a}#cartaz small{display:block;font:800 16px Nunito,sans-serif;color:#fff;margin-top:8px}`; document.head.appendChild(st);
    for (const id of ['leg', 'cartaz']) { const e = document.createElement('div'); e.id = id; document.body.appendChild(e); } for (const id of ['d1', 'd2', 'd3']) { const e = document.createElement('div'); e.id = id; e.className = 'dedo'; document.body.appendChild(e); } }
});
// um quadro do vídeo: aplica os dedos, anda a simulação, desenha
const quadro = async (o) => { await p.evaluate((o, PASSOS, FPS) => {
  const J = __J, D = __demo, m = J.partida, h = m.humano, cs = J.controles; const $ = (s) => document.querySelector(s); const lerp = (a, c, k) => a + (c - a) * k;
  for (let i = 0; i < PASSOS; i++) {
    if (o.piloto) { const y0 = h.cmd.yaw; J.passo(); let dy = h.cmd.yaw - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const s = Math.sin(h.cmd.yaw), c = Math.cos(h.cmd.yaw); const fx = h.cmd.mx * c - h.cmd.mz * s, fz = h.cmd.mx * s + h.cmd.mz * c; const at = h.estado === 'ativo';
      D.jx = lerp(D.jx, at ? fx : 0, 0.3); D.jy = lerp(D.jy, at ? fz : 0, 0.3); D.px = lerp(D.px, at ? Math.max(-1, Math.min(1, -dy / 0.085)) : 0, 0.3); D.py = 0; D.tiro = at && h.cmd.tiro; D.girou = Math.abs(dy) > 0.012; D.andou = Math.hypot(fx, fz) > 0.3; }
    else { cs.jx = o.jx || 0; cs.jy = o.jy || 0; cs.px = o.px || 0; cs.py = o.py || 0; cs.tiro = !!o.tiro; cs.mapa = !!o.mapa; if (o.esq && i === 0) cs.esquiva = true; if (o.olha) cs.olha(0, o.olha, 0.0058); D.jx = cs.jx; D.jy = cs.jy; D.px = cs.px; D.py = cs.py; D.tiro = cs.tiro; J.passo(); }
  }
  // bolinhas dos direcionais e dedos
  const jr = $('#joy').getBoundingClientRect(), pr = $('#pad').getBoundingClientRect(), R = jr.width * 0.4; const jl = Math.min(1, Math.hypot(D.jx, D.jy)) / (Math.hypot(D.jx, D.jy) || 1), pl = Math.min(1, Math.hypot(D.px, D.py)) / (Math.hypot(D.px, D.py) || 1);
  const jx = D.jx * jl * R, jy = D.jy * jl * R, px = D.px * pl * R, py = D.py * pl * R; cs.joyP.style.transform = `translate(calc(-50% + ${jx}px),calc(-50% + ${jy}px))`; cs.padP.style.transform = `translate(calc(-50% + ${px}px),calc(-50% + ${py}px))`;
  const dedo = (id, on, x, y) => { const e = $('#' + id); e.style.display = on ? 'block' : 'none'; e.style.left = x + 'px'; e.style.top = y + 'px'; };
  const jOn = Math.hypot(jx, jy) > 5, pOn = Math.hypot(px, py) > 5; $('#joy').classList.toggle('on', jOn); $('#pad').classList.toggle('on', pOn); dedo('d1', jOn, jr.left + jr.width / 2 + jx, jr.top + jr.height / 2 + jy);
  let d2 = null; if (D.tiro) d2 = '#b-tiro'; else if (o.mapa) d2 = '#b-mapa'; else if (o.esq || o.mostra === 'esq') d2 = '#b-esq'; else if (o.mostra) d2 = '#b-' + o.mostra;
  for (const s of ['#b-tiro', '#b-mapa', '#b-esq', '#b-inter', '#b-sinal']) $(s).classList.toggle('on', s === d2);
  if (d2) { const r = $(d2).getBoundingClientRect(); dedo('d2', true, r.left + r.width / 2, r.top + r.height / 2); } else if (pOn) dedo('d2', true, pr.left + pr.width / 2 + px, pr.top + pr.height / 2 + py); else if (o.olha) { D.oy = (D.oy ?? 0) + o.olha * 2.2; dedo('d2', true, innerWidth * 0.56, innerHeight * 0.5 + D.oy); } else { dedo('d2', false, 0, 0); D.oy = 0; }
  // legenda
  let leg = o.leg; if (o.piloto) { const h2 = h; let q = h2.estado !== 'ativo' ? 'Caiu. Em Domination, você volta em 3 segundos.' : D.tiro ? 'Polegar direito no botão vermelho: atirar.' : (D.girou && D.andou ? 'Esquerdo anda, direito gira: os dois juntos.' : D.girou ? 'Polegar direito: girando para achar o caminho.' : D.andou ? 'Polegar esquerdo: andando até o cômodo.' : 'Parado dentro do cômodo: ele vai ganhando a cor da equipe.');
    D.lt = (D.lt || 0) + 1; if (!D.leg || (q !== D.leg && D.lt > 14)) { D.leg = q; D.lt = 0; } leg = D.leg; }
  $('#leg').textContent = leg || ''; const cz = $('#cartaz'); cz.style.display = o.cartaz ? 'grid' : 'none'; if (o.cartaz) cz.innerHTML = o.cartaz;
  const at = h.estado === 'ativo'; const bal = at ? Math.sin(m.t * 11) * 0.025 * Math.min(1, Math.hypot(h.vel.x, h.vel.z) / 4) : 0; let v = { primeira: at, balanco: bal }; if (!at) v = { primeira: false, alvo: h.estado === 'caido' ? h : (J.hud.aliadoVisto() || m.ch.find((c) => c.estado === 'ativo') || h), balanco: 0 };
  J.cena.desenha(PASSOS / 30, v, true); J.hud.atualiza(PASSOS / 30, true);
}, o, PASSOS, FPS); await p.screenshot({ path: `debug/demo/q${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 82 }); };
const seg = async (s, o) => { for (let i = 0; i < Math.round(s * FPS); i++) await quadro(typeof o === 'function' ? o(i / FPS) : o); };
// ---------- parte 1: os controles, um por um (no treino)
await p.evaluate(() => { __J.comeca({ modo: 'treino', nivel: 0, lado: 0, treino: true }); }); await dorme(500); await prepara(); await p.evaluate(() => { let k = 0; while (__J.partida.fase !== 'jogo' && k++ < 300) __J.passo(); document.querySelector('#h-aviso').classList.remove('on'); });
await seg(1.6, { cartaz: 'DRAGON ARENA<small>Como usar os controles</small>' });
await seg(2.6, { jy: -1, leg: 'Polegar esquerdo: andar. Empurre para a frente.' });
await seg(2.0, { jx: 1, leg: 'Para o lado, anda de lado. O esquerdo nunca gira.' });
await seg(2.0, { jy: 1, leg: 'Para trás, anda de costas.' });
await seg(0.5, { leg: 'Polegar direito: girar.' });
await seg(2.6, { px: 0.62, leg: 'Polegar direito: girar. Segure para o lado e ele vai girando.' });
await seg(2.2, { px: -0.62, leg: 'Para o outro lado, gira ao contrário.' });
await seg(0.7, { py: 1, leg: 'Puxe para trás uma vez: meia-volta (180°).' }); await seg(1.5, { leg: 'Puxe para trás uma vez: meia-volta (180°).' });
await seg(0.7, { px: 0.72, py: 0.72, leg: 'Diagonal de trás: vira 135° para aquele lado.' }); await seg(1.3, { leg: 'Diagonal de trás: vira 135° para aquele lado.' });
await seg(3.0, { jy: -1, px: 0.45, leg: 'Os dois juntos: anda e gira ao mesmo tempo.' });
await seg(1.0, { olha: -2.4, leg: 'Mirar para cima ou para baixo: arraste o dedo num lugar livre.' }); await seg(1.0, { olha: 2.4, leg: 'Mirar para cima ou para baixo: arraste o dedo num lugar livre.' }); await seg(1.4, { leg: 'Soltou o dedo, a mira volta sozinha para a frente.' });
await seg(2.2, (t) => ({ tiro: (t % 0.8) < 0.4, leg: 'Botão vermelho: atirar. São 3 cargas, que voltam sozinhas.' }));
await seg(2.6, { mapa: true, leg: 'Segure o Mapa: a planta da casa aparece.' }); await seg(0.9, { leg: 'Soltou, a planta some.' });
await seg(1.3, (t) => ({ esq: t < 0.1, mostra: 'esq', jx: -1, leg: 'Escudo: esquiva rápida. Volta a cada 4 segundos.' }));
await seg(1.5, { mostra: 'inter', leg: 'Balão: segure perto do que brilha para interagir.' }); await seg(1.5, { mostra: 'sinal', leg: 'Mão: pede ajuda ou dá ordem aos aliados.' });
// ---------- parte 2: uma partida de Domination, jogada por um jogador simulado
await p.evaluate(() => { __J.sai(); window.__piloto = { reacao: 0.6, erro: 7, giro: 0.8, hesita: 0.1, nivelEq: 2, painel: [8, 0.2], ordens: true, entra: 70 }; __J.tComeca = 0; __J.comeca({ modo: 'dominio', nivel: 0, lado: 0 }); }); await dorme(600); await prepara();
await p.evaluate(() => { let k = 0; while (__J.partida.fase !== 'jogo' && k++ < 400) __J.passo(); document.querySelector('#h-aviso').classList.remove('on'); });
await seg(2.2, { piloto: true, cartaz: 'DOMINATION<small>Uma partida jogada por um jogador simulado. Repare nos dedos.</small>' });
await seg(T1, { piloto: true });
await seg(2, { piloto: true, cartaz: 'Agora é com você<small>A engrenagem muda lugar, tamanho e transparência de tudo.</small>' });
console.log(n, 'quadros ·', er.join(' | ') || 'sem erros'); await b.close();
