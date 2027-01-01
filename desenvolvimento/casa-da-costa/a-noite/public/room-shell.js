(function(){
'use strict';
const CFG={apiKey:'AIzaSyDwshZbqaMOKxdRuyLtdpbijPRdrjVOcxE',authDomain:'mosaico-game.firebaseapp.com',projectId:'mosaico-game',storageBucket:'mosaico-game.firebasestorage.app',messagingSenderId:'436141261767',appId:'1:436141261767:web:6a83555a2f7c4ed4550fe2'};
const ORDEM=['sete','cinco','apagao','nome','corpo','perceber'];
const ROT='mosaico_casa_ultima_partida_noite';
const FORMAS={m:{emoji:'👨',label:'Bem-vindo'},f:{emoji:'👩',label:'Bem-vinda'},n:{emoji:'👥',label:'Tanto faz'}};
const root=document.getElementById('app');
let app,auth,db,roomCode='',roomData=null,players=[],unsubRoom=null,unsubPlayers=null,role='',pendingUser=null;
let pautaEscolhida='',ritmo='automatico',localScreen='menu',ownPlayer=null,salaOpen=false;

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
let pararPresenca, limpeza;
const moduloSalas=()=>import('../salas-inativas.mjs');
function verificarSalas(user) {
  if (limpeza?.uid !== user.uid) {
    limpeza = {uid:user.uid, feita:moduloSalas().then(m=>m.limparSalas(CFG.projectId,user)).catch(()=>[])};
  }
  return limpeza.feita;
}
function init(){
  if(!firebase.apps.length) app=firebase.initializeApp(CFG,'noite-shell'); else app=firebase.apps[0];
  auth=firebase.auth(app);db=firebase.firestore(app);
  const qs=new URLSearchParams(location.search);
  const q=qs.get('sala');
  if(qs.get('soloLab')==='1'){launchLocal();return;}
  if(q){roomCode=q.toUpperCase();localScreen='join';renderJoin(false);}else renderMenu();
}
function nextPartida(){let last='';try{last=localStorage.getItem(ROT)||''}catch(e){}let i=ORDEM.indexOf(last);return ORDEM[(i+1+ORDEM.length)%ORDEM.length]||'sete';}
function markPartida(id){try{localStorage.setItem(ROT,id)}catch(e){}}
function code(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=A[Math.floor(Math.random()*A.length)];return s;}
function base(kicker,title,body,cls=''){root.innerHTML=`<main class="stage shell room-stage ${cls}"><section class="dossie room-card"><span class="eyebrow">${kicker}</span><h2>${title}</h2>${body}</section></main>`;}
function formas(selected='m'){return `<div class="room-formas">${Object.entries(FORMAS).map(([id,f])=>`<label class="room-forma"><input type="radio" name="roomForma" value="${id}" ${id===selected?'checked':''}><span class="room-forma-emoji">${f.emoji}</span><span>${f.label}</span></label>`).join('')}</div>`;}
function formaAtual(){return document.querySelector('input[name="roomForma"]:checked')?.value||'m';}
function joinUrl(){const u=new URL(location.href);u.search='';u.searchParams.set('sala',roomCode);return u.toString();}
function qrSvg(){try{return window.MosaicoQR?MosaicoQR.svg(joinUrl(),{nivel:'M',margem:2,rotulo:'QR da sala',fundo:'#ffffff',tinta:'#05070c'}):''}catch(e){return '<div class="room-empty">QR indisponível — use o código.</div>';}}
function myPlayer(){const uid=auth.currentUser&&auth.currentUser.uid;return players.find(p=>p.id===uid)||ownPlayer;}
function readyCount(){return players.filter(p=>p.pronto===true).length;}
function allReady(){return players.length>0&&readyCount()===players.length;}

function renderMenu(){
  localScreen='menu';
  base('MOSAICO · A NOITE','A Casa da Costa',`<p class="lead">Você possui uma parte da verdade. Para enxergar o todo, precisará das outras pessoas — mas elas também querem vencer.</p><div class="room-actions"><button class="btn btn-gold" id="open">Abrir uma mesa</button><button class="btn btn-ghost" id="join">Entrar em uma mesa</button></div>`,'room-menu');
  document.getElementById('open').onclick=()=>renderMasterGate();
  document.getElementById('join').onclick=()=>{localScreen='join';renderJoin(false)};
}

function pautaNoite(){
  const temas=['Contagem e ocupação','Duração da rotina','Trajeto no apagão','Identidade e gravação','Casa ou presença humana','O que passou despercebido'];
  const sugerida=nextPartida();
  return '<label class="room-label" for="pauta">O que a mesa vai rever?</label><select class="room-input" id="pauta">'+
    ORDEM.map((id,i)=>'<option value="'+id+'" '+((pautaEscolhida||sugerida)===id?'selected':'')+'>'+temas[i]+(id===sugerida?' · próxima':'')+'</option>').join('')+'</select>';
}
function renderMasterGate(msg=''){
  localScreen='master-gate';
  base('ÁREA DO MESTRE','Abrir uma mesa',`${pautaNoite()}<span class="room-section-label">Como as rodadas devem avançar?</span><button class="room-rhythm ${ritmo==='automatico'?'on':''}" data-r="automatico"><b>AUTOMATICAMENTE · RECOMENDADO</b><span>O jogo avança quando todos terminam.</span></button><button class="room-rhythm ${ritmo==='conduzido'?'on':''}" data-r="conduzido"><b>COM MINHA LIBERAÇÃO</b><span>A Sala avisará quando for hora de avançar.</span></button>${msg?`<div class="room-error">${esc(msg)}</div>`:''}<div class="room-actions"><button class="btn btn-gold" id="openGoogle">Abrir com Google</button><button class="btn btn-ghost" id="back">Cancelar</button></div>`,'room-master-gate');
  document.getElementById('pauta').onchange=e=>{pautaEscolhida=e.target.value};
  document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ritmo=b.dataset.r;renderMasterGate()});
  document.getElementById('openGoogle').onclick=loginGoogle;
  document.getElementById('back').onclick=renderMenu;
}
async function loginGoogle(){
  try{
    const atual=auth.currentUser;
    if(atual&&!atual.isAnonymous&&atual.email){pendingUser=atual;}
    else{
      const provider=new firebase.auth.GoogleAuthProvider();
      const cred=await auth.signInWithPopup(provider);pendingUser=cred.user;
    }
    const cfg=await db.collection('config').doc('mestres').get();
    const permitidos=cfg.exists&&Array.isArray(cfg.data().emails)?cfg.data().emails:[];
    if(!permitidos.includes((pendingUser.email||'').trim())){
      await auth.signOut();pendingUser=null;return renderMasterGate('Esta conta Google não está autorizada a abrir mesas.');
    }
    verificarSalas(pendingUser);
    await createRoom();
  }catch(e){renderMasterGate((e&&e.message)||'Não foi possível entrar com Google.');}
}
async function createRoom(){
  try{
    const u=pendingUser||auth.currentUser;if(!u)throw new Error('Login Google não encontrado.');
    let c=code();for(let i=0;i<8;i++){const s=await db.collection('noite').doc(c).get();if(!s.exists)break;c=code();}
    const partidaId=ORDEM.includes(pautaEscolhida)?pautaEscolhida:nextPartida();
    await db.collection('noite').doc(c).set({ativa:true,fase:'sala',vez:0,modo:'sem-telao',ritmo,mestreUid:u.uid,criadaEm:firebase.firestore.FieldValue.serverTimestamp(),criadaEmMs:Date.now(),formato:'cheia',v3:true,partidaId,caseId:'casa-da-costa'});
    markPartida(partidaId);role='master';roomCode=c;roomData={ativa:true,fase:'sala',modo:'sem-telao',ritmo,mestreUid:u.uid,partidaId,caseId:'casa-da-costa'};
    localScreen='master-orientation';renderMasterOrientation();
  }catch(e){renderMasterGate('Não foi possível criar a mesa. '+((e&&e.message)||e));}
}

