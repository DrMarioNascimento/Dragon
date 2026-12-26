// Tela da partida: vida, relógio, placar, objetivo, avisos, mapa da equipe, sinais e o painel do Zero.
import * as THREE from 'three';
import { C, ORDENS, PERFIS, esperaRetorno } from './config.js';
import { MODOS } from './telas.js';

const $ = (s) => document.querySelector(s);
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();

const curto = (n) => n.replace(/^Jardim /, 'J. ').replace(/^Quartos? d[oae]s? /, 'Q. ');
// nome de cômodo em até duas linhas: a primeira palavra em cima, o resto embaixo
const linhas = (n) => { const p = n.split(' '); return p.length < 2 ? [n] : [p[0], p.slice(1).join(' ')]; };
export class Hud {
  constructor(J) {
    this.J = J; this.el = { vida: $('#h-vida'), estado: $('#h-estado'), pa: $('#h-pa'), pb: $('#h-pb'), ea: $('#h-ea'), eb: $('#h-eb'), tempo: $('#h-tempo'), modo: $('#h-modo'), obj: $('#h-obj'), feed: $('#h-feed'), mira: $('#mira'), hit: $('#acertou'), cargas: [...document.querySelectorAll('#h-cargas i')], inter: $('#h-inter'), aviso: $('#h-aviso'), dano: $('#h-dano'), espera: $('#h-espera'), mapa: $('#mapa'), planta: $('#planta'), dica: $('#h-dica'), na: $('#h-na'), nb: $('#h-nb'), radial: $('#radial'), painel: $('#painel'), pausa: $('#pausa'), bInter: $('#b-inter'), bEsq: $('#b-esq') };
    this.tLento = 0; this.painelAberto = false; this.radialAberto = false; this.plantas = null;
  }
  redimensiona() { }
  prepara(m) {
    this.m = m; const e = this.el; const eq = m.equipes; const eu = m.humano.time, ad = 1 - eu; this.lados = [ad, eu]; // no placar, a equipe do jogador fica sempre à direita
    e.ea.src = `assets/equipes/${eq[ad].id}-p.webp`; e.eb.src = `assets/equipes/${eq[eu].id}-p.webp`; e.pa.style.color = eq[ad].cor; e.na.style.color = eq[ad].cor; e.na.textContent = eq[ad].curto.toUpperCase(); e.nb.textContent = eq[eu].curto.toUpperCase() + ' · VOCÊ'; e.dica.innerHTML = ''; this.dicaKey = ''; this.plantaKey = '';
    document.documentElement.style.setProperty('--eu', eq[m.humano.time].cor); e.feed.innerHTML = ''; e.obj.innerHTML = ''; this.objKey = ''; this.fechaPainel(); this.radialAberto = false; e.radial.hidden = true; e.pausa.hidden = true; e.espera.hidden = true; this.tAviso = 0; this.dicas = 0; this.eraAtivo = null;
    if (!this.plantas) this.fazPlantas();
  }
  // ---------- avisos
  aviso(txt, sub = '', dur = 2.6) { const a = this.el.aviso; a.innerHTML = txt + (sub ? `<small>${sub}</small>` : ''); a.classList.add('on'); this.tAviso = dur; this.aparaFeed(); }
  // registro lateral: até 4 linhas; com aviso central na tela, até 2 (para não juntar mensagem demais)
  feed(txt, cor) { const f = this.el.feed; const d = document.createElement('div'); d.innerHTML = txt; if (cor) d.style.borderRight = '4px solid ' + cor; f.appendChild(d); this.aparaFeed(); setTimeout(() => d.remove(), 5200); }
  aparaFeed() { const f = this.el.feed; const max = this.el.aviso && this.el.aviso.classList.contains('on') ? 2 : 4; while (f.children.length > max) f.firstChild.remove(); }
  nome(c) { const m = this.m; return `<b style="color:${m.equipes[c.time].cor}">${c.nome}</b>`; }
  papelTexto() {
    const m = this.m, h = m.humano, md = m.modo;
    if (m.o.modo === 'dominio') return ['Conquiste os setores', 'Fique dentro de um setor para pintar com a cor da sua equipe.'];
    if (m.o.modo === 'zero') return h.time === md.ativa() ? ['Esconda o núcleo', 'Vá até uma base azul e segure Interagir. Sua equipe tem 30 s.'] : ['Aguarde a ativação', 'A outra equipe está escondendo o núcleo.'];
    if (m.o.modo === 'resgate') return h.time === md.resgate() ? ['Leve as três pessoas até a extração', 'Procure pela casa, segure Interagir perto de cada uma e volte ao portal verde.'] : ['Não deixe ninguém sair', 'Feche o caminho até o portal verde da outra equipe.'];
    return ['Treino de 60 s', this.J.toque ? 'Polegar esquerdo anda e vira. Polegar direito mira. Botão vermelho atira.' : 'W A S D anda. Mouse olha. Clique atira.'];
  }
  aoEvento(e) {
    const m = this.m, h = m.humano, som = this.J.som; const perto = (p) => p ? Math.max(0, 1 - h.pos.distanceTo(p) / 30) : 1;
    switch (e.t) {
      case 'rodada': { const [a, b] = this.papelTexto(); this.aviso(m.nRodadas > 1 ? `Rodada ${e.n + 1} de ${m.nRodadas}` : MODOS[m.o.modo]?.nome || 'Treino', a, 3.2); this.objKey = ''; this.contou = 4; break; }
      case 'comeca': { const [a, b] = this.papelTexto(); this.aviso(a, b, 4.5); som.toca('vai'); break; }
      case 'tiro': if (e.id === h.id) { som.toca('tiro'); } else som.toca('tiroLonge', perto(e.p)); break;
      case 'acerto': if (e.dono === h.id) { this.el.hit.classList.remove('on'); void this.el.hit.offsetWidth; this.el.hit.classList.add('on'); som.toca('acerto'); } break;
      case 'dano': if (e.id === h.id) { this.el.dano.style.opacity = 1; this.tDano = 0.5; som.toca('dano'); } break;
      case 'queda': { const c = m.ch[e.id], p = e.por >= 0 ? m.ch[e.por] : null; this.feed(`${p ? this.nome(p) + ' derrubou ' : ''}${this.nome(c)}${p ? '' : ' caiu'}`); if (c === h) { som.toca('queda'); if (m.o.modo === 'resgate' && h.estado === 'caido') this.aviso('Você caiu', 'Um aliado tem 5 s para ajudar.', 3); else if (m.o.modo !== 'dominio' && m.o.modo !== 'treino') this.aviso('Você está fora desta rodada', 'Agora você comanda os aliados.', 3.5); } break; }
      case 'recarga': if (e.id === h.id) som.toca('recarga'); break;
      case 'esquiva': if (e.id === h.id) som.toca('esquiva'); break;
      case 'captura': { const s = m.mapa.setores[e.setor]; this.feed(`<b style="color:${m.equipes[e.time].cor}">${m.equipes[e.time].curto}</b> conquistou ${s.nome}`, m.equipes[e.time].cor); som.toca(e.time === h.time ? 'captura' : 'perda'); break; }
      case 'neutro': { const s = m.mapa.setores[e.setor]; this.feed(`${s.nome} ficou sem dono`); break; }
      case 'fator': this.feed(`Fator da <b style="color:${m.equipes[e.time].cor}">${m.equipes[e.time].curto}</b>: ×${e.antes.toFixed(2)} → ×${e.depois.toFixed(2)}`); break;
      case 'retorno': if (e.id === h.id) { this.aviso('De volta', 'Você fica 2 s com proteção.', 1.6); som.toca('confirma'); this.J.controles.yaw = h.yaw; this.J.controles.pitch = 0; } break;
      case 'prorrogacao': this.aviso('Empate exato', 'Mais 30 s, uma única vez.', 3); som.toca('alerta'); break;
      case 'ativado': { const eu = h.time === m.modo.ativa(); this.aviso(eu ? 'Núcleo ativado' : 'O núcleo foi ativado', eu ? 'Defenda e confirme a saída no portal verde antes do zero.' : 'Entre, ache a base certa e segure Interagir para abrir o painel. Quem fica na base não conta no placar.', 4.5); som.toca('alerta'); if (e.por !== h.id && eu) this.feed(`${this.nome(m.ch[e.por])} ativou em ${m.mapa.zero[e.base].nome}`); this.objKey = ''; break; }
      case 'nucleo': if (m.ch[e.por].time === h.time) { if (e.achou) { this.aviso('Núcleo encontrado', m.mapa.zero[e.base].nome, 3); som.toca('confirma'); } else this.feed(`${m.mapa.zero[e.base].nome}: vazia`); } break;
      case 'painelAbre': if (e.id === h.id) this.abrePainel(); else this.feed(`${this.nome(m.ch[e.id])} abriu o painel`); break;
      case 'painelFecha': if (e.id === h.id) this.fechaPainel(); break;
      case 'desativado': this.aviso('Núcleo desligado', '', 2.5); som.toca('fim'); break;
      case 'saiu': { const c = m.ch[e.id]; this.feed(`${this.nome(c)} confirmou a saída`); if (c === h) { this.aviso('Você está em segurança', 'Agora você comanda os aliados que ficaram.', 3); som.toca('confirma'); } break; }
      case 'alerta': this.aviso(`${e.s} s`, m.humano.estado === 'ativo' && m.humano.time === m.modo.ativa() ? 'Confirme a saída no portal verde.' : '', 1.4); som.toca('alerta'); break;
      case 'zero': this.aviso('TEMPO ZERO', '', 2.5); som.toca('queda'); break;
      case 'vitimaVista': if (m.ch[e.por].time === h.time) { this.feed(`Pedido de ajuda: ${m.modo.v[e.id].local}`); som.toca('ajuda'); } break;
      case 'vitimaCom': this.feed(`${this.nome(m.ch[e.por])} está com uma pessoa`); break;
      case 'entrega': this.feed(`${this.nome(m.ch[e.de])} entregou a ${this.nome(m.ch[e.para])}`); break;
      case 'extraida': this.aviso(`Extração confirmada · ${e.total} de 3`, '', 2.4); som.toca('confirma'); break;
      case 'reanimado': this.feed(`${this.nome(m.ch[e.por])} ajudou ${this.nome(m.ch[e.id])}`); if (e.id === h.id) { this.aviso('Você voltou com 40 de vida', '', 2); this.J.controles.yaw = h.yaw; } break;
      case 'plano': if (e.id === h.id) this.feed(`Você começa por <b>${m.mapa.zero[e.base].nome}</b>`); break;
      case 'eliminado': if (e.id === h.id) this.aviso('Você está fora desta rodada', 'Agora você comanda os aliados.', 3.5); break;
      case 'resposta': this.feed(`${this.nome(m.ch[e.id])}: “${e.texto}”`); break;
      case 'sinal': if (e.de !== h.id) this.feed(`${this.nome(m.ch[e.de])}: ${ORDENS.find((o) => o.id === e.ordem).nome}`); som.toca('ajuda'); break;
      case 'fimRodada': { this.fechaPainel(); this.fechaRadial(); const r = e.res; const eq = m.equipes; this.aviso(e.final ? 'Fim da partida' : 'Fim da rodada', `${r.motivo} · ${eq[0].curto} ${Math.round(r.pontos[0])} × ${Math.round(r.pontos[1])} ${eq[1].curto}`, 5.5); som.toca('fim'); if (e.final) setTimeout(() => { if (this.J.partida === m) { this.J.controles.ativo = false; if (document.pointerLockElement) document.exitPointerLock(); this.J.telas.resultado(m); } }, 3200); break; }
    }
  }

