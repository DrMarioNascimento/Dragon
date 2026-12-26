import * as THREE from 'three';
import { C, VER, EQUIPES, CONFRONTOS, NIVEIS, PERFIS, ORDENS, multSobreviventes } from './config.js';
import { World } from './world.js';
import { Mapa, Partida } from './sim.js';
import { Cena } from './render.js';
import { Controles } from './input.js';
import { Som } from './audio.js';
import { Telas } from './telas.js';
import { Hud } from './hud.js';
import casa from './maps/casa.js';
import { despacha } from './escala.js';
import { AJ_PADRAO, aplicaLayout, aplicaTela } from './layout.js';

const VERSAO = VER;
const guarda = { le(k, d) { try { const v = localStorage.getItem('dragon-arena:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, grava(k, v) { try { localStorage.setItem('dragon-arena:' + k, JSON.stringify(v)); } catch (e) { } } };
const toque = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const salvo = guarda.le('ajustes', {}); const ajustes = Object.assign(AJ_PADRAO(), { assist: toque }, salvo);
if ((salvo.v || 0) < 5) { ajustes.v = 5; ajustes.modo = 'lado'; ajustes.b = {}; } // quem vinha da versão de um direcional só passa para os dois direcionais
const J = { ajustes, guarda, toque, VERSAO, partida: null, pausado: false, vel: 1, confronto: guarda.le('confronto', 0) % CONFRONTOS.length, escolha: Object.assign({ modo: 'dominio', nivel: 0, lado: 0 }, guarda.le('escolha', {})) };
window.__J = J;

const $ = (s) => document.querySelector(s);
function aplicaAjustes() { aplicaTela(ajustes); document.body.classList.toggle('mouse', !toque); aplicaLayout(ajustes); guarda.grava('ajustes', ajustes); if (J.cena) { J.cena.fovBase = ajustes.fov; J.cena.semArma = !ajustes.arma; J.cena.armaTipo = ajustes.armaTipo; J.cena.trocaArma(); J.cena.redimensiona(); } if (J.partida) { J.partida.o.assist = ajustes.assist; J.partida.o.assistV = ajustes.assist && toque; } }
J.aplica = aplicaAjustes; J.padrao = AJ_PADRAO; setTimeout(() => despacha(J), 4000); // respostas do teste aberto que ficaram sem rede
aplicaAjustes();

const som = new Som(ajustes); J.som = som;
const telas = new Telas(J); J.telas = telas;
let cena, world, mapa, controles, hud;

async function inicia() {
  telas.carregando(0, 'Abrindo a arena…');
  try {
    const busca = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.arrayBuffer(); };
    const [col, los, nav] = await Promise.all([busca(casa.arquivos.col), busca(casa.arquivos.los), busca(casa.arquivos.nav)]);
    telas.carregando(0.3, 'Montando A Casa da Costa…');
    world = new World({ col, los, nav }); mapa = new Mapa(world, casa); J.world = world; J.mapa = mapa;
    cena = new Cena($('#cena'), ajustes.qualidade); J.cena = cena; cena.fovBase = ajustes.fov; cena.semArma = !ajustes.arma; cena.armaTipo = ajustes.armaTipo; cena.redimensiona();
    await cena.carrega(mapa, (p) => telas.carregando(0.3 + 0.6 * Math.min(1, p), 'Montando A Casa da Costa…'));
    controles = new Controles($('#jogo'), ajustes); J.controles = controles; hud = new Hud(J); J.hud = hud;
    controles.aoPausa = (forca) => pausa(forca); controles.aoTela = () => telaCheia(); controles.aoSinal = () => hud.radial();
    // engrenagem no topo: abre os ajustes no meio da partida (o jogo fica parado enquanto isso)
    controles.aoAjustes = () => { if (!J.partida || J.partida.fase === 'fim' || telas.raiz.classList.contains('on')) return; hud.pausa(false); J.pausado = true; controles.solta(); if (document.pointerLockElement) document.exitPointerLock(); telas.ajustes(() => { telas.fecha(); $('#jogo').hidden = false; J.pausado = false; controles.repousa(); }); };
    addEventListener('resize', () => { cena.redimensiona(); hud.redimensiona(); if (!controles.joy && !controles.pad) aplicaLayout(ajustes); });
    requestAnimationFrame(quadro);
    window.__pronto = true;
    if (!guarda.le('manualVisto', false)) telas.manual(true); else telas.inicio();
  } catch (e) { console.error(e); telas.erro('Não deu para abrir a arena. Confira a internet e toque para tentar de novo.'); }
}

// tela cheia no padrão dos materiais interativos: tenta a nativa; se o navegador recusar, o jogo já ocupa toda a área visível
const emTelaCheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function sincronizaTela() { const on = emTelaCheia(); for (const b of document.querySelectorAll('[data-btn="tela"],[data-a="tela"]')) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia'); } }
document.addEventListener('fullscreenchange', sincronizaTela); document.addEventListener('webkitfullscreenchange', sincronizaTela);
function telaCheia() {
  som.toca('toque'); const d = document.documentElement; const recusa = () => telas.aviso('Este navegador não liberou a tela cheia. O jogo já ocupa toda a área visível.');
  if (emTelaCheia()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) { try { const p = f.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(recusa); } catch (e) { recusa(); } } else recusa();
}
J.telaCheia = telaCheia;

function pausa(forca) {
  const m = J.partida; if (!m || m.fase === 'fim') return; if (forca === true && J.pausado) return;
  J.pausado = forca === true ? true : !J.pausado; controles.solta(); if (document.pointerLockElement) document.exitPointerLock();
  hud.pausa(J.pausado);
}
J.pausa = pausa;

// ---------- começa uma partida
J.comeca = (o) => {
  if (J.tComeca && performance.now() - J.tComeca < 700) return; J.tComeca = performance.now(); // dois toques seguidos valem um
  som.liga(); const par = CONFRONTOS[J.confronto]; const eq = o.treino ? [par[o.lado], par[1 - o.lado]] : par.slice();
  const lado = o.treino ? 0 : o.lado; const seed = (Date.now() & 0xfffffff) + Math.floor(Math.random() * 1000);
  const m = new Partida(world, mapa, { modo: o.modo, equipes: eq, lado, humano: true, nivel: o.nivel, seed, assist: ajustes.assist, assistV: ajustes.assist && toque, perfis: o.perfis, piloto: window.__piloto || undefined }); // __piloto: só nos testes automáticos
  J.partida = m; J.opcoes = o; J.pausado = false; J.vel = 1; J.visto = 0; J.rapido = false; acum = 0;
  const h = m.humano; controles.yaw = h.yaw; controles.pitch = 0; controles.solta();
  cena.preparaPartida(m); hud.prepara(m); telas.fecha(); $('#jogo').hidden = false; controles.ativo = true; controles.repousa();
  guarda.grava('escolha', { modo: o.modo, nivel: o.nivel, lado: o.lado });
};
J.sai = () => { J.partida = null; controles.ativo = false; controles.solta(); if (document.pointerLockElement) document.exitPointerLock(); $('#jogo').hidden = true; cena.limpaPartida(); cena.m = null; telas.inicio(); };
J.proximoConfronto = () => { J.confronto = (J.confronto + 1) % CONFRONTOS.length; guarda.grava('confronto', J.confronto); };
J.sorteiaPerfis = () => { const l = PERFIS.map((p) => p.id); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 5); };

// um passo de jogo: lê os controles, anda a simulação e entrega os eventos à cena e à tela (o laço e os testes usam este mesmo caminho)
J.passo = () => {
  const m = J.partida, h = m.humano;
  controles.ativo = (m.fase === 'jogo' || m.fase === 'preparo' || m.fase === 'contagem') && !hud.painelAberto && !hud.radialAberto;
  if (controles.ativo) controles.aplica(h.cmd); else { h.cmd.mx = h.cmd.mz = 0; h.cmd.tiro = false; h.cmd.interagir = hud.painelAberto ? true : false; }
  if (hud.painelAberto) h.cmd.interagir = true;
  m.passo();
  for (const e of m.ev) { cena.aoEvento(e); hud.aoEvento(e); }
  m.ev.length = 0;
};
// ---------- laço principal
let ant = performance.now(), acum = 0, tMenu = 0;
function quadro(agora) {
  requestAnimationFrame(quadro); let dt = Math.min(0.1, (agora - ant) / 1000); ant = agora;
  const m = J.partida;
  if (!m) { tMenu += dt * 0.07; cena.m = null; cena.cam.rotation.order = 'XYZ'; cena.cam.position.set(Math.cos(tMenu) * 34, 15, Math.sin(tMenu) * 34 + 2); cena.cam.lookAt(0, 3, 2); cena.desenha(dt, {}); return; }
  const h = m.humano;
  if (!J.pausado) {
    // depois da eliminação definitiva, a simulação acelera até o fim da rodada
    // fora da rodada: com aliados em jogo, tempo normal (o jogador comanda) ou 4× se pedir; sem ninguém, 6× até o fim
    { const fora = (h.estado === 'fora' || h.estado === 'salvo') && m.fase === 'jogo'; J.vel = !fora ? 1 : (m.ativos(h.time).length ? (J.rapido ? 4 : 1) : 6); }
    acum += dt * J.vel; let n = 0;
    while (acum >= C.STEP && n++ < 8) { acum -= C.STEP; J.passo(); }
    if (n >= 8) acum = 0;
  }
  const ativo = h.estado === 'ativo'; const balanco = ativo && !ajustes.calmo ? Math.sin(m.t * 11) * 0.025 * Math.min(1, Math.hypot(h.vel.x, h.vel.z) / C.SPEED) : 0;
  let visao = { primeira: ativo, balanco };
  if (!ativo) { const al = h.estado === 'caido' ? h : (hud.aliadoVisto() || m.ch.find((c) => c.estado === 'ativo') || h); visao = { primeira: false, alvo: al, balanco: 0 }; }
  cena.desenha(J.pausado ? 0 : dt * J.vel, visao);
  hud.atualiza(dt);
}
inicia();