function renderMasterOrientation(){
  localScreen='master-orientation';
  base('ÁREA DO MESTRE','Você é o mestre da sala',`<p class="lead room-center">Ative o som do celular e fique atento ao botão <b>Sala</b>.</p><div class="room-master-info"><p><b>Durante a partida, você continuará jogando normalmente.</b></p><p>O botão <b>Sala</b> mostrará comandos exclusivos do mestre, como iniciar, avançar ou liberar uma etapa.</p><p>Quando uma intervenção for necessária, o botão Sala ficará em destaque.</p></div><button class="btn btn-gold" id="understood">Entendi · continuar</button>`,'room-orientation');
  document.getElementById('understood').onclick=()=>{localScreen='join-master';renderJoin(true)};
}

function renderJoin(asMaster,msg=''){
  localScreen=asMaster?'join-master':'join';
  const codeValue=roomCode||(new URLSearchParams(location.search).get('sala')||'').toUpperCase();
  base('ENTRAR','Quem chega agora?',`<p class="lead">Você não escolhe quem é. A casa escolhe por você — como escolheu naquela noite.</p><label class="room-label">Código da mesa</label><input id="code" class="room-input room-code-input" maxlength="6" value="${esc(codeValue)}" ${asMaster?'readonly':''} placeholder="ABC123"><label class="room-label">Seu nome</label><input id="name" class="room-input" maxlength="60" value="" placeholder="Como a mesa te chama"><label class="room-label">Como quer que o MOSAICO te chame?</label>${formas('m')}${msg?`<div class="room-error">${esc(msg)}</div>`:''}<button class="btn btn-gold" id="enter">Entrar na casa</button><button class="btn btn-ghost" id="back">← Voltar</button>`,'room-join');
  document.getElementById('enter').onclick=()=>joinRoom(asMaster);
  document.getElementById('back').onclick=asMaster?renderMasterOrientation:renderMenu;
}
async function joinRoom(asMaster){
  const c=(document.getElementById('code')?.value||'').trim().toUpperCase(),name=(document.getElementById('name')?.value||'').trim(),forma=formaAtual();roomCode=c;
  if(c.length!==6)return renderJoin(asMaster,'O código tem 6 caracteres.');
  if(!name)return renderJoin(asMaster,'Escreva seu nome.');
  try{
    await auth.authStateReady?.();
    const ref=db.collection('noite').doc(c);
    let user;
    // Uma reentrada pelo código da sala preserva a identidade do Mestre.
    if(!asMaster&&auth.currentUser&&!auth.currentUser.isAnonymous){
      if((await verificarSalas(auth.currentUser)).includes('noite/'+c))
        return renderJoin(false,'Sala encerrada por inatividade.');
      const anterior=await ref.get();
      if(anterior.exists&&anterior.data().mestreUid===auth.currentUser.uid){
        asMaster=true;pendingUser=auth.currentUser;
      }
    }
    if(asMaster){user=pendingUser||auth.currentUser;if(!user)throw new Error('Mestre não autenticado.');}
    else{user=auth.currentUser;if(!user||!user.isAnonymous){if(user)await auth.signOut();user=(await auth.signInAnonymously()).user;}}
    const snap=await ref.get();if(!snap.exists||snap.data().ativa!==true)throw new Error('Mesa não encontrada ou encerrada.');
    if(snap.data().caseId&&snap.data().caseId!=='casa-da-costa')throw new Error('Esse código pertence a outro caso do MOSAICO.');
    // Na reentrada, nome, hora de ingresso e placar já pertencem à sala.
    const ficha=ref.collection('jogadores').doc(user.uid),anterior=await ficha.get();
    const perfil=anterior.exists?anterior.data():{nome:name.slice(0,60),personagem:'',forma,pronto:false,entrouMs:Date.now(),votos:0,moedas:9,total:0,mestre:!!asMaster};
    const dados={forma,atualizadoEmMs:Date.now()};
    if(anterior.exists)await ficha.update(dados);
    else await ficha.set({...perfil,...dados,preparacao:{local:armazenamentoDisponivel()}});
    role=asMaster?'master':'guest';ownPlayer={...perfil,...dados,id:user.uid};
    verificacao={estado:'inicial',hora:0};
    renderObjective();listen();
  }catch(e){renderJoin(asMaster,'Não foi possível entrar. '+((e&&e.message)||e));}
}

