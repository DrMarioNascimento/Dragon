// Telas fora da partida: início, preparo, manual, ajustes e resultado.
import { EQUIPES, CONFRONTOS, NIVEIS, PERFIS } from './config.js';
import { CT, lugar, aplicaLayout } from './layout.js';
import { ARMAS } from './armas.js';
import { ITENS, TESTE, envia, deveConvidar, adia } from './escala.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const IC = {
  rescue: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.6-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.4-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v5M9.5 11.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  zero: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 13V8M9 2h6M12 2v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  dom: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 5h12l-3 4 3 4H5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};
const MODOS = {
  resgate: { nome: 'RESCUE', sub: 'Operação Resgate', frase: 'Leve três pessoas até a saída. Na volta, impeça que saiam.', tempo: '2 rodadas de 3 min', cls: 'r', ic: IC.rescue },
  zero: { nome: 'ZERO', sub: 'Contagem regressiva', frase: 'Esconda o núcleo e saia a tempo. Na volta, ache e desligue.', tempo: '2 rodadas de 2 min', cls: 'z', ic: IC.zero },
  dominio: { nome: 'DOMINATION', sub: 'Setores', frase: 'Conquiste a casa cômodo por cômodo e mantenha a equipe de pé.', tempo: '1 partida de 3 min', cls: 'd', ic: IC.dom },
};
export { MODOS };
const BT_TELA = '<button class="b3 mini escuro" data-a="tela" aria-label="Tela cheia" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>';
const ASSINA = '© Studio Dragon Games · Criação e Desenvolvimento · Prof. Mário César Nascimento, PhD';