  // ---------- atualização por quadro
  atualiza(dt) {
    const m = this.m; if (!m) return; const h = m.humano, e = this.el, md = m.modo, eq = m.equipes;
    if (this.tAviso > 0) { this.tAviso -= dt; if (this.tAviso <= 0) e.aviso.classList.remove('on'); }
    if (this.tDano > 0) { this.tDano -= dt; if (this.tDano <= 0) e.dano.style.opacity = h.hp <= 25 && h.estado === 'ativo' ? 0.35 : 0; }
    if (m.fase === 'contagem') { const n = Math.ceil(m.tFase); if (n !== this.contou && n > 0 && n <= 3) { this.contou = n; this.aviso(String(n), this.papelTexto()[0], 1.1); this.J.som.toca('conta'); } }
    // vida e cargas
    e.vida.firstElementChild.style.transform = `scaleX(${h.hp / C.HP})`; e.vida.lastElementChild.textContent = Math.round(h.hp); e.vida.classList.toggle('baixa', h.hp <= 40);
    e.cargas.forEach((c, i) => c.classList.toggle('on', i < h.cargas)); const at = h.estado === 'ativo'; if (at !== this.eraAtivo) { this.eraAtivo = at; e.mira.style.visibility = at ? '' : 'hidden'; document.getElementById('h-cargas').style.visibility = at ? '' : 'hidden'; document.getElementById('botoes').style.visibility = at ? '' : 'hidden'; }
    e.bEsq.querySelector('u').style.setProperty('--cd', Math.round(h.tEsquiva / C.DODGE_CD * 360) + 'deg');
    // interação
    const alvo = h.estado === 'ativo' && !this.painelAberto ? h.alvoInter : null; e.inter.hidden = !alvo; e.bInter.classList.toggle('pode', !!alvo);
    if (alvo) { e.inter.firstElementChild.textContent = (this.J.toque ? 'Segure Interagir · ' : 'Segure R · ') + alvo.rotulo; e.inter.querySelector('i').style.width = (h.inter && h.inter.chave === alvo.chave ? Math.min(1, h.inter.t / h.inter.tempo) * 100 : 0) + '%'; }
    // mira: mostra quando há adversário visível no alcance
    this.tLento -= dt; if (this.tLento <= 0) { this.tLento = 0.12; this.lento(); }
    // mapa da equipe (segurar)
    const mostra = this.J.controles.mostraMapa && !this.painelAberto; if (mostra !== !e.planta.hidden) e.planta.hidden = !mostra; if (mostra) this.desenhaMapa();
  }
  lento() {
    const m = this.m, h = m.humano, e = this.el, md = m.modo, eq = m.equipes; const f = (n) => Math.round(n).toLocaleString('pt-BR');
    // estado
    let est = 'ATIVO', cls = ''; if (h.estado === 'caido') est = 'CAÍDO'; else if (h.estado === 'espera') est = 'VOLTANDO'; else if (h.estado === 'fora') est = 'FORA'; else if (h.estado === 'salvo') { est = 'SEGURO'; cls = 'seguro'; } else if (h.parado) est = 'AGUARDE'; else if (h.carrega) est = h.carrega.tipo === 'transporte' ? 'LEVANDO' : 'CONDUZINDO'; else if (h.prot > 0) est = 'PROTEGIDO'; else if (m.o.modo === 'zero' && m.fase === 'jogo') { est = 'EM RISCO'; cls = 'risco'; }
    e.estado.textContent = est; e.estado.className = cls || (est !== 'ATIVO' ? 'muda' : '');
    // relógio e placar
    let resta = m.o.modo === 'zero' ? (m.fase === 'preparo' ? md.prep : md.relogio) : md.resta; if (m.fase === 'contagem') resta = m.o.modo === 'zero' ? C.ZERO_PREP : md.duracao;
    e.tempo.textContent = mmss(resta); e.tempo.classList.toggle('fim', resta <= 10 && m.fase === 'jogo');
    { const [L, R] = this.lados; if (m.o.modo === 'dominio') { e.pa.textContent = f(md.projetado(L)); e.pb.textContent = f(md.projetado(R)); } else { e.pa.textContent = f(m.placar[L]); e.pb.textContent = f(m.placar[R]); } }
    e.modo.textContent = (MODOS[m.o.modo]?.nome || 'TREINO') + (m.nRodadas > 1 ? ` · ${m.rodada + 1}/${m.nRodadas}` : '') + (m.o.modo === 'zero' && m.fase === 'preparo' ? ' · PREPARO' : '') + (this.J.vel > 1 ? ' · 2×' : '');
    // mira
    let alvoNaMira = false, longe = true; if (h.estado === 'ativo') { const o = m.olho(h, _a), d = m.direcao(h.cmd.yaw, h.cmd.pitch, _d); for (const c of m.ch) { if (c.time === h.time || c.estado !== 'ativo') continue; const p = m.peito(c, _b); const v = p.clone().sub(o); const dist = v.length(); if (dist > C.RANGE + 6) continue; if (v.normalize().angleTo(d) < 0.07 + 0.35 / dist && m.world.livre(o, p)) { alvoNaMira = true; longe = dist > C.RANGE; } } }
    e.mira.classList.toggle('alvo', alvoNaMira && !longe); e.mira.classList.toggle('longe', alvoNaMira && longe);
    // espera
    if (h.estado === 'espera') { e.espera.hidden = false; e.espera.innerHTML = `Você volta em<b>${Math.ceil(h.espera)} s</b>Cada queda tira um pouco do bônus da equipe.`; } else if (h.estado === 'caido') { e.espera.hidden = false; e.espera.innerHTML = `Aguardando ajuda<b>${Math.ceil(h.espera)} s</b>${h.revivido ? 'Você já foi ajudado nesta rodada.' : 'Um aliado precisa ficar 2 s com você.'}`; } else e.espera.hidden = true;
    // Zero, antes da liberação: quem vai desativar escolhe a primeira base da busca
    { const P = this.elPlano || (this.elPlano = document.getElementById('h-plano')); const z = m.o.modo === 'zero' ? md : null; const mostra = !!z && m.fase === 'preparo' && h.time !== z.ativa() && h.estado === 'ativo';
      if (mostra) { const k = z.bases.join(',') + '|' + (z.plano[h.id] ?? '-') + '|' + m.rodada; if (k !== this.planoKey) { this.planoKey = k; P.innerHTML = '<span>Por onde você começa a busca?</span><div>' + z.bases.map((b) => `<button class="b3 ${z.plano[h.id] === b ? '' : 'escuro'}" data-b="${b}">${m.mapa.zero[b].nome}</button>`).join('') + '</div>'; P.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { z.planeja(h, +b.dataset.b); this.J.som.toca('toque'); } }; } }
      else this.planoKey = '';
      P.hidden = !mostra; document.getElementById('jogo').classList.toggle('travado', mostra); }
    // fora da rodada: comando da equipe (ou relógio acelerado, se não sobrou ninguém)
    { const fora = (h.estado === 'fora' || h.estado === 'salvo') && m.fase === 'jogo'; const al = fora ? this.aliadoVisto() : null; const F = this.elFora || (this.elFora = document.getElementById('h-fora'));
      if (!this.foraPronto) { this.foraPronto = true; F.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const J = this.J; if (b.dataset.f === 'ordem') this.radial(); if (b.dataset.f === 'troca') { J.visto = (J.visto || 0) + 1; } if (b.dataset.f === 'rapido') { J.rapido = !J.rapido; b.setAttribute('aria-pressed', J.rapido ? 'true' : 'false'); } }; }
      document.getElementById('jogo').classList.toggle('fora', fora); F.hidden = !fora;
      if (fora) { const n = m.ativos(h.time).length; F.querySelector('span').innerHTML = al ? `Você ${h.estado === 'salvo' ? 'saiu em segurança' : 'está fora desta rodada'}. Agora você comanda: vendo <b>${al.nome}</b>.` : `Sua equipe ${h.estado === 'salvo' ? 'já saiu' : 'está fora'}. O relógio corre acelerado até o fim da rodada.`; F.querySelector('div').hidden = !al; F.querySelector('[data-f=troca]').hidden = n < 2; }
      else if (this.J.rapido) { this.J.rapido = false; F.querySelector('[data-f=rapido]').setAttribute('aria-pressed', 'false'); } }
    // painel de objetivo
    let html = '', dica = '';
    if (m.o.modo === 'dominio') {
      const S = m.mapa.setores; const ordem = [7, 6, 2, 1, 0, 8, 3, 5, 4]; // 3×3 lembrando a planta: oeste | centro | leste
      html = '<div class="g9">' + ordem.map((i) => { const s = md.s[i]; const cor = s.dono >= 0 ? eq[s.dono].cor : 'rgba(120,130,150,.55)'; const pr = s.neut > 0 ? s.neut : s.prog; const corP = s.de >= 0 ? eq[s.de].cor : '#fff'; return `<i class="${h.setor === i ? 'eu ' : ''}${s.disputa ? 'disp' : ''}" style="background:${cor};${s.dono >= 0 ? 'color:#0a1226;text-shadow:none' : ''}">${curto(S[i].nome)}${pr > 0 ? `<u style="width:${Math.round(pr * 100)}%;background:${corP}"></u>` : ''}</i>`; }).join('') + '</div>';
      html += '<div class="dom">' + [h.time, 1 - h.time].map((t) => `<span style="color:${eq[t].cor}">${eq[t].curto} ${md.dominio(t)}%</span><span>× ${md.fator(t).toFixed(2).replace('.', ',')}</span>`).join('') + '</div>';
      if (h.setor >= 0) { const s = md.s[h.setor]; const txt = s.disputa ? 'Setor em disputa: o progresso parou.' : (s.dono === h.time ? 'Setor da sua equipe.' : (s.dono < 0 ? 'Conquistando…' : 'Tirando o setor da outra equipe…')); dica = `<b>${S[h.setor].nome}</b> (${S[h.setor].peso}%): ${txt}`; } else dica = 'Fora dos setores. Entre na casa ou vá para um dos jardins laterais.';
    } else if (m.o.modo === 'zero') {
      const A = md.ativa(), eu = h.time === A; let txt;
      if (m.fase === 'preparo' || m.fase === 'contagem') txt = eu ? 'Vá até uma base azul e segure Interagir para ativar o núcleo.' : (md.plano[h.id] !== undefined ? `Você começa por <b>${m.mapa.zero[md.plano[h.id]].nome}</b>. Os aliados dividem as outras bases.` : 'A outra equipe está escondendo o núcleo. Escolha por onde você começa a busca.');
      else if (eu) txt = h.estado === 'salvo' ? 'Você saiu. Falta o tempo zerar.' : `Núcleo em <b>${m.mapa.zero[md.nucleo].nome}</b>. Defenda e saia pelo portal verde antes do zero.`;
      else txt = md.achado ? `Núcleo em <b>${m.mapa.zero[md.nucleo].nome}</b>. Segure Interagir lá e resolva o painel.` : 'Chegue perto das bases azuis para descobrir onde está o núcleo.';
      dica = txt; html = `<div class="vit" style="flex-wrap:wrap">` + md.bases.map((b) => { const z = m.mapa.zero[b]; const sei = (eu && md.nucleo === b) || (!eu && md.achado && md.nucleo === b); const vazia = !eu && md.vistas.has(b) && md.nucleo !== b; return `<i style="flex:1 1 30%;border-color:${sei ? '#ff4a3d' : (vazia ? '#555' : '#66e6ff')};opacity:${vazia ? .5 : 1}">${sei ? '● ' : (vazia ? '✕ ' : '')}${z.nome}</i>`; }).join('') + '</div>';
      const ev = (t) => m.ch.filter((c) => c.time === t && c.estado === 'salvo').length; html += `<div class="o">Em segurança: <span style="color:${eq[0].cor}">${eq[0].curto} ${ev(0)}</span> · <span style="color:${eq[1].cor}">${eq[1].curto} ${ev(1)}</span></div>`;
    } else if (m.o.modo === 'resgate') {
      const R = md.resgate(), eu = h.time === R; const cor = { autonoma: '#7dffa8', assustada: '#ffd65a', transporte: '#ff7a7a' }, nm = { autonoma: 'Acompanha', assustada: 'Assustada', transporte: 'Transporte' };
      dica = eu ? (h.carrega ? 'Leve até o portal verde e fique 2 s lá.' : 'Ache as pessoas, segure Interagir e leve ao portal verde.') : 'Impeça a chegada ao portal verde. As pessoas não podem ser atingidas.'; html = `<div class="vit">` + md.v.map((v) => { const est = v.estado === 'extraida' ? '✓ Saiu' : (v.estado === 'espera' ? (v.vista || !eu ? v.local : 'Não vista') : 'A caminho'); return `<i style="border-color:${cor[v.tipo]};opacity:${v.estado === 'extraida' ? .55 : 1}">${nm[v.tipo]}<br>${est}</i>`; }).join('') + `</div><div class="o">De pé: <span style="color:${eq[0].cor}">${eq[0].curto} ${m.ativos(0).length}</span> · <span style="color:${eq[1].cor}">${eq[1].curto} ${m.ativos(1).length}</span></div>`;
    } else { html = `<div class="o">Acertos: <b>${h.st.acertos}</b> · Derrubados: <b>${md.acertos}</b></div>`; dica = 'Acerte os alvos que se movem. O lançador alcança 8 passos: a mira fica vermelha quando o alvo está no alcance.'; }
    { const lg = m.o.modo === 'zero' || m.o.modo === 'resgate'; if (lg !== this.largo) { this.largo = lg; document.getElementById('jogo').classList.toggle('largo', lg); } }
    if (html !== this.objKey) { this.objKey = html; e.obj.innerHTML = html; }
    if (dica !== this.dicaKey) { this.dicaKey = dica; e.dica.innerHTML = dica; }
  }

  // ---------- planta da casa (aparece no centro enquanto o Mapa está apertado): térreo e piso de cima lado a lado, na mesma escala
  fazPlantas() {
    const nav = this.J.world.nav; const P = 0.25; const cx = [[1e9, -1e9, 1e9, -1e9], [1e9, -1e9, 1e9, -1e9]]; this.nos = [[], []];
    for (let i = 0; i < nav.n; i++) { const a = nav.y(i) < 3 ? 0 : 1; const x = nav.x(i), z = nav.z(i); this.nos[a].push(i); if (this.J.mapa.setorNo[i] < 0) continue; const c = cx[a]; c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], z); c[3] = Math.max(c[3], z); }
    // a planta enquadra os cômodos e os jardins que valem ponto; do terreno em volta entra só uma faixa
    this.pCx = cx;
    const M = 2.2, G = 30, TOPO = 52, BASE = 34; const w = cx.map((c) => c[1] - c[0] + 2 * M), hgt = cx.map((c) => c[3] - c[2] + 2 * M); const k = Math.min((1500 - G * 3) / (w[0] + w[1]), 13); this.pk = k; this.pP = P;
    const H = Math.ceil(Math.max(hgt[0], hgt[1]) * k) + TOPO + BASE; const W = Math.ceil((w[0] + w[1]) * k) + G * 3; this.pW = W; this.pH = H;
    this.pOrig = [0, 1].map((a) => ({ x: G + (a ? w[0] * k + G : 0) - (cx[a][0] - M) * k, z: TOPO + (H - TOPO - BASE - hgt[a] * k) / 2 - (cx[a][2] - M) * k, cx: G + (a ? w[0] * k + G : 0) + w[a] * k / 2 }));
    // centro de cada setor em cada andar (para o nome ficar em cima do cômodo)
    this.pCentro = [{}, {}]; for (const a of [0, 1]) { const ac = {}; for (const i of this.nos[a]) { const s = this.J.mapa.setorNo[i]; if (s < 0) continue; const q = ac[s] || (ac[s] = [0, 0, 0]); q[0] += nav.x(i); q[1] += nav.z(i); q[2]++; } for (const s in ac) if (ac[s][2] > 60) this.pCentro[a][s] = [ac[s][0] / ac[s][2], ac[s][1] / ac[s][2]]; }
    this.plantas = true; this.pFundo = document.createElement('canvas'); this.pFundo.width = W; this.pFundo.height = H;
  }
  // fundo de pergaminho, feito uma vez: papel envelhecido, moldura dupla, títulos e rosa dos ventos
  fazPergaminho() {
    const W = this.pW, H = this.pH; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#dcc79c'; g.fillRect(0, 0, W, H); let gr = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62); gr.addColorStop(0, 'rgba(240,226,190,.9)'); gr.addColorStop(1, 'rgba(150,112,62,.75)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${90 + rnd() * 40 | 0},${60 + rnd() * 30 | 0},30,${0.03 + rnd() * 0.05})`; const t = 1 + rnd() * 5; g.fillRect(rnd() * W, rnd() * H, t, t * (0.4 + rnd())); }
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(110,78,40,${0.05 + rnd() * 0.06})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const y = rnd() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + rnd() * 30 - 15, W * 0.7, y + rnd() * 30 - 15, W, y + rnd() * 20 - 10); g.stroke(); }
    g.strokeStyle = '#3a2a18'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16); g.lineWidth = 1.5; g.strokeRect(15, 15, W - 30, H - 30);
    for (const [x, y] of [[15, 15], [W - 15, 15], [15, H - 15], [W - 15, H - 15]]) { g.fillStyle = '#3a2a18'; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.closePath(); g.fill(); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    const titulo = (t, x) => { g.font = '900 23px Cinzel,Georgia,serif'; g.textAlign = 'center'; g.fillStyle = '#2c1e10'; g.fillText(t, x, 40); const w = g.measureText(t).width / 2 + 12; g.strokeStyle = '#2c1e10'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w, 32); g.lineTo(x + s * (w + 44), 32); g.stroke(); g.beginPath(); g.arc(x + s * (w + 50), 32, 3, 0, 7); g.fill(); } };
    titulo('TÉRREO E JARDINS', this.pOrig[0].cx); titulo('1º ANDAR', this.pOrig[1].cx);
    // rosa dos ventos, no canto de baixo do lado do piso de cima
    { const x = W - 62, y = H - 62; g.save(); g.translate(x, y); g.strokeStyle = '#3a2a18'; g.fillStyle = '#3a2a18'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 24, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); const L = i % 2 ? 36 : 20; g.beginPath(); g.moveTo(0, -L); g.lineTo(5, 0); g.lineTo(-5, 0); g.closePath(); if (i % 2) g.fill(); else g.stroke(); } g.restore(); g.font = '900 15px Cinzel,serif'; g.textAlign = 'center'; g.fillStyle = '#2c1e10'; g.fillText('N', x, y - 40); }
    g.font = '900 13px Cinzel,serif'; g.textAlign = 'left'; g.fillStyle = 'rgba(44,30,16,.8)'; g.fillText('A CASA DA COSTA · 1867', 30, H - 26);
    return c;
  }
  // paredes a tinta: toda borda de piso sem vizinho vira um traço (as portas ficam abertas sozinhas); feito uma vez
  fazParedes() {
    const nav = this.J.world.nav, k = this.pk, P = this.pP; const c = document.createElement('canvas'); c.width = this.pW; c.height = this.pH; const g = c.getContext('2d'); g.lineCap = 'round';
    for (const a of [0, 1]) { const o = this.pOrig[a], cx = this.pCx[a]; const tem = new Set(); const q = (v) => Math.round(v / P); for (const i of this.nos[a]) tem.add(q(nav.x(i)) + ',' + q(nav.z(i)));
      const seg = []; for (const i of this.nos[a]) { const x = nav.x(i), z = nav.z(i); if (x < cx[0] - 2 || x > cx[1] + 2 || z < cx[2] - 2 || z > cx[3] + 2) continue; const ix = q(x), iz = q(z); const X = o.x + ix * P * k, Z = o.z + iz * P * k, h = P * k / 2;
        if (!tem.has((ix - 1) + ',' + iz)) seg.push([X - h, Z - h, X - h, Z + h]); if (!tem.has((ix + 1) + ',' + iz)) seg.push([X + h, Z - h, X + h, Z + h]); if (!tem.has(ix + ',' + (iz - 1))) seg.push([X - h, Z - h, X + h, Z - h]); if (!tem.has(ix + ',' + (iz + 1))) seg.push([X - h, Z + h, X + h, Z + h]); }
      for (const [cor, lw, dy] of [['rgba(60,38,16,.45)', 5, 5], ['#2c1e10', 3.2, 0]]) { g.strokeStyle = cor; g.lineWidth = lw; g.beginPath(); for (const s2 of seg) { g.moveTo(s2[0], s2[1] + dy); g.lineTo(s2[2], s2[3] + dy); } g.stroke(); } }
    return c;
  }
  // chão pintado pela cor de quem domina, por cima do pergaminho; só refaz quando um setor muda de dono
  pintaChao() {
    const m = this.m, nav = this.J.world.nav, eq = m.equipes, k = this.pk, lado = Math.ceil(this.pP * k) + 1; const dom = m.o.modo === 'dominio'; const chave = dom ? m.modo.s.map((s) => s.dono).join('') : 'x'; if (chave === this.plantaKey) return; this.plantaKey = chave;
    if (!this.pPerg) { this.pPerg = this.fazPergaminho(); this.pPar = this.fazParedes(); }
    const g = this.pFundo.getContext('2d'); g.clearRect(0, 0, this.pW, this.pH); g.drawImage(this.pPerg, 0, 0);
    for (const a of [0, 1]) { const o = this.pOrig[a], cx = this.pCx[a]; for (const i of this.nos[a]) { const s = this.J.mapa.setorNo[i]; const x0 = nav.x(i), z0 = nav.z(i); if (x0 < cx[0] - 2 || x0 > cx[1] + 2 || z0 < cx[2] - 2 || z0 > cx[3] + 2) continue; const dono = dom && s >= 0 ? m.modo.s[s].dono : -1;
      g.fillStyle = dono >= 0 ? eq[dono].cor : (s >= 0 ? '#f4ead0' : '#cdb98d'); const x = Math.round(o.x + x0 * k - lado / 2), z = Math.round(o.z + z0 * k - lado / 2); g.fillRect(x, z, lado, lado); } }
    g.drawImage(this.pPar, 0, 0);
  }
  desenhaMapa() {
    const m = this.m, h = m.humano, cv = this.el.mapa, eq = m.equipes, a = this.J.ajustes; if (cv.width !== this.pW || cv.height !== this.pH) { cv.width = this.pW; cv.height = this.pH; this.pCaixa = ''; }
    { const cx2 = this.el.planta, aw = cx2.clientWidth - 16, ah = cx2.clientHeight - 14, ch = aw + 'x' + ah; if (ch !== this.pCaixa) { this.pCaixa = ch; const e2 = Math.min(aw / this.pW, ah / this.pH); cv.style.width = Math.floor(this.pW * e2) + 'px'; cv.style.height = Math.floor(this.pH * e2) + 'px'; } }
    this.pintaChao(); const g = cv.getContext('2d'); g.clearRect(0, 0, this.pW, this.pH); g.drawImage(this.pFundo, 0, 0); const k = this.pk; const an = (y) => (y < 3 ? 0 : 1); const X = (p) => this.pOrig[an(p.y)].x + p.x * k, Z = (p) => this.pOrig[an(p.y)].z + p.z * k;
    const texto = (t, x, y, cor = '#2c1e10', tam = 19, fonte = 'Nunito,sans-serif') => { g.font = `900 ${tam}px ${fonte}`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = cor === '#2c1e10' || cor === '#7a2414' ? 'rgba(246,236,208,.92)' : 'rgba(30,20,10,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = cor; g.fillText(t, x, y); };
    
    if (m.o.modo === 'dominio' && a.mapaNomes !== false) for (const an2 of [0, 1]) for (const s in this.pCentro[an2]) { const c = this.pCentro[an2][s], S = m.mapa.setores[s], o = this.pOrig[an2]; const L = linhas(S.nome); const y0 = o.z + c[1] * k - (L.length * 19 + 18) / 2 + 15; { g.font = '900 17px Cinzel,Georgia,serif'; const lw = Math.max(...L.map((t) => g.measureText(t.toUpperCase()).width), 44) + 16, lh = L.length * 19 + 24, lx = o.x + c[0] * k - lw / 2, ly = y0 - 18; g.fillStyle = 'rgba(248,239,214,.88)'; g.strokeStyle = 'rgba(44,30,16,.75)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(lx, ly, lw, lh, 6); g.fill(); g.stroke(); } L.forEach((t, i) => texto(t.toUpperCase(), o.x + c[0] * k, y0 + i * 19, '#2c1e10', 17, 'Cinzel,Georgia,serif')); texto(S.peso + '%', o.x + c[0] * k, y0 + L.length * 19 + 1, '#7a2414', 18); }
    if (m.o.modo === 'zero') { const z = m.modo; const eu = h.time === z.ativa(); for (const b of z.bases) { const p = m.mapa.zero[b].pos; const sei = z.nucleo === b && (eu || z.achado); const vazia = !eu && z.vistas.has(b) && z.nucleo !== b; g.fillStyle = sei ? '#ff4a3d' : (vazia ? '#667' : '#66e6ff'); g.strokeStyle = '#0a1226'; g.lineWidth = 3; g.beginPath(); g.arc(X(p), Z(p), sei ? 15 : 11, 0, 7); g.fill(); g.stroke(); if (a.mapaNomes !== false) { const L = linhas(m.mapa.zero[b].nome); L.forEach((t, i) => texto(t.toUpperCase(), X(p), Z(p) - 20 - (L.length - 1 - i) * 17, '#2c1e10', 15, 'Cinzel,Georgia,serif')); } } }
    if (m.o.modo === 'zero' || m.o.modo === 'resgate') m.mapa.portais.forEach((p, i) => { if (m.o.modo === 'resgate' && i) return; g.strokeStyle = '#1f9a52'; g.lineWidth = 6; g.beginPath(); g.arc(X(p.pos), Z(p.pos), 16, 0, 7); g.stroke(); texto(m.o.modo === 'zero' ? 'Saída' : 'Extração', X(p.pos), Z(p.pos) - 22, '#0e5a2c'); });
    if (m.o.modo === 'resgate') for (const v of m.modo.v) { if (v.estado === 'extraida' || (!v.vista && h.time === m.modo.resgate())) continue; g.fillStyle = { autonoma: '#7dffa8', assustada: '#ffd65a', transporte: '#ff7a7a' }[v.tipo]; g.strokeStyle = '#0a1226'; g.lineWidth = 3; g.fillRect(X(v.pos) - 9, Z(v.pos) - 9, 18, 18); g.strokeRect(X(v.pos) - 9, Z(v.pos) - 9, 18, 18); }
    for (const s of m.sinais) if (s.time === h.time) { g.strokeStyle = '#ffd24a'; g.lineWidth = 5; g.beginPath(); g.arc(X(s.pos), Z(s.pos), 15 + (8 - s.t) % 2 * 7, 0, 7); g.stroke(); }
    // só a equipe aparece na planta
    for (const c of m.ch) { if (c.time !== h.time || (c.estado !== 'ativo' && c.estado !== 'caido')) continue; g.save(); g.translate(X(c.pos), Z(c.pos)); g.rotate(-c.yaw); g.fillStyle = c === h ? '#fff' : eq[c.time].cor; g.strokeStyle = '#1a1008'; g.lineWidth = 4; const e2 = c === h ? 1.25 : 1; g.beginPath(); g.moveTo(0, -17 * e2); g.lineTo(12 * e2, 12 * e2); g.lineTo(0, 6 * e2); g.lineTo(-12 * e2, 12 * e2); g.closePath(); g.fill(); g.stroke(); g.restore(); texto(c === h ? 'VOCÊ' : c.nome, X(c.pos), Z(c.pos) + 32, '#2c1e10', 16); }
  }

  // ---------- sinais para os aliados
  // quem o jogador acompanha depois de sair da rodada
  aliadoVisto() { const m = this.m, h = m.humano; const al = m.ativos(h.time); if (!al.length) return null; return al[(this.J.visto || 0) % al.length]; }
  radial() {
    const m = this.m; if (!m || m.fase === 'fim' || this.painelAberto) return; const h0 = m.humano; const fora = h0.estado === 'fora' || h0.estado === 'salvo';
    if (h0.estado !== 'ativo' && !(fora && m.fase === 'jogo' && this.aliadoVisto())) return; if (this.radialAberto) return this.fechaRadial();
    if (fora) { if (this.tSinal && performance.now() - this.tSinal < 2000) { this.feed('Espere 2 s entre uma ordem e outra.'); return; }
      this.radialAberto = true; this.radialNovo = false; this.tRadial = performance.now(); const r = this.el.radial; r.hidden = false; const al = this.aliadoVisto();
      const L = [['reagrupar', '🔁', 'Reagrupar em ' + al.nome], ['aguarde', '✋', 'Aguardem'], ['avance', '⚡', 'Avancem']];
      r.innerHTML = '<div class="com">' + L.map((o) => `<button class="b3" data-o="${o[0]}">${o[1]} ${o[2]}</button>`).join('') + '</div>';
      r.onclick = (e) => { if (performance.now() - this.tRadial < 350) return; const b = e.target.closest('button'); const a2 = this.aliadoVisto(); if (b && a2) { m.sinal(h0, b.dataset.o, a2.pos, a2); this.feed('Você: ' + b.textContent.trim().replace(/^\S+\s/, '')); this.tSinal = performance.now(); } this.fechaRadial(); };
      return; }
    if (this.tSinal && performance.now() - this.tSinal < 2000) { this.feed('Espere 2 s entre um sinal e outro.'); return; }
    this.radialAberto = true; this.tRadial = performance.now(); this.J.controles.solta(); if (document.pointerLockElement) document.exitPointerLock(); const r = this.el.radial; r.hidden = false;
    // o toque que abriu o menu não pode fechá-lo ao soltar o dedo (mesmo num toque demorado): só vale o próximo toque
    this.radialNovo = true; addEventListener('pointerdown', () => { this.radialNovo = false; }, { once: true, capture: true });
    r.innerHTML = '<div>' + ORDENS.map((o) => `<button class="b3" data-o="${o.id}">${o.icone} ${o.nome}</button>`).join('') + '</div>';
    r.onclick = (e) => { if (this.radialNovo || performance.now() - this.tRadial < 350) return; const b = e.target.closest('button'); if (b) { const h = m.humano; let pos = h.pos; if (b.dataset.o === 'investigue') { const o = m.olho(h, _a), d = m.direcao(h.cmd.yaw, h.cmd.pitch, _d); const hit = m.world.raySolid(o, d, 40); pos = hit ? hit.point.clone() : o.clone().addScaledVector(d, 12); } m.sinal(h, b.dataset.o, pos); this.feed(`Você: ${ORDENS.find((o) => o.id === b.dataset.o).nome}`); this.tSinal = performance.now(); } this.fechaRadial(); };
  }
  fechaRadial() { this.radialAberto = false; this.el.radial.hidden = true; }

  // ---------- pausa (congela só o solo)
  pausa(on) {
    const p = this.el.pausa; p.hidden = !on; if (!on) return; const J = this.J;
    p.innerHTML = `<div class="cx pn" style="text-align:center"><div class="tit" style="font-size:26px;color:var(--ouro);margin-bottom:10px">Pausa</div><div class="chips" style="justify-content:center"><button class="b3" data-a="segue">Continuar</button><button class="b3 escuro" data-a="aj">Ajustes</button><button class="b3 escuro" data-a="man">Como jogar</button><button class="b3 escuro" data-a="sai">Sair da partida</button></div></div>`;
    p.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; J.som.toca('toque'); if (b.dataset.a === 'segue') J.pausa(); if (b.dataset.a === 'sai') { p.hidden = true; J.pausado = false; J.sai(); } if (b.dataset.a === 'aj') { p.hidden = true; J.telas.ajustes(() => { J.telas.fecha(); this.pausa(true); }); } if (b.dataset.a === 'man') { p.hidden = true; J.telas.manual(false); } };
  }

  // ---------- painel do Zero: três cilindros de 0 a 9; um deles está escondido atrás de um desafio
  abrePainel() {
    const m = this.m, z = m.modo; this.painelAberto = true; this.J.controles.solta(); if (document.pointerLockElement) document.exitPointerLock();
    this.pn = { sel: [0, 0, 0], revelado: z.revelado }; this.el.painel.hidden = false; this.desenhaPainel();
  }
  fechaPainel() { if (this.pn && this.pn.timer) clearInterval(this.pn.timer); this.painelAberto = false; this.el.painel.hidden = true; this.pn = null; const m = this.m; if (m && m.humano.inter && m.humano.inter.aberto) m.humano.inter = null; }
  desenhaPainel(msg = '') {
    const m = this.m, z = m.modo, p = this.pn, el = this.el.painel; const dica = z.codigo.map((d, i) => (i === z.oculto && !p.revelado ? '?' : d)).join(' • ');
    el.innerHTML = `<div class="cx pn pz"><div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><h3 style="flex:1;margin:0">Painel do núcleo · o relógio não para</h3><button class="b3 escuro" data-a="fecha" style="padding:6px 12px">Fechar</button></div>
      <div class="pz2"><div><div class="dica">${dica}</div><div class="cil">${[0, 1, 2].map((i) => `<div><button class="b3 escuro" data-up="${i}">▲</button><b>${p.sel[i]}</b><button class="b3 escuro" data-dn="${i}">▼</button></div>`).join('')}</div></div>
      <div><div id="pn-mini"><p class="nota" style="text-align:center;margin:0 0 8px">${msg || (p.revelado ? 'Gire os três cilindros até formar o código e confirme.' : 'Falta um número. Vença o desafio para descobrir.')}</p></div>
      <div class="chips" style="justify-content:center" id="pn-acoes">${p.revelado ? '' : '<button class="b3 azul" data-a="desafio">Descobrir o número</button>'}<button class="b3" data-a="confirma">Confirmar</button></div></div></div></div>`;
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b || p.travado) return; this.J.som.toca('toque'); if (b.dataset.up !== undefined) { p.sel[+b.dataset.up] = (p.sel[+b.dataset.up] + 1) % 10; this.desenhaPainel(); } else if (b.dataset.dn !== undefined) { p.sel[+b.dataset.dn] = (p.sel[+b.dataset.dn] + 9) % 10; this.desenhaPainel(); } else if (b.dataset.a === 'fecha') this.fechaPainel(); else if (b.dataset.a === 'desafio') this.desafio(); else if (b.dataset.a === 'confirma') { if (p.sel.every((v, i) => v === z.codigo[i])) { const h = m.humano; this.painelAberto = false; this.el.painel.hidden = true; z.resolve(h); } else { this.J.som.toca('vazio'); this.desenhaPainel('Código errado. Confira os cilindros.'); } } };
  }
  desafio() {
    const m = this.m, z = m.modo, p = this.pn; const area = this.el.painel.querySelector('#pn-mini'); const bd = this.el.painel.querySelector('[data-a=desafio]'); if (bd) bd.hidden = true; const ganhou = () => { p.revelado = true; z.revelado = true; this.J.som.toca('confirma'); this.desenhaPainel(`O número que faltava é ${z.codigo[z.oculto]}.`); };
    const errou = () => { z.erros++; p.travado = true; this.J.som.toca('vazio'); area.innerHTML = '<p class="nota" style="text-align:center">Errou. O desafio recomeça em 2 s.</p>'; setTimeout(() => { if (this.pn === p) { p.travado = false; this.desafio(); } }, 2000); };
    if (p.timer) clearInterval(p.timer);
    if (z.mini === 'memoria') { // observar 2 s uma sequência e recuperar a posição destacada
      const seq = Array.from({ length: 5 }, () => Math.floor(Math.random() * 10)); const pos = Math.floor(Math.random() * 5);
      area.innerHTML = `<p class="nota" style="text-align:center">Memória: guarde o número marcado.</p><div class="mini-g" style="grid-template-columns:repeat(5,50px)">${seq.map((n, i) => `<button class="b3 ${i === pos ? '' : 'escuro'}" style="width:50px;height:50px" disabled>${n}</button>`).join('')}</div>`;
      p.travado = true; setTimeout(() => { if (this.pn !== p) return; p.travado = false; const ops = new Set([seq[pos]]); while (ops.size < 4) ops.add(Math.floor(Math.random() * 10)); const l = [...ops].sort(() => Math.random() - 0.5); area.innerHTML = `<p class="nota" style="text-align:center">Qual era o número marcado?</p><div class="mini-g" style="grid-template-columns:repeat(4,58px)">${l.map((n) => `<button class="b3 azul" data-m="${n}">${n}</button>`).join('')}</div>`; area.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); (+b.dataset.m === seq[pos] ? ganhou : errou)(); }; }, 2000);
    } else if (z.mini === 'percepcao') { // achar a única figura de contorno diferente
      const dif = Math.floor(Math.random() * 9); const lados = 5 + Math.floor(Math.random() * 2); const fig = (n) => { const pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 - 1.57; return `${24 + 17 * Math.cos(a)},${24 + 17 * Math.sin(a)}`; }).join(' '); return `<svg viewBox="0 0 48 48" width="44"><polygon points="${pts}" fill="none" stroke="#bff3ff" stroke-width="3.5" stroke-linejoin="round"/></svg>`; };
      area.innerHTML = `<p class="nota" style="text-align:center">Percepção: toque na figura diferente.</p><div class="mini-g">${Array.from({ length: 9 }, (_, i) => `<button class="b3 escuro" data-m="${i}">${fig(i === dif ? lados + 1 : lados)}</button>`).join('')}</div>`;
      area.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); (+b.dataset.m === dif ? ganhou : errou)(); };
    } else { // parar o cursor dentro da faixa marcada
      const a = 20 + Math.random() * 55, w = 16; area.innerHTML = `<p class="nota" style="text-align:center">Sincronia: pare o cursor dentro da faixa verde.</p><div class="sinc"><i style="left:${a}%;width:${w}%"></i><u></u></div><div class="chips" style="justify-content:center"><button class="b3 azul" data-m="1">Parar</button></div>`;
      const u = area.querySelector('u'); let x = 0, dir = 1; p.timer = setInterval(() => { x += dir * 2.2; if (x > 98 || x < 0) dir = -dir; u.style.left = x + '%'; }, 16);
      area.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); clearInterval(p.timer); p.timer = null; (x >= a && x <= a + w ? ganhou : errou)(); };
    }
  }
}