function renderObjective(){
  localScreen='objective';
  base('ANTES DE COMEÇAR','Objetivo do jogo',`<p class="lead room-center">Analise os fragmentos, estabeleça relações e sustente uma conclusão para a pergunta desta noite.</p><div class="room-objective-list"><div><b>CASO</b><span>Consulte a pergunta, os fatos e as relações disponíveis.</span></div><div><b>ARQUIVO</b><span>Guarda os fragmentos que você reunir durante a partida.</span></div><div><b>DECISÃO</b><span>Feche os campos da pergunta com base no que as evidências sustentam.</span></div><div><b>PONTUAÇÃO</b><span>Seu resultado permanece individual, sem ranking aberto durante a partida.</span></div></div><button class="btn btn-gold" id="objectiveOk">Entendi · entrar no jogo</button>`,'room-objective');
  document.getElementById('objectiveOk').onclick=()=>{localScreen='preparation';renderPreparation();};
}

// O lobby desta versão não usa telão nem caixa de mensagens privadas.
// Registra apenas a disponibilidade do armazenamento ao ingressar na sala.
function armazenamentoDisponivel(){
  const chave='mosaico:teste:'+Date.now()+':'+Math.random();
  try {
    localStorage.setItem(chave,'1');
    const ok=localStorage.getItem(chave)==='1';
    localStorage.removeItem(chave);
    return ok;
  } catch {return false;}
}
let verificacao={estado:'inicial',hora:0},expiraVerificacao;
function estadoDaRede(){
  if(navigator.onLine===false)return 'semrede';
  if(verificacao.estado==='ok'&&Date.now()-verificacao.hora>=60000)return 'antiga';
  return verificacao.estado;
}
function pintarVerificacao(){
  const alvo=document.getElementById('verificarRede');
  if(!alvo||role!=='master')return;
  const estado=estadoDaRede();
  const mensagens={
    inicial:'Abra para conferir o acesso ao servidor.',
    lendo:'Consultando a sala…',
    semrede:'Sem rede. Confira a conexão e tente de novo.',
    falha:'O servidor não confirmou a sala. Confira a rede e tente de novo.',
    antiga:'A última leitura tem pelo menos um minuto. Verifique de novo.',
    ok:'O servidor confirmou a sala há menos de um minuto.'
  };
  alvo.textContent=mensagens[estado];
  alvo.dataset.ativo=estado==='ok'?'sim':'nao';
  document.getElementById('verificarAgora').disabled=estado==='lendo';
  document.getElementById('verificarLocal').textContent=armazenamentoDisponivel()
    ?'Armazenamento local disponível neste aparelho.'
    :'Este aparelho pode perder anotações ao recarregar. Libere o armazenamento antes de jogar.';
}
async function verificarSala(){
  if(role!=='master'||localScreen!=='preparation'||!salaOpen||verificacao.estado==='lendo')return;
  const solicitado=roomCode;
  const rodada={estado:'lendo',hora:0};
  verificacao=rodada;
  clearTimeout(expiraVerificacao);
  pintarVerificacao();
  let tempo;
  try{
    if(navigator.onLine===false)throw new Error();
    const sala=await Promise.race([
      db.collection('noite').doc(solicitado).get({source:'server'}),
      new Promise((_,falhar)=>{tempo=setTimeout(falhar,6000)})
    ]);
    const dados=sala.exists&&sala.data();
    if(!dados||!dados.ativa||dados.fase!=='sala'||dados.mestreUid!==auth.currentUser?.uid||
      sala.metadata?.fromCache||sala.metadata?.hasPendingWrites)throw new Error();
    rodada.estado='ok';rodada.hora=Date.now();
  }catch{rodada.estado='falha';}
  finally{clearTimeout(tempo);}
  if(verificacao!==rodada||solicitado!==roomCode||localScreen!=='preparation')return;
  pintarVerificacao();
  if(rodada.estado==='ok')expiraVerificacao=setTimeout(pintarVerificacao,60000);
}
window.addEventListener('offline',()=>{
  verificacao={estado:'inicial',hora:0};pintarVerificacao();
});
window.addEventListener('online',verificarSala);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pintarVerificacao();});
function painelVerificacao(){
  const aptos=players.filter(p=>p.preparacao?.local===true).length;
  const restritos=players.filter(p=>p.preparacao?.local===false).length;
  const desconhecidos=players.length-aptos-restritos;
  return `<details class="room-accordion room-check" id="verificarSala">
    <summary>Antes de começar · ${readyCount()} de ${players.length} prontos</summary>
    <div>
      <p><b>Conexão</b> <span role="status" id="verificarRede"></span></p>
      <p id="verificarLocal"></p>
      <p><b>Aparelhos na entrada</b> · ${aptos} com armazenamento local disponível${restritos?' · '+restritos+' com restrição':''}${desconhecidos?' · '+desconhecidos+' sem diagnóstico':''}.</p>
      <p>O botão de prontidão registra a escolha de cada pessoa. Confirme se todos ainda estão na sala.</p>
      <p>Esta partida usa as telas individuais, sem telão nem mensagens privadas. Confira o som da abertura no aparelho do Mestre.</p>
      <button class="btn btn-ghost" type="button" id="verificarAgora">Verificar de novo</button>
    </div></details>`;
}