export class Telas {
  constructor(J) { this.J = J; this.raiz = document.getElementById('telas'); }
  mostra(html, vidro = false) { this.raiz.innerHTML = ''; const t = el(`<div class="tela${vidro ? ' vidro' : ''}">${html}</div>`); this.raiz.appendChild(t); this.raiz.classList.add('on'); t.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { this.J.som.liga(); this.J.som.toca('toque'); if (b.dataset.a === 'tela') this.J.telaCheia(); } }); return t; }
  fecha() { this.raiz.classList.remove('on'); this.raiz.innerHTML = ''; }
  aviso(txt) { const a = el(`<div style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:70;background:rgba(6,12,28,.94);border:2px solid var(--ouro);padding:9px 14px;border-radius:14px;font-weight:800;font-size:13.5px;max-width:86vw;text-align:center">${txt}</div>`); document.body.appendChild(a); setTimeout(() => a.remove(), 4200); }
  carregando(p, txt) { if (!this.car) { this.car = this.mostra(`<div style="height:100%;display:grid;place-items:center;text-align:center"><div style="width:min(440px,84vw)"><div class="tit" style="font-size:clamp(30px,9vh,56px);color:var(--ouro);text-shadow:0 3px 0 #5a3a08">DRAGON ARENA</div><p class="nota" id="car-t"></p><div class="barra"><i id="car-b"></i></div></div></div>`); } const b = document.getElementById('car-b'); if (b) { b.style.width = Math.round(p * 100) + '%'; document.getElementById('car-t').textContent = txt; } }
  erro(txt) { this.car = null; const t = this.mostra(`<div style="height:100%;display:grid;place-items:center;text-align:center"><div><p style="max-width:70vw">${txt}</p><button class="b3">Tentar de novo</button></div></div>`); t.querySelector('button').onclick = () => location.reload(); }
  par() { return CONFRONTOS[this.J.confronto].map((id) => EQUIPES[id]); }

  // ---------- início: sempre com o nome das duas equipes
  inicio() {
    this.car = null; const [a, b] = this.par(); const J = this.J;
    const t = this.mostra(`
      <div class="topo"><div class="tit">DRAGON ARENA<small>Um jogo de equipes. Três maneiras de vencer.</small></div>
        <button class="b3 mini escuro" data-a="manual" aria-label="Como jogar"><b style="font-family:Cinzel;font-size:20px">i</b></button>
        <button class="b3 mini escuro" data-a="ajustes" aria-label="Ajustes"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
        <button class="b3 mini escuro" data-a="tela" aria-label="Tela cheia" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>
      <div class="duelo"><figure><img src="assets/equipes/${a.id}-anim.webp" alt=""><figcaption style="color:${a.cor}">${a.nome}</figcaption></figure><div class="x">×</div><figure><img src="assets/equipes/${b.id}-anim.webp" alt=""><figcaption style="color:${b.cor}">${b.nome}</figcaption></figure></div>
      <div class="modos">${Object.entries(MODOS).map(([id, m]) => { const q = (J.guarda.le('vitorias', {})[id]) || {}; return `<button class="modo ${m.cls}" data-modo="${id}">${m.ic}<b>${m.nome}</b><span>${m.frase}</span><i>${m.tempo}</i><em class="estrelas" aria-label="Níveis já vencidos: ${NIVEIS.filter((n, i) => q[i]).length} de 5">${NIVEIS.map((n, i) => `<u class="${q[i] ? 'on' : ''}">★</u>`).join('')}</em></button>`; }).join('')}</div>
      ${(() => { const u = J.guarda.le('ultimo', null); return u ? `<div class="ultimo"><b>Sua última partida</b> · ${u.modo} no nível ${u.nivel} · ${u.a} ${u.pa.toLocaleString('pt-BR')} × ${u.pb.toLocaleString('pt-BR')} ${u.b} · ${u.venceu > 0 ? 'sua equipe venceu' : (u.venceu < 0 ? 'sua equipe perdeu' : 'empate')} · você: ${u.mira === null ? 'sem tiros' : 'mira ' + u.mira + '%'}, derrubou ${u.elim}, caiu ${u.quedas}, missão ${u.missao}</div>` : ''; })()}
      <div class="linha"><button class="b3 escuro" data-a="treino">Treino de 60 s · andar, mirar e atirar</button><button class="b3 ${J.guarda.le('respondeu', 0) ? 'escuro' : ''}" data-a="opina">${J.guarda.le('respondeu', 0) ? 'Dar opinião de novo' : 'Teste aberto · Dar opinião'}</button><span class="nota" style="margin-left:auto;text-align:right">Cenário: A Casa da Costa · teste ${J.VERSAO}<br>${ASSINA}</span></div>`);
    t.onclick = (e) => { const b2 = e.target.closest('button'); if (!b2) return; if (b2.dataset.modo) this.preparo(b2.dataset.modo); const a2 = b2.dataset.a; if (a2 === 'manual') this.manual(false); if (a2 === 'ajustes') this.ajustes(() => this.inicio()); if (a2 === 'treino') J.comeca({ modo: 'treino', nivel: 0, lado: J.escolha.lado || 0, treino: true }); if (a2 === 'opina') this.escala(() => this.inicio()); };
  }

  // ---------- preparo: equipe, formato, cenário e nível
  preparo(modo) {
    const J = this.J; const [a, b] = this.par(); const M = MODOS[modo]; let lado = J.escolha.lado || 0, nivel = J.escolha.nivel ?? 2; let perfis = J.sorteiaPerfis();
    const desenha = () => {
      const eq = [a, b]; const meus = perfis.slice(0, 2).map((p) => PERFIS.find((x) => x.id === p));
      const t = this.mostra(`
        <div class="topo"><button class="b3 mini escuro" data-a="volta" aria-label="Voltar">‹</button><div class="tit">${M.nome}<small>${M.sub} · ${M.tempo}</small></div>${BT_TELA}<button class="b3" data-a="vai" style="font-size:18px;padding:12px 26px">Começar</button></div>
        <div class="grade2">
          <div class="cx"><h3>Sua equipe nesta partida</h3><div class="lados">${eq.map((e, i) => `<button class="b3 ${i === lado ? 'sel' : 'escuro'}" data-lado="${i}"><img src="assets/equipes/${e.id}-p.webp" alt=""><span>${e.nome}</span></button>`).join('')}</div>
            <p class="nota" style="margin:8px 0 0">Você joga com <b>${meus[0].nome}</b> e <b>${meus[1].nome}</b>. ${meus[0].dica} ${meus[1].dica}</p></div>
          <div class="cx"><h3>Nível dos personagens virtuais</h3><div class="chips">${NIVEIS.map((n, i) => `<button class="b3 ${i === nivel ? '' : 'escuro'}" data-nivel="${i}">${n.nome}${((J.guarda.le('vitorias', {})[modo]) || {})[i] ? ' <span class="est1">★</span>' : ''}</button>`).join('')}</div>
            <p class="nota" style="margin:8px 0 0">Todo mundo tem a mesma vida, velocidade e arma. O nível muda só a rapidez da reação e a pontaria. No Aprendiz e no Iniciante, os adversários demoram mais para reagir a você.</p></div>
          <div class="cx"><h3>Formato</h3><div class="chips"><button class="b3">Solo</button><button class="b3 escuro trava" disabled>Cooperativo</button><button class="b3 escuro trava" disabled>Competitivo</button><button class="b3 escuro trava" disabled>Sala</button></div><p class="nota" style="margin:8px 0 0">Você, dois aliados virtuais e três adversários virtuais.</p></div>
          <div class="cx"><h3>Cenário</h3><div class="chips"><button class="b3">A Casa da Costa</button><button class="b3 escuro trava" disabled>Agência 0688</button><button class="b3 escuro trava" disabled>VestChip</button><button class="b3 escuro trava" disabled>Museu Mosaico</button></div></div>
        </div>
        <div class="cx" style="margin-top:10px"><h3>Sua arma</h3><div class="armas">${(() => { const ret = J.cena.retratosArmas(eq[lado].cor); return ARMAS.map((w) => `<button class="b3 ${J.ajustes.armaTipo === w.id ? 'sel' : 'escuro'}" data-arma="${w.id}"><img src="${ret[w.id + ':perfil']}" alt=""><b>${w.nome}</b><span>${w.frase}</span></button>`).join(''); })()}</div><p class="nota" style="margin:8px 0 0">Só muda a aparência. Alcance, cargas e força do disparo são iguais para todo mundo.</p></div>`);
      t.onclick = (e) => { const b2 = e.target.closest('button'); if (!b2 || b2.disabled) return; if (b2.dataset.lado !== undefined) { lado = +b2.dataset.lado; desenha(); } if (b2.dataset.nivel !== undefined) { nivel = +b2.dataset.nivel; desenha(); } if (b2.dataset.arma) { J.ajustes.armaTipo = b2.dataset.arma; J.aplica(); desenha(); } if (b2.dataset.a === 'volta') this.inicio(); if (b2.dataset.a === 'vai') { J.escolha.lado = lado; J.escolha.nivel = nivel; J.comeca({ modo, nivel, lado, perfis }); } };
    };
    desenha();
  }

  manual(primeira) {
    const J = this.J; const tq = J.toque;
    const t = this.mostra(`
      <div class="topo"><div class="tit">Como jogar<small>Dragon Arena · três contra três</small></div>${BT_TELA}<button class="b3" data-a="ok" style="font-size:18px;padding:12px 26px">Entendi</button></div>
      <div class="grade2 manual">
        <div class="cx"><p class="gancho">A casa inteira é o seu esconderijo.</p><p>Nesta partida você joga em uma equipe de três, em primeira pessoa. Parede, porta, móvel e canto de quarto servem para você se esconder e surpreender.</p>
          <ul>${tq ? `<li><b>Andar:</b> polegar esquerdo no direcional azul.</li><li><b>Girar:</b> polegar direito no direcional dourado. Para os lados, gira. Puxou para trás, dá meia-volta.</li><li><b>Mirar para cima e para baixo:</b> arraste o dedo em um lugar livre da tela ou em cima do botão vermelho.</li><li><b>Atirar:</b> botão vermelho. <b>Escudo:</b> esquiva, volta a cada 4 s.</li><li><b>Balão:</b> segure para interagir com o que brilha. <b>Mão:</b> pede algo aos aliados.</li><li><b>Mapa:</b> segure para ver a planta da casa.</li><li><b>Engrenagem:</b> muda lugar, tamanho e transparência de tudo, até no meio da partida.</li>` : '<li><b>Andar:</b> W A S D ou setas. <b>Mirar:</b> clique na tela e mova o mouse.</li><li><b>Atirar:</b> botão esquerdo do mouse. <b>Esquiva:</b> Espaço, volta a cada 4 s.</li><li><b>Interagir:</b> segure R perto do que brilha. <b>Mapa:</b> segure E. <b>Sinal:</b> Q.</li>'}</ul></div>
        <div class="cx"><p>O lançador tem <b>3 cargas</b>, alcança <b>8 passos</b> e cada acerto tira 25 de 100. As cargas voltam sozinhas.</p>
          <p><b style="color:#7dffa8">RESCUE</b> · leve as três pessoas até a extração. Depois os papéis trocam.</p>
          <p><b style="color:#ff8a78">ZERO</b> · sua equipe esconde o núcleo e precisa sair antes do zero. Depois é a sua vez de achar e desligar.</p>
          <p><b style="color:#8fb6ff">DOMINATION</b> · fique dentro de um setor para pintar com a cor da sua equipe. Quem cai menos ganha um bônus.</p>
          <p><b style="color:var(--ouro)">Caiu?</b> Em Rescue e Zero você tem uma vida por rodada. Fora dela, você vira o comando: acompanha um aliado e dá as ordens.</p>
          <p class="nota">Derrubar adversário não dá ponto. O que vale é a missão.</p><p class="nota">${ASSINA}</p></div>
      </div>`);
    t.onclick = (e) => { const b2 = e.target.closest('button'); if (b2 && b2.dataset.a === 'ok') { J.guarda.grava('manualVisto', true); if (J.partida) { this.fecha(); J.hud.pausa(true); } else this.inicio(); } };
  }

  // ---------- ajustes em abas: controles, mira, planta, tela e som
  ajustes(volta, aba = 'controles') {
    const J = this.J, a = J.ajustes; const pc = (v) => Math.round(v * 100) + '%';
    const R = { // régua: [nome, mínimo, máximo, passo, como mostrar, guarda o contrário (transparência)]
      sg: ['Velocidade do giro', 0.5, 2, 0.1, (v) => (+v).toFixed(1) + '×'], sens: ['Sensibilidade ao arrastar o dedo', 0.5, 2, 0.1, (v) => (+v).toFixed(1) + '×'], zm: ['Zona morta dos direcionais', 0.08, 0.4, 0.02, pc],
      bs: ['Tamanho de todos os botões', 0.7, 1.5, 0.05, pc], bo: ['Transparência de todos os botões', 0, 0.85, 0.05, pc, true],
      miraT: ['Tamanho da mira', 0.6, 2, 0.1, pc], miraO: ['Transparência da mira', 0, 0.8, 0.05, pc, true],
      mapaO: ['Transparência da planta', 0, 0.8, 0.05, pc, true], mapaT: ['Tamanho da planta', 0.7, 1.25, 0.05, pc],
      fov: ['Campo de visão', 60, 95, 1, (v) => Math.round(v) + '°'], volume: ['Volume', 0, 1, 0.05, pc] };
    const L = (k) => { const r = R[k]; const v = r[5] ? 1 - a[k] : a[k]; return `<label class="ajuste"><span>${r[0]}</span><input type="range" data-k="${k}" min="${r[1]}" max="${r[2]}" step="${r[3]}" value="${v}"><b data-v="${k}">${r[4](v)}</b></label>`; };
    const T = (k, nome) => `<button class="b3 ${a[k] ? '' : 'escuro'}" data-t="${k}" aria-pressed="${a[k] ? 'true' : 'false'}">${nome}</button>`;
    const E = (k, ops) => ops.map(([v, n]) => `<button class="b3 ${a[k] === v ? '' : 'escuro'}" data-e="${k}" data-v2="${v}">${n}</button>`).join('');
    const ABAS = [['controles', 'Controles'], ['arma', 'Arma'], ['mira', 'Mira'], ['planta', 'Planta'], ['tela', 'Tela'], ['som', 'Som']]; const CORES = ['#ffffff', '#7dffa8', '#ffe45a', '#66e6ff', '#ff8ad8', '#ff9a3d'];
    const corpo = () => {
      if (aba === 'controles') return `<div class="cx"><h3>Direcionais</h3><div class="chips">${E('modo', [['lado', 'Dois direcionais'], ['girar', 'Anda e vira no esquerdo']])}</div>
          <p class="nota" style="margin:6px 0">${a.modo === 'girar' ? 'O esquerdo anda para a frente, dá ré e vira para os lados. O direito continua girando.' : 'O esquerdo anda para todos os lados. O direito gira: para os lados gira enquanto você segura; puxar para trás dá meia-volta (180°) e as diagonais de trás viram 135°.'} Arrastar o dedo em qualquer lugar livre da tela mira para cima e para baixo.</p>
          ${L('sg')}${L('sens')}${L('zm')}<div class="chips" style="margin-top:6px">${T('flutua', 'Direcional de andar segue o dedo')}${T('nivela', 'Mira volta sozinha para a frente')}${T('invY', 'Inverter para cima e para baixo')}</div></div>
        <div class="cx"><h3>Botões</h3><button class="b3" data-a="editor" style="width:100%;margin-bottom:6px">Mover e ajustar cada botão</button>${L('bs')}${L('bo')}
          <p class="nota" style="margin:6px 0 4px"><b>Legenda dos controles</b></p><div class="chips">${E('legenda', [['completa', 'Completa'], ['graus', 'Só os graus'], ['nenhuma', 'Sem legenda']])}</div>
          <p class="nota" style="margin:4px 0 6px">${a.legenda === 'completa' ? 'Nome em cada botão, setas e graus nos direcionais. Boa para as primeiras partidas.' : (a.legenda === 'graus' ? 'Só as setas e os graus no direcional de girar.' : 'Só os desenhos, sem nenhum texto.')}</p>
          <div class="chips">${T('canhoto', 'Mão esquerda')}${T('vibra', 'Vibração')}</div></div>`;
      if (aba === 'arma') { const m = J.partida; const eq = m ? m.equipes[m.humano.time] : this.par()[J.escolha.lado || 0]; const ret = J.cena.retratosArmas(eq.cor);
        return `<div class="cx" style="grid-column:1/-1"><h3>Sua arma</h3><div class="armas">${ARMAS.map((w) => `<button class="b3 ${a.armaTipo === w.id ? 'sel' : 'escuro'}" data-arma="${w.id}"><img src="${ret[w.id + ':perfil']}" alt=""><b>${w.nome}</b><span>${w.frase}</span></button>`).join('')}</div>
          <p class="nota" style="margin:8px 0 6px">Você troca de arma quando quiser, até no meio da partida. Só muda a aparência: alcance, cargas e força do disparo são iguais para todo mundo. A cor dos detalhes é a da sua equipe (<b style="color:${eq.cor}">${eq.nome}</b>) e não dá para mudar.</p><div class="chips">${T('arma', 'Mostrar a arma na tela')}</div></div>`; }
      if (aba === 'mira') return `<div class="cx"><h3>Mira</h3>${L('miraT')}${L('miraO')}<p class="nota" style="margin:6px 0 4px"><b>Cor</b></p><div class="cores">${CORES.map((c) => `<button data-cor="${c}" class="${a.miraCor === c ? 'sel' : ''}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>
          <div class="previa"><div class="mira-p" style="transform:scale(${a.miraT});opacity:${a.miraO};--mc:${a.miraCor}"><i></i></div></div></div>
        <div class="cx"><h3>Ajuda</h3><div class="chips">${T('assist', 'Ajuda de mira')}${T('miraPonto', 'Ponto no centro')}${T('cargas', 'Cargas embaixo da mira')}</div>
          <p class="nota" style="margin:8px 0 0">A ajuda de mira puxa o disparo até 4° para quem já está visível bem na sua frente, e acerta a altura em escadas. Nunca mostra quem está escondido. A mira fica vermelha quando o adversário está no alcance.</p></div>`;
      if (aba === 'planta') return `<div class="cx"><h3>Planta da casa</h3>${L('mapaO')}${L('mapaT')}<div class="chips" style="margin-top:6px">${E('mapaReto', [[false, 'Inclinada'], [true, 'Reta']])}</div></div>
        <div class="cx"><h3>Como abre</h3><div class="chips">${E('mapaToque', [[false, 'Só enquanto segura'], [true, 'Um toque abre, outro fecha']])}</div><div class="chips" style="margin-top:8px">${T('mapaNomes', 'Nomes e pesos dos cômodos')}</div>
          <p class="nota" style="margin:8px 0 0">A planta mostra o térreo e o piso de cima lado a lado, os cômodos na cor de quem domina, você e os seus aliados. Adversário nunca aparece.</p></div>`;
      if (aba === 'tela') return `<div class="cx"><h3>Imagem</h3><div class="chips">${E('qualidade', [['baixa', 'Leve'], ['media', 'Equilibrada'], ['alta', 'Detalhada']])}</div>${L('fov')}</div>
        <div class="cx"><h3>O que aparece</h3><div class="chips">${T('painel', 'Painel de objetivo')}${T('feed', 'Avisos no canto')}${T('contraste', 'Mais contraste')}${T('calmo', 'Menos movimento')}</div>
          <p class="nota" style="margin:8px 0 0">Menos movimento tira o balanço ao andar e as animações da tela.</p></div>`;
      return `<div class="cx"><h3>Som</h3>${L('volume')}<div class="chips" style="margin-top:6px">${T('mudo', 'Sem som')}${T('vibra', 'Vibração')}</div></div><div class="cx"><h3>Avisos</h3><p class="nota" style="margin:0">Todo aviso sonoro também aparece escrito na tela. A vibração depende do aparelho: no iPhone, o navegador não deixa o jogo vibrar.</p></div>`;
    };
    const desenha = () => {
      const t = this.mostra(`
        <div class="topo"><button class="b3 mini escuro" data-a="volta" aria-label="Voltar">‹</button><div class="tit">Ajustes<small>Tudo fica guardado neste aparelho</small></div>${BT_TELA}<button class="b3 escuro" data-a="padrao">Restaurar tudo</button></div>
        <div class="abas">${ABAS.map(([k, n]) => `<button class="b3 ${aba === k ? '' : 'escuro'}" data-aba="${k}">${n}</button>`).join('')}</div>
        <div class="grade2">${corpo()}</div>`);
      t.oninput = (e) => { const k = e.target.dataset.k; if (!k) return; const r = R[k]; const v = +e.target.value; a[k] = r[5] ? +(1 - v).toFixed(2) : v; t.querySelector(`[data-v="${k}"]`).textContent = r[4](v); this.aplica(); const pv = t.querySelector('.mira-p'); if (pv) { pv.style.transform = `scale(${a.miraT})`; pv.style.opacity = a.miraO; } };
      t.onclick = (e) => { const b2 = e.target.closest('button'); if (!b2) return; const d = b2.dataset;
        if (d.aba) { aba = d.aba; desenha(); } if (d.t) { a[d.t] = !a[d.t]; this.aplica(); desenha(); } if (d.e) { const v = d.v2; a[d.e] = v === 'true' ? true : (v === 'false' ? false : v); if (d.e === 'qualidade') { J.cena.qualidade = a.qualidade; } this.aplica(); desenha(); } if (d.cor) { a.miraCor = d.cor; this.aplica(); desenha(); } if (d.arma) { a.armaTipo = d.arma; this.aplica(); desenha(); }
        if (d.a === 'padrao') { const b0 = J.padrao(); for (const k in a) delete a[k]; Object.assign(a, b0, { assist: J.toque }); J.cena.qualidade = a.qualidade; this.aplica(); desenha(); this.aviso('Todos os ajustes voltaram ao padrão.'); } if (d.a === 'editor') this.editor(() => this.ajustes(volta, 'controles')); if (d.a === 'volta') volta(); };
    };
    desenha();
  }
  aplica() { this.J.aplica(); }

  // ---------- editor de controles: arrastar cada botão na própria tela, com tamanho e transparência de cada um
  editor(volta) {
    const J = this.J, a = J.ajustes; const jogo = document.getElementById('jogo'), ed = document.getElementById('editor'); const antes = JSON.stringify(a.b || {}); const escondido = jogo.hidden; const cs = J.controles;
    this.fecha(); jogo.hidden = false; jogo.classList.add('editando'); ed.hidden = false; cs.editando = true; cs.joyEl.hidden = false; cs.padEl.hidden = false; a.b = a.b || {}; aplicaLayout(a);
    let sel = 'tiro', arr = null; const cfg = (k) => a.b[k] || (a.b[k] = {});
    const marca = () => { for (const k in CT) document.querySelector(CT[k].el).classList.toggle('sel-ct', k === sel); };
    const desenha = () => { const c = a.b[sel] || {}; const tr = 1 - (c.o != null ? c.o : a.bo), e = c.e || 1;
      ed.innerHTML = `<div class="cartao"><div class="lin"><button class="b3" data-a="salva">Salvar</button><button class="b3 escuro" data-a="cancela">Cancelar</button><button class="b3 escuro" data-a="um">Padrão deste</button><button class="b3 escuro" data-a="todos">Padrão de todos</button></div>
        <p>Arraste os controles na tela. Toque em um para ajustar: <b style="color:var(--ouro)">${CT[sel].nome}</b></p>
        <label class="ajuste"><span>Tamanho</span><input type="range" data-k="e" min="0.7" max="1.7" step="0.05" value="${e}"><b>${Math.round(e * 100)}%</b></label>
        <label class="ajuste"><span>Transparência</span><input type="range" data-k="o" min="0" max="0.85" step="0.05" value="${tr.toFixed(2)}"><b>${Math.round(tr * 100)}%</b></label></div>`; marca(); };
    const sai = (salva) => { if (!salva) a.b = JSON.parse(antes); for (const k in CT) document.querySelector(CT[k].el).classList.remove('sel-ct'); ed.hidden = true; ed.innerHTML = ''; ed.onpointerdown = ed.onpointermove = ed.onpointerup = ed.onpointercancel = ed.oninput = ed.onclick = null; jogo.classList.remove('editando'); cs.editando = false; jogo.hidden = escondido; J.aplica(); cs.repousa(); volta(); };
    ed.oninput = (e) => { const k = e.target.dataset.k; if (!k) return; const v = +e.target.value; if (k === 'e') cfg(sel).e = v; else cfg(sel).o = +(1 - v).toFixed(2); e.target.nextElementSibling.textContent = Math.round(v * 100) + '%'; aplicaLayout(a); };
    ed.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; J.som.toca('toque'); const d = b.dataset.a; if (d === 'salva') sai(true); if (d === 'cancela') sai(false); if (d === 'um') { delete a.b[sel]; aplicaLayout(a); desenha(); } if (d === 'todos') { a.b = {}; aplicaLayout(a); desenha(); } };
    ed.onpointerdown = (e) => { if (e.target.closest('.cartao')) return; e.preventDefault(); let melhor = null, md = 1e9; for (const k in CT) { const [x, y, t] = lugar(k, a); const dd = Math.hypot(e.clientX - x, e.clientY - y); if (dd < t / 2 + 8 && dd < md) { md = dd; melhor = k; } } if (!melhor) return; sel = melhor; const [x, y] = lugar(sel, a); const c = a.b[sel] || {}; arr = { id: e.pointerId, dx: x - e.clientX, dy: y - e.clientY, ox: c.x ?? null, oy: c.y ?? null, mexeu: false }; ed.setPointerCapture && ed.setPointerCapture(e.pointerId); desenha(); };
    ed.onpointermove = (e) => { if (!arr || arr.id !== e.pointerId) return; e.preventDefault(); const c = cfg(sel); c.x = (e.clientX + arr.dx) / innerWidth; c.y = (e.clientY + arr.dy) / innerHeight; arr.mexeu = true; aplicaLayout(a); };
    ed.onpointerup = ed.onpointercancel = (e) => { if (!arr || arr.id !== e.pointerId) return; const q = arr; arr = null; if (!q.mexeu) return; const [x, y, t] = lugar(sel, a); const c = cfg(sel); c.x = x / innerWidth; c.y = y / innerHeight; // fica onde coube na tela
      const bate = Object.keys(CT).some((o) => { if (o === sel) return false; const [x2, y2, t2] = lugar(o, a); return Math.hypot(x2 - x, y2 - y) < (t + t2) / 2 - 4; });
      if (bate) { if (q.ox == null) { delete c.x; delete c.y; } else { c.x = q.ox; c.y = q.oy; } aplicaLayout(a); this.aviso('Ali fica em cima de outro controle. Voltou para onde estava.'); } };
    desenha();
  }

  // ---------- resultado: mostra a conta do placar
  resultado(m) {
    const J = this.J; const h = m.humano; const eq = m.equipes; const v = m.vencedor(); const meu = h.time; const f = (n) => Math.round(n).toLocaleString('pt-BR');
    const titulo = m.o.modo === 'treino' ? 'Treino concluído' : (v < 0 ? 'Empate' : (v === meu ? 'Vitória da ' + eq[v].nome : 'Vitória da ' + eq[v].nome));
    let conta = '';
    if (m.o.modo === 'dominio') { const d = m.historico[0].detalhe; conta = `<table class="res"><tr><th>Equipe</th><th>Domínio médio</th><th>Base</th><th>Quedas</th><th>Fator</th><th>Final</th></tr>${[0, 1].map((t) => `<tr><td style="color:${eq[t].cor}"><b>${eq[t].curto}</b></td><td>${d.dominioMedio[t]}%</td><td>${f(d.bruto[t])}</td><td>${d.mortes[t]}</td><td>× ${d.fator[t].toFixed(2).replace('.', ',')}</td><td><b>${f(m.placar[t])}</b></td></tr>`).join('')}</table><p class="nota">Base = um ponto por ponto percentual de área dominada, a cada segundo. O fator premia a equipe que caiu menos (até 15%).${d.prorrogou ? ' Houve prorrogação de 30 s.' : ''} A liderança mudou ${d.trocas} ${d.trocas === 1 ? 'vez' : 'vezes'}.</p>`; }
    else if (m.o.modo === 'zero') { conta = `<table class="res"><tr><th>Rodada</th><th>O que aconteceu</th><th>${eq[0].curto}</th><th>${eq[1].curto}</th></tr>${m.historico.map((r, i) => `<tr><td>${i + 1} · ativou: <b style="color:${eq[r.detalhe.ativa].cor}">${eq[r.detalhe.ativa].curto}</b></td><td>${r.motivo}${r.detalhe.vencedor >= 0 ? ` · 100 × ${String(r.detalhe.fator).replace('.', ',')} (${r.detalhe.sobreviventes} de pé)` : ''}</td><td>${f(r.pontos[0])}</td><td>${f(r.pontos[1])}</td></tr>`).join('')}<tr><td colspan="2"><b>Soma das duas rodadas</b></td><td><b>${f(m.placar[0])}</b></td><td><b>${f(m.placar[1])}</b></td></tr></table><p class="nota">Quem cumpre a missão ganha 100 × o fator de sobreviventes: 1 de pé vale ×1, 2 valem ×1,5 e 3 valem ×2.</p>`; }
    else if (m.o.modo === 'resgate') { conta = `<table class="res"><tr><th>Rodada</th><th>Fim</th><th>Extraídas</th><th>${eq[0].curto}</th><th>${eq[1].curto}</th></tr>${m.historico.map((r, i) => `<tr><td>${i + 1} · resgate: <b style="color:${eq[r.detalhe.resgate].cor}">${eq[r.detalhe.resgate].curto}</b></td><td>${r.motivo}</td><td>${r.detalhe.extraidas} de 3</td><td>${f(r.pontos[0])}</td><td>${f(r.pontos[1])}</td></tr>`).join('')}<tr><td colspan="3"><b>Soma das duas rodadas</b></td><td><b>${f(m.placar[0])}</b></td><td><b>${f(m.placar[1])}</b></td></tr></table><p class="nota">Resgate: 50 por pessoa extraída. Contenção: 50 por pessoa que ficou. Os dois multiplicam pelo fator de quem terminou de pé (×1, ×1,5 ou ×2).</p>`; }
    else { const d = m.historico[0].detalhe; conta = `<p>Você acertou <b>${d.acertos}</b> de <b>${d.tiros}</b> pulsos e derrubou <b>${d.quedas}</b> alvos.</p>`; }
    const linhas = m.ch.filter((c) => m.o.modo !== 'treino' || !c.bot).map((c) => `<tr><td style="color:${eq[c.time].cor}"><b>${c.nome}</b>${c.bot ? ` <span class="nota">${PERFIS.find((p) => p.id === c.perfil).nome}</span>` : ''}</td><td>${c.st.tiros ? Math.round(c.st.acertos * 100 / c.st.tiros) + '%' : '—'}</td><td>${c.st.elim}</td><td>${c.st.quedas}</td><td>${c.st.objetivo + c.st.ajuda}</td></tr>`).join('');
    if (m.o.modo !== 'treino' && v === meu) { const q = J.guarda.le('vitorias', {}); (q[m.o.modo] = q[m.o.modo] || {})[m.o.nivel] = (q[m.o.modo][m.o.nivel] || 0) + 1; J.guarda.grava('vitorias', q); }
    if (m.o.modo !== 'treino') J.guarda.grava('ultimo', { modo: MODOS[m.o.modo].nome, a: eq[0].nome, b: eq[1].nome, pa: Math.round(m.placar[0]), pb: Math.round(m.placar[1]), nivel: NIVEIS[m.o.nivel].nome, mira: h.st.tiros ? Math.round(h.st.acertos * 100 / h.st.tiros) : null, elim: h.st.elim, quedas: h.st.quedas, missao: h.st.objetivo + h.st.ajuda, venceu: v < 0 ? 0 : (v === meu ? 1 : -1) });
    if (m.o.modo !== 'treino' && !m.contada) { m.contada = true; J.guarda.grava('jogadas', J.guarda.le('jogadas', 0) + 1); const hi = J.guarda.le('historico', []); hi.push({ m: m.o.modo, n: m.o.nivel, r: v < 0 ? 0 : (v === meu ? 1 : -1), p: [Math.round(m.placar[meu]), Math.round(m.placar[1 - meu])], mira: h.st.tiros ? Math.round(h.st.acertos * 100 / h.st.tiros) : null, q: h.st.quedas, e: h.st.elim }); J.guarda.grava('historico', hi.slice(-12)); }
    const convite = m.o.modo !== 'treino' && deveConvidar(J);
    const estrelaNova = m.o.modo !== 'treino' && v === meu && ((J.guarda.le('vitorias', {})[m.o.modo]) || {})[m.o.nivel] === 1;
    const t = this.mostra(`
      <div class="faixa" style="border:2px solid ${v >= 0 ? eq[v].cor : '#fff'}">${v >= 0 ? `<img src="assets/equipes/${eq[v].id}-p.webp" alt="">` : ''}<div><b>${titulo}</b><div class="nota">${m.o.modo === 'treino' ? 'Agora escolha uma missão.' : `${eq[0].nome} ${f(m.placar[0])} × ${f(m.placar[1])} ${eq[1].nome}`}${estrelaNova ? ` · <b style="color:var(--ouro)">★ Primeira vitória em ${MODOS[m.o.modo].nome} no nível ${NIVEIS[m.o.nivel].nome}</b>` : ''}</div></div>
        <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${m.o.modo !== 'treino' ? '<button class="b3" data-a="rev">Revanche</button><button class="b3 escuro" data-a="sort">Sortear perfis</button>' : ''}<button class="b3 azul" data-a="prox">${m.o.modo === 'treino' ? 'Escolher missão' : 'Próximo confronto'}</button>${BT_TELA}</div></div>
      ${convite ? `<div class="convite"><div><b>Você já jogou ${J.guarda.le('jogadas', 0)} partidas. Conta para a gente o que achou?</b><span>${J.guarda.le('respondeu', 0) ? 'Mudou alguma coisa desde a última vez? Pode responder de novo: ' : ''}São 10 notas e duas perguntas. Leva um minuto, é anônimo e ajuda a melhorar o Dragon Arena.</span></div><button class="b3" data-a="opina">Responder agora</button><button class="b3 escuro" data-a="depois">Depois</button></div>` : ''}
      <div class="grade2"><div class="cx"><h3>${m.o.modo === 'treino' ? 'Seu treino' : 'A conta do placar'}</h3>${conta}</div>${m.o.modo === 'treino' ? '<div class="cx"><h3>Antes da primeira missão</h3><p class="nota" style="font-size:14px">A mira fica vermelha quando o alvo está no alcance de 8 passos. São 3 cargas: atire, mude de lugar e espere voltar. Parede e móvel protegem você do pulso.</p></div>' : `<div class="cx"><h3>Quem fez o quê</h3><table class="res"><tr><th>Participante</th><th>Mira</th><th>Derrubou</th><th>Caiu</th><th>Missão</th></tr>${linhas}</table><p class="nota">O perfil dos adversários só aparece aqui, depois da partida.</p></div>`}</div>`, true);
    t.onclick = (e) => { const b2 = e.target.closest('button'); if (!b2) return; const o = J.opcoes; if (b2.dataset.a === 'rev') J.comeca(o); if (b2.dataset.a === 'sort') J.comeca(Object.assign({}, o, { perfis: J.sorteiaPerfis() })); if (b2.dataset.a === 'prox') { if (m.o.modo !== 'treino') J.proximoConfronto(); J.sai(); } if (b2.dataset.a === 'opina') this.escala(() => this.resultado(m)); if (b2.dataset.a === 'depois') { adia(J); const c = t.querySelector('.convite'); if (c) c.remove(); this.aviso('Tudo bem. O botão "Dar opinião" fica na tela inicial.'); } };
  }

  // ---------- escala do teste aberto: dez notas de 1 a 5, a missão preferida e duas perguntas abertas
  escala(volta) {
    const J = this.J; const r = this._esc || (this._esc = { notas: {}, missao: '', gostou: '', mudaria: '' }); let enviando = false;
    const desenha = (rolagem = 0) => { const feitas = Object.keys(r.notas).length;
      const t = this.mostra(`
        <div class="topo"><button class="b3 mini escuro" data-a="volta" aria-label="Voltar">‹</button><div class="tit">Sua opinião<small>Teste aberto do Dragon Arena · anônimo, sem nome e sem e-mail</small></div>${BT_TELA}</div>
        <div class="escala">${ITENS.map((it, i) => `<div class="cx item ${r.notas[it.id] ? 'ok' : ''}"><h3>${i + 1}. ${it.p}</h3><div class="notas">${[1, 2, 3, 4, 5].map((n) => `<button class="b3 ${r.notas[it.id] === n ? '' : 'escuro'}" data-item="${it.id}" data-n="${n}" aria-label="Nota ${n}">${n}</button>`).join('')}</div><div class="pontas"><span>${it.a}</span>${it.meio ? `<span>${it.meio}</span>` : ''}<span>${it.b}</span></div></div>`).join('')}
          <div class="cx item"><h3>De qual missão você gostou mais?</h3><div class="chips">${[['dominio', 'Domination'], ['zero', 'Zero'], ['resgate', 'Rescue'], ['nenhuma', 'Não sei dizer']].map(([k, n]) => `<button class="b3 ${r.missao === k ? '' : 'escuro'}" data-mis="${k}">${n}</button>`).join('')}</div></div>
          <div class="cx item"><h3>O que você mais gostou?</h3><textarea data-txt="gostou" maxlength="800" placeholder="Escreva aqui, se quiser.">${r.gostou.replace(/</g, '&lt;')}</textarea></div>
          <div class="cx item"><h3>O que você mudaria?</h3><textarea data-txt="mudaria" maxlength="800" placeholder="Pode ser crítica, ideia ou pedido.">${r.mudaria.replace(/</g, '&lt;')}</textarea></div>
        </div>
        <div class="linha"><span class="nota">${feitas} de ${ITENS.length} notas dadas. Junto com a resposta vão o modelo do aparelho, o tamanho da tela, seus ajustes de controle e o resultado das últimas partidas. Nada que diga quem você é.</span><button class="b3 azul" data-a="envia" style="margin-left:auto" ${feitas < 5 ? 'disabled' : ''}>Enviar</button></div>`, false);
      t.oninput = (e) => { const k = e.target.dataset.txt; if (k) r[k] = e.target.value; };
      t.onclick = async (e) => { const b = e.target.closest('button'); if (!b || enviando) return; const d = b.dataset;
        if (d.item) { r.notas[d.item] = +d.n; desenha(t.scrollTop); return; } if (d.mis) { r.missao = d.mis; desenha(t.scrollTop); return; }
        if (d.a === 'volta') volta();
        if (d.a === 'envia') { enviando = true; b.textContent = 'Enviando…'; const ok = await envia(J, r); this._esc = null; this.obrigado(ok, volta); } };
      t.scrollTop = rolagem;
    };
    desenha();
  }
  obrigado(ok, volta) { const t = this.mostra(`<div class="faixa" style="border:2px solid var(--ouro)"><div><b>Obrigado! Sua opinião já entrou na conta.</b><div class="nota">${ok ? 'Resposta enviada.' : 'Você está sem rede agora. A resposta ficou guardada e segue sozinha na próxima vez que você abrir o jogo.'} O Dragon Arena está em teste aberto: cada resposta muda o que vem na próxima versão.</div></div><button class="b3 azul" data-a="ok" style="margin-left:auto">Continuar</button></div>`, true); t.onclick = (e) => { if (e.target.closest('[data-a=ok]')) volta(); }; }
}
