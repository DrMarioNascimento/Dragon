// Bateria do motor para a ficha F: jogadores simulados no lugar da pessoa, dez sessões por perfil.
// Tudo aqui é suposição sobre como alguém joga; não substitui partidas com pessoas.
import fs from 'node:fs'; import { World } from '../src/world.js'; import { Mapa, Partida } from '../src/sim.js'; import casa from '../src/maps/casa.js';
const ab = (f) => { const b = fs.readFileSync('../' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const world = new World({ col: ab(casa.arquivos.col.split('?')[0]), los: ab(casa.arquivos.los.split('?')[0]), nav: ab(casa.arquivos.nav.split('?')[0]) }); const mapa = new Mapa(world, casa);
export const PILOTOS = {
  iniciante: { reacao: 1.1, erro: 13, giro: 0.5, hesita: 0.28, nivelEq: 0, painel: [12, 0.35], ordens: false, entra: 55 },
  mediano: { reacao: 0.6, erro: 7, giro: 0.8, hesita: 0.1, nivelEq: 2, painel: [8, 0.2], ordens: true, entra: 70 },
  experiente: { reacao: 0.34, erro: 3.5, giro: 1, hesita: 0.02, nivelEq: 4, painel: [5.5, 0.08], ordens: true, entra: 85 },
  lento: { reacao: 1.4, erro: 9, giro: 0.4, hesita: 0.4, nivelEq: 0, painel: [14, 0.25], perfil: 'cauteloso' },
  apressado: { reacao: 0.45, erro: 12, giro: 1, hesita: 0, nivelEq: 1, painel: [6, 0.45], perfil: 'ousado' },
  cauteloso: { reacao: 0.7, erro: 6, giro: 0.8, hesita: 0.1, nivelEq: 2, painel: [9, 0.1], perfil: 'cauteloso', ordens: true },
};
export function joga(o) {
  const m = new Partida(world, mapa, Object.assign({ humano: true, lado: o.seed % 2, equipes: [['fogo', 'gelo'], ['gelo', 'agua'], ['agua', 'fogo']][o.seed % 3] }, o));
  const h = m.humano; let passos = 0, jogo = 0; const ev = {}; const est = { parado: 0, espera: 0, caido: 0, fora: 0, comando: 0 };
  // "etapa" = janela de 15 s de jogo; conta as janelas em que o jogador podia agir e as em que fez algo com efeito
  const J = 30 * 15; const etapas = []; let et = null; const tipos = new Set(); let ult = h ? Object.assign({}, h.st) : null; let setorAnt = -2; let pend = 0;
  while (m.fase !== 'fim' && passos++ < 30 * 900) {
    m.passo();
    for (const e of m.ev) { ev[e.t] = (ev[e.t] || 0) + 1; if (h && et) { if ((e.t === 'tiro' || e.t === 'esquiva' || e.t === 'sinal') && (e.id === h.id || e.de === h.id)) { et.acao = true; tipos.add(e.t); } if (e.t === 'acerto' && e.dono === h.id) { et.efeito = true; tipos.add('acerto'); } if ((e.t === 'nucleo' || e.t === 'vitimaVista' || e.t === 'vitimaCom' || e.t === 'reanimado' || e.t === 'extraida' || e.t === 'ativado' || e.t === 'desativado') && e.por === h.id) { et.acao = et.efeito = true; tipos.add('missao'); }
        if (e.t === 'saiu' && e.id === h.id) { et.acao = et.efeito = true; tipos.add('saida'); }
        if ((e.t === 'captura' || e.t === 'neutro') && h.estado === 'ativo' && h.setor === e.setor && (e.time ?? e.por) === h.time) { et.acao = et.efeito = true; tipos.add('setor'); }
        if (e.t === 'plano' && e.id === h.id) { et.acao = et.efeito = true; tipos.add('plano'); }
        if (e.t === 'sinal' && e.de === h.id) pend = 3; if (e.t === 'resposta' && pend > 0 && e.texto === 'Entendido') { et.efeito = true; tipos.add('ordem'); } } }
    if (pend > 0) pend--;
    m.ev.length = 0;
    if (!h) continue;
    if (m.fase === 'jogo' || m.fase === 'preparo') {
      const semNinguem = (h.estado === 'fora' || h.estado === 'salvo') && !(m.fase === 'jogo' && m.ativos(h.time).length > 0); const w = semNinguem ? 1 / 6 : 1; // sem aliados em jogo, a rodada corre a 6×
      if (!et || et.n >= J) { et = { pode: 0, acao: false, efeito: false, n: 0 }; etapas.push(et); }
      jogo++; et.n += w; const livre = h.estado === 'ativo' && !h.parado; const saiu = h.estado === 'fora' || h.estado === 'salvo'; const comanda = saiu && m.fase === 'jogo' && m.ativos(h.time).length > 0; if (livre || comanda) et.pode += w;
      if (h.estado === 'ativo' && h.parado) est.parado++; else if (comanda) est.comando++; else if (saiu) est.fora++; else if (h.estado !== 'ativo') est[h.estado] = (est[h.estado] || 0) + 1;
      if (h.st.objetivo > ult.objetivo || h.st.ajuda > ult.ajuda) { et.acao = et.efeito = true; tipos.add('missao'); }
      if (h.inter && h.inter.t > 0) { et.acao = true; tipos.add('interagir'); }
      if (livre && h.setor !== undefined && h.setor !== setorAnt) { if (setorAnt !== -2) { et.acao = true; tipos.add('posicao'); } setorAnt = h.setor; }
      if (livre && m.o.modo === 'dominio' && h.setor >= 0 && m.modo.s[h.setor].dono !== h.time) { et.efeito = true; }
      if (livre && h.carrega) { et.acao = et.efeito = true; tipos.add('conduz'); }
      ult = Object.assign({}, h.st);
    }
  }
  const w = m.vencedor(); // tempo de relógio de parede: sem aliados, a rodada corre a 6×
  const tot = Math.max(1, jogo - est.fora + est.fora / 6); const semAcao = h ? (est.parado + est.espera + est.caido + est.fora / 6) / tot : 0; est.fora /= 6;
  const cheias = etapas.filter((e) => e.n > J * 0.5);
  return { venceu: h ? (w === h.time ? 1 : (w < 0 ? 0.5 : 0)) : (w === 0 ? 1 : w < 0 ? 0.5 : 0), placar: m.placar.slice(), meu: h ? h.time : 0, semAcao, est: Object.fromEntries(Object.entries(est).map(([k, v]) => [k, v / tot])), dur: m.t, st: h ? h.st : {}, hist: m.historico, ev, presos: m.presos || 0, m,
    etapas: cheias.length, comAcao: cheias.filter((e) => e.acao).length, comEfeito: cheias.filter((e) => e.efeito).length, semPoder: cheias.filter((e) => e.pode < J * 0.34).length, tipos: [...tipos] };
}
// Bateria: dez sessões por perfil e missão. Cada perfil joga no nível que lhe cabe (iniciante no Aprendiz, mediano no Normal, experiente no Especialista).
export const NIVEL_DO = { iniciante: 0, mediano: 2, experiente: 4, lento: 0, apressado: 2, cauteloso: 2 };
export function bateria({ modos, perfis, N, base, estrategia, nivel, par }) {
  const R = [];
  for (const modo of modos) for (const pf of perfis) { const nv = nivel ?? NIVEL_DO[pf]; const l = { modo, pf, nv, ses: [] };
    for (let k = 0; k < N; k++) { const seed = base + k * 97 + nv * 13; const r = joga({ modo, nivel: nv, seed, piloto: Object.assign({}, PILOTOS[pf], estrategia ? { estrategia } : {}) }); delete r.m; if (par) { const q = joga({ modo, nivel: nv, seed, piloto: Object.assign({}, PILOTOS[pf], { estrategia: 'parado' }) }); r.parPlacar = q.placar; r.parVenceu = q.venceu; r.mudou = q.placar[0] !== r.placar[0] || q.placar[1] !== r.placar[1]; } l.ses.push(r); }
    R.push(l); }
  return R;
}
const md = (a) => a.reduce((x, y) => x + y, 0) / a.length;
export function resumo(l) { const s = l.ses; return { vence: md(s.map((r) => r.venceu)), semAcao: md(s.map((r) => r.semAcao)), est: Object.fromEntries(['parado', 'espera', 'caido', 'fora', 'comando'].map((k) => [k, md(s.map((r) => r.est[k] || 0))])), comAcao: md(s.map((r) => r.comAcao / r.etapas)), comEfeito: md(s.map((r) => r.comEfeito / r.etapas)), semPoder: md(s.map((r) => r.semPoder / r.etapas)), tipos: md(s.map((r) => r.tipos.length)), quedas: md(s.map((r) => r.st.quedas)), missao: md(s.map((r) => r.st.objetivo + r.st.ajuda)), mira: md(s.map((r) => r.st.tiros ? r.st.acertos / r.st.tiros : 0)), dur: md(s.map((r) => r.dur)) }; }
if (process.argv[1].endsWith('ficha.mjs')) {
  const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))); const pc = (x) => (x * 100).toFixed(0) + '%';
  const R = bateria({ modos: (args.modo || 'dominio,zero,resgate').split(','), perfis: (args.perfis || 'iniciante,mediano,experiente').split(','), N: +(args.n || 10), base: +(args.base || 31000), estrategia: args.estrategia, nivel: args.nivel !== undefined ? +args.nivel : undefined, par: !!args.par });
  if (args.out) fs.writeFileSync(args.out, JSON.stringify(R.map((l) => ({ modo: l.modo, pf: l.pf, nv: l.nv, ses: l.ses.map((r) => ({ venceu: r.venceu, placar: r.placar, meu: r.meu, semAcao: r.semAcao, est: r.est, dur: r.dur, st: r.st, etapas: r.etapas, comAcao: r.comAcao, comEfeito: r.comEfeito, semPoder: r.semPoder, tipos: r.tipos, mudou: r.mudou, parVenceu: r.parVenceu, parPlacar: r.parPlacar, motivos: r.hist.map((h) => h.motivo) })) }))));
  for (const l of R) { const r = resumo(l); console.log(`${l.modo.padEnd(8)} ${l.pf.padEnd(10)} nv${l.nv} vence ${pc(r.vence).padStart(4)} | sem ação ${pc(r.semAcao)} (travado ${pc(r.est.parado)} espera ${pc(r.est.espera)} caído ${pc(r.est.caido)} fora sem aliados ${pc(r.est.fora)}) comandando ${pc(r.est.comando)} | etapas: age ${pc(r.comAcao)} efeito ${pc(r.comEfeito)} sem poder ${pc(r.semPoder)} | tipos ${r.tipos.toFixed(1)} | quedas ${r.quedas.toFixed(1)} missão ${r.missao.toFixed(1)} mira ${pc(r.mira)} | ${r.dur.toFixed(0)} s`); }
}