function renderPreparation(){
  const overlay=document.querySelector('.room-sala-overlay');
  const scroll=overlay?.scrollTop||0;
  const abertos=overlay&&Array.from(overlay.querySelectorAll('details'),el=>el.open);
  const foco=overlay?.contains(document.activeElement)?document.activeElement.id:'';
  localScreen='preparation';const me=myPlayer();const ready=!!(me&&me.pronto);
  base('RODADA ATUAL','Preparação da mesa',`<div class="room-prep"><span class="room-subeyebrow">VOCÊ ESTÁ NA CASA</span><div class="room-candle">🕯️</div><h3>${ready?'A casa vai começar.':'A casa já decidiu.'}</h3><p>${ready?'Mantenha o celular com você e proteja sua tela. Ele mostrará as instruções quando chegar a sua vez.':'Você ainda não sabe qual fragmento será decisivo nesta noite. Vai descobrir durante a partida.'}</p>${ready?'':`<button class="btn btn-gold" id="ready">Estou pronto para jogar</button>`}<div class="room-ready-count">${readyCount()} de ${players.length||1} já estão prontos.</div></div><div class="room-bottom"><button class="room-bottom-btn" id="caseBtn">🔎 Caso</button>${role==='master'?'<button class="room-bottom-btn room-sala-btn" id="salaBtn">Sala</button>':''}</div>${role==='master'&&salaOpen?salaPanel():''}`,'room-preparation');
  if(!ready)document.getElementById('ready').onclick=markReady;
  if(role==='master')document.getElementById('salaBtn').onclick=()=>{salaOpen=!salaOpen;renderPreparation()};
  const close=document.getElementById('closeSala');if(close)close.onclick=()=>{salaOpen=false;renderPreparation()};
  const start=document.getElementById('startGame');if(start)start.onclick=startGame;
  const painel=document.getElementById('verificarSala');
  if(painel){
    const novo=document.querySelector('.room-sala-overlay');
    if(abertos)novo.querySelectorAll('details').forEach((el,i)=>{el.open=!!abertos[i]});
    painel.ontoggle=()=>{if(painel.open&&estadoDaRede()==='inicial')verificarSala()};
    document.getElementById('verificarAgora').onclick=verificarSala;
    pintarVerificacao();
    if(foco)document.getElementById(foco)?.focus({preventScroll:true});
    novo.scrollTop=scroll;
  }
}
async function markReady(){const u=auth.currentUser;if(!u)return;await db.collection('noite').doc(roomCode).collection('jogadores').doc(u.uid).update({pronto:true,atualizadoEmMs:Date.now()});ownPlayer=Object.assign({},ownPlayer,{pronto:true});if(localScreen==='preparation')renderPreparation();}
function salaPanel(){
  const list=players.map(p=>`<div class="room-player"><span>${esc(p.nome||'Jogador')}</span><span>${p.pronto?'pronto':'aguardando'}${p.preparacao?.local===false?' · armazenamento restrito':''}</span></div>`).join('')||'<div class="room-empty">Nenhum participante conectado.</div>';
  return `<div class="room-sala-overlay"><div class="room-sala-panel"><div class="room-sala-head"><div><span class="eyebrow">MESTRE · PREPARAÇÃO DA MESA</span><h2>Sala</h2><p class="muted">${ritmo==='conduzido'?'Ritmo conduzido pelo mestre':'Ritmo automático'}</p></div><button class="btn btn-ghost room-close" id="closeSala">Fechar</button></div>${painelVerificacao()}<details open class="room-accordion room-action"><summary>Ação do mestre necessária</summary><div><button class="btn btn-gold" id="startGame" ${allReady()?'':'disabled'}>Começar</button></div></details><details class="room-accordion"><summary>Código e QR da sala</summary><div><div class="room-code"><strong>${esc(roomCode)}</strong></div><div class="room-qr">${qrSvg()}</div></div></details><details class="room-accordion"><summary>Participantes · ${players.length}</summary><div class="room-players">${list}</div></details></div></div>`;
}
async function startGame(){if(!allReady())return;await db.collection('noite').doc(roomCode).update({fase:'dossie',modsFeitos:[],iniciadaEmMs:Date.now()});}

