// Lugar, tamanho e transparência de cada controle da tela. O jogador muda tudo nos ajustes.
// Padrão: direcional de andar à esquerda, direcional de girar à direita e os cinco botões em anel em volta dele.
export const CT = {
  joy: { nome: 'Direcional de andar', el: '#joy', t: 124 },
  pad: { nome: 'Direcional de girar', el: '#pad', t: 124 },
  tiro: { nome: 'Atirar', el: '#b-tiro', t: 72, ang: 186, folga: 6 },
  mapa: { nome: 'Mapa', el: '#b-mapa', t: 46, ang: 42 },
  interagir: { nome: 'Interagir', el: '#b-inter', t: 46, ang: 90 },
  sinal: { nome: 'Sinal', el: '#b-sinal', t: 46, ang: 138 },
  esquiva: { nome: 'Esquiva', el: '#b-esq', t: 46, ang: 234 },
};
export const AJ_PADRAO = () => ({
  v: 5, modo: 'lado', sens: 1, sg: 1, zm: 0.2, bs: 1, bo: 0.9, b: {}, canhoto: false, flutua: true, invY: false, nivela: true, legenda: 'completa',
  assist: true, miraT: 1, miraO: 0.9, miraCor: '#ffffff', miraPonto: true, cargas: true,
  mapaO: 0.82, mapaT: 1, mapaReto: false, mapaNomes: true, mapaToque: false,
  painel: true, feed: true, arma: true, armaTipo: 'fuzil', fov: 74, calmo: false, contraste: false, qualidade: 'media', volume: 0.8, mudo: false, vibra: true,
});
let sonda = null;
// margens seguras do aparelho (entalhe e barra de gestos), lidas de um elemento escondido
export function margens() {
  if (!sonda) { sonda = document.createElement('div'); sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(sonda); }
  const s = getComputedStyle(sonda); return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
}
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
export function tamanho(k, a, H = innerHeight) { const d = CT[k], c = (a.b && a.b[k]) || {}; const esc = lim(H / 390, 0.8, 1.1); const grande = k === 'joy' || k === 'pad'; return Math.max(grande ? 92 : 44, d.t * esc * (a.bs || 1) * (c.e || 1)); }
// centro (x, y) e lado (t) de um controle, em px
export function lugar(k, a, W = innerWidth, H = innerHeight) {
  const d = CT[k], c = (a.b && a.b[k]) || {}; const m = margens(); const esc = lim(H / 390, 0.8, 1.1); const t = tamanho(k, a, H); let x, y;
  if (c.x != null && c.y != null) { x = c.x * W; y = c.y * H; }
  else {
    const tp = tamanho('pad', a, H), tb = tamanho('mapa', a, H); const anel = tp / 2 + 21 * esc + tb / 2; // raio do anel: do centro do direcional ao centro dos botões pequenos
    // o direcional de girar fica onde o anel inteiro cabe na tela (o botão do canto e o de baixo não podem ser cortados)
    const px = W - m.r - Math.max(104 * esc, anel * 0.743 + tb / 2 + 3), py = H - m.b - Math.max(110 * esc, anel * 0.809 + tb / 2 + 3);
    if (k === 'joy') { x = m.l + Math.max(104 * esc, t / 2 + 42 * esc); y = py; }
    else if (k === 'pad') { x = px; y = py; }
    else { const g = d.ang * Math.PI / 180; const r = anel + (d.folga || 0) * esc + (k === 'tiro' ? (t - tb) / 4 : 0); x = px + Math.cos(g) * r; y = py - Math.sin(g) * r; }
    if (a.canhoto) x = W - x;
  }
  return [lim(x, t / 2 + 2, W - t / 2 - 2), lim(y, t / 2 + 2, H - t / 2 - 2), t];
}
export const opacidade = (k, a) => { const c = (a.b && a.b[k]) || {}; return c.o != null ? c.o : (a.bo ?? 0.9); };
// aplica lugar, tamanho e transparência em todos os controles (o direcional de andar em repouso também)
export function aplicaLayout(a) {
  for (const k in CT) { const e = document.querySelector(CT[k].el); if (!e) continue; const [x, y, t] = lugar(k, a); e.style.width = e.style.height = t + 'px'; e.style.left = (x - t / 2) + 'px'; e.style.top = (y - t / 2) + 'px'; e.style.setProperty('--o', opacidade(k, a)); e.style.setProperty('--t', t + 'px'); e.classList.toggle('alto', y < innerHeight - 96); }
}
// classes e variáveis de tela que saem dos ajustes
export function aplicaTela(a) {
  const r = document.documentElement.style, b = document.body.classList;
  r.setProperty('--mt', a.miraT); r.setProperty('--mo', a.miraO); r.setProperty('--mc', a.miraCor); r.setProperty('--po', a.mapaO); r.setProperty('--pt', a.mapaT);
  b.toggle('canhoto', !!a.canhoto); b.toggle('leg-completa', a.legenda === 'completa'); b.toggle('leg-graus', a.legenda === 'graus'); b.toggle('sem-ponto', !a.miraPonto); b.toggle('sem-cargas', !a.cargas); b.toggle('sem-painel', !a.painel); b.toggle('sem-feed', !a.feed);
  b.toggle('calmo', !!a.calmo); b.toggle('contraste', !!a.contraste); b.toggle('planta-reta', !!a.mapaReto);
}