function listen(){
  pararPresenca?.();
  const codigo=roomCode;
  moduloSalas().then(m=>{
    if (codigo===roomCode) pararPresenca=m.manterPresenca(CFG.projectId,auth.currentUser,'noite',codigo);
  }).catch(()=>{});
  if(unsubRoom)unsubRoom();if(unsubPlayers)unsubPlayers();const ref=db.collection('noite').doc(roomCode);
  unsubRoom=ref.onSnapshot(s=>{roomData=s.exists?s.data():null;if(!roomData?.ativa)pararPresenca?.();if(!roomData){renderMenu();return;}if(roomData.fase!=='sala'){launchOnline();return;}if(localScreen==='preparation')renderPreparation();});
  unsubPlayers=ref.collection('jogadores').orderBy('entrouMs').onSnapshot(s=>{players=s.docs.map(d=>({...d.data(),id:d.id}));ownPlayer=myPlayer();if(localScreen==='preparation')renderPreparation();});
}
function aguardarAbertura(seguir){
  base('A CASA DA COSTA','A casa está falando',
    '<p class="lead">A abertura está tocando no aparelho de quem abriu a mesa. '+
    'Ouça daí — a sua tela entra sozinha quando ela terminar.</p>');
  let pronto=false;
  const entra=()=>{if(pronto)return;pronto=true;seguir()};
  const un=db.collection('noite').doc(roomCode).onSnapshot(s=>{
    const d=s.exists?s.data():null;
    if(d&&d.abertura&&d.abertura.concluida){un();entra()}
  },e=>{console.error('MOSAICO: perdi a sala durante a abertura.',e);entra()});
  setTimeout(()=>{un&&un();entra()},150000);
}
function marcarAberturaConcluida(){
  if(!roomCode)return Promise.resolve();
  return db.collection('noite').doc(roomCode)
    .update({'abertura.concluida':true,'abertura.concluidaMs':Date.now()})
    .catch(e=>console.error('MOSAICO: não consegui avisar que a abertura acabou.',e));
}
function comAbertura(seguir){
  const sala=window.MosaicoSala;
  const conduzo=!sala||!sala.online||sala.role==='master';
  if(!conduzo){aguardarAbertura(seguir);return}
  const a=document.createElement('script');
  a.src='../abertura-casa.js?v=20260917-video-so';
  a.onload=()=>window.MosaicoAberturaCasa.mostrar(()=>{marcarAberturaConcluida();seguir()});
  a.onerror=()=>{console.error('MOSAICO: abertura não carregou.');marcarAberturaConcluida();seguir()};
  document.head.appendChild(a);
}
function launchOnline(){
  if(window.__MOSAICO_NOITE_LAUNCHED)return;window.__MOSAICO_NOITE_LAUNCHED=true;
  localScreen='jogo';
  history.replaceState(null,'',joinUrl());
  window.MosaicoSala={online:true,role,roomCode,roomData,players,auth,db};const id=roomData.partidaId||'sete',idx=ORDEM.indexOf(id);
  try{localStorage.setItem(ROT,ORDEM[(idx-1+ORDEM.length)%ORDEM.length]);}catch(e){}
  root.innerHTML='';comAbertura(()=>{const s=document.createElement('script');s.src='noite-auto.js?v=20261217-r8';document.body.appendChild(s)});
}
function launchLocal(){window.__MOSAICO_NOITE_LAUNCHED=true;root.innerHTML='';comAbertura(()=>{const s=document.createElement('script');s.src='noite-auto.js?v=20261217-r8';document.body.appendChild(s)});}
window.addEventListener('beforeunload',()=>{if(unsubRoom)unsubRoom();if(unsubPlayers)unsubPlayers();});
init();
})();
